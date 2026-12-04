import * as THREE from 'three';

const yieldToBrowser = () => new Promise(resolve => setTimeout(resolve, 0));

/** CPU-cached static scenery; collisions and gameplay remain outside this manager. */
export function createWorldStreaming(scene, {radius = 420, forwardRadius = radius, retireRadius = 540, budgetMs = 4, coneHalfAngle = Math.PI * .42} = {}) {
  if (!scene?.isObject3D || !Number.isFinite(radius) || radius <= 0 ||
      !Number.isFinite(forwardRadius) || forwardRadius < radius ||
      !Number.isFinite(coneHalfAngle) || coneHalfAngle <= 0 || coneHalfAngle > Math.PI ||
      !Number.isFinite(retireRadius) || retireRadius < forwardRadius ||
      !Number.isFinite(budgetMs) || budgetMs < 0) throw new TypeError('Invalid world streaming options');
  const entries = [], objectEntries = new WeakMap(), geometryOwners = new Map();
  let pending = [], backgroundPending = [], anchor = null, dirty = true, preparing = 0, prepareTail = Promise.resolve();

  function positionOf(position, yaw = position?.yaw) {
    if (!Number.isFinite(position?.x) || !Number.isFinite(position?.z)) throw new TypeError('Streaming position requires finite x/z');
    return {x: position.x, z: position.z, yaw: Number.isFinite(yaw) ? yaw : null};
  }
  function boundsOf(bounds) {
    if (!bounds || !['minX', 'maxX', 'minZ', 'maxZ'].every(k => Number.isFinite(bounds[k])) ||
        bounds.minX > bounds.maxX || bounds.minZ > bounds.maxZ) return null;
    // Unsplit terrain/world surfaces must remain present until they are spatially partitioned.
    if (Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ) > retireRadius * 2) return null;
    return {...bounds};
  }
  function distance(entry, position) {
    if (!entry.bounds) return 0;
    const b = entry.bounds, dx = Math.max(b.minX - position.x, 0, position.x - b.maxX);
    const dz = Math.max(b.minZ - position.z, 0, position.z - b.maxZ);
    return Math.hypot(dx, dz);
  }
  // Always prepare a complete safety ring. Beyond it, preload a generous view
  // cone. A bounding circle expands the cone so a building edge is not omitted
  // just because its origin or center lies outside the player's field of view.
  function inView(entry, position) {
    if (!entry.bounds || position.yaw === null) return false;
    const b = entry.bounds, dx = (b.minX + b.maxX) / 2 - position.x;
    const dz = (b.minZ + b.maxZ) / 2 - position.z;
    const length = Math.hypot(dx, dz), extent = Math.hypot(b.maxX - b.minX, b.maxZ - b.minZ) / 2;
    if (length <= extent) return true;
    const dot = (-Math.sin(position.yaw) * dx - Math.cos(position.yaw) * dz) / length;
    const allowance = Math.asin(Math.min(1, extent / length));
    return Math.acos(Math.max(-1, Math.min(1, dot))) <= coneHalfAngle + allowance;
  }
  function wanted(entry, position) {
    const d = distance(entry, position);
    return d <= radius || (d <= forwardRadius && inView(entry, position));
  }
  function priority(entry, position) {
    const d = distance(entry, position);
    // Complete nearby ground/architecture before spending time on farther views.
    return (d <= radius ? 0 : forwardRadius) + d * (inView(entry, position) ? .8 : 1);
  }
  function headingChanged(a, b) {
    if (a === null || b === null) return a !== b;
    return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) > Math.PI / 24;
  }
  function rememberObject(entry, object) {
    if (!object?.isObject3D || object === scene) throw new TypeError('Streaming create must return an Object3D');
    if (objectEntries.has(object)) throw new Error('Object already registered for streaming');
    entry.object = object;
    objectEntries.set(object, entry);
    object.traverse(node => {
      if (!node.geometry) return;
      let owners = geometryOwners.get(node.geometry);
      if (!owners) geometryOwners.set(node.geometry, owners = new Set());
      owners.add(entry);
    });
  }
  function add({bounds, create, disposeGeometry = false}) {
    if (typeof create !== 'function') throw new TypeError('Streaming entry requires a create function');
    const entry = {bounds: boundsOf(bounds), create, disposeGeometry, object: null, active: false};
    entries.push(entry);
    dirty = true;
    return entry;
  }
  function addObject(object, {disposeGeometry = false} = {}) {
    if (!object?.isObject3D || object === scene || objectEntries.has(object)) throw new TypeError('Invalid or duplicate streaming object');
    object.updateWorldMatrix(true, true);
    scene.updateWorldMatrix(true, false);
    const box = new THREE.Box3().setFromObject(object);
    const entry = add({bounds: {minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z}, create: () => object, disposeGeometry});
    // Store the scene-relative transform before detaching, including nested parents.
    const local = new THREE.Matrix4().copy(scene.matrixWorld).invert().multiply(object.matrixWorld);
    object.removeFromParent();
    local.decompose(object.position, object.quaternion, object.scale);
    object.matrix.copy(local);
    rememberObject(entry, object);
    entry.create = null;
    return entry;
  }
  function construct(entry) {
    if (!entry.object) {
      const object = entry.create();
      rememberObject(entry, object);
      // Release the closure holding original, unmerged static geometry.
      entry.create = null;
    }
  }
  function activate(entry) {
    if (entry.active) return false;
    construct(entry);
    scene.add(entry.object);
    entry.active = true;
    return true;
  }
  function unregisteredGeometry() {
    const protectedGeometry = new Set();
    function visit(node) {
      if (objectEntries.has(node)) return;
      if (node.geometry) protectedGeometry.add(node.geometry);
      for (const child of node.children) visit(child);
    }
    visit(scene);
    return protectedGeometry;
  }
  function retire(entry, externalGeometry) {
    entry.object.removeFromParent();
    entry.active = false;
    const candidates = new Set(), protectedGeometry = new Set();
    entry.object.traverse(node => {
      if (node.isInstancedMesh) {
        // Three releases instanceMatrix/instanceColor GPU buffers, retaining shared resources.
        // Morph textures, when present, are CPU-cache resources too.
        const morphTexture = node.morphTexture;
        node.morphTexture = null;
        try { node.dispose(); } finally { node.morphTexture = morphTexture; }
        protectedGeometry.add(node.geometry);
      } else if (node.geometry) candidates.add(node.geometry);
    });
    if (!entry.disposeGeometry) return;
    for (const geometry of candidates) {
      if (!protectedGeometry.has(geometry) && !externalGeometry.has(geometry) && geometryOwners.get(geometry)?.size === 1) geometry.dispose();
    }
  }
  function retireDistant(position) {
    let changed = false, externalGeometry;
    for (const entry of entries) if (entry.active && distance(entry, position) > retireRadius) {
      externalGeometry ??= unregisteredGeometry();
      retire(entry, externalGeometry);
      changed = true;
    }
    return changed;
  }
  function refreshQueue(position, force = false) {
    if (!force && !dirty && anchor && Math.hypot(position.x - anchor.x, position.z - anchor.z) <= 12 && !headingChanged(position.yaw, anchor.yaw)) return;
    pending = entries.filter(entry => !entry.active && wanted(entry, position))
      .sort((a, b) => priority(a, position) - priority(b, position));
    backgroundPending = entries.filter(entry => !entry.object).sort((a,b)=>priority(a,position)-priority(b,position));
    anchor = {...position};
    dirty = false;
  }
  function update(position, {yaw = position?.yaw, background = false} = {}) {
    position = positionOf(position, yaw);
    if (preparing) return false;
    const started = performance.now();
    refreshQueue(position);
    let changed = false, processed = 0;
    while (pending.length && (processed === 0 || performance.now() - started < budgetMs)) {
      const entry = pending[0];
      changed = activate(entry) || changed;
      pending.shift();
      processed++;
    }
    // Activation takes priority; retire incrementally within the same frame budget.
    // Traverse only unregistered scenery once per pass, never the whole scene per entry.
    let externalGeometry;
    for (const entry of entries) {
      if (processed && performance.now() - started >= budgetMs) break;
      if (!entry.active || distance(entry, position) <= retireRadius) continue;
      externalGeometry ??= unregisteredGeometry();
      retire(entry, externalGeometry);
      changed = true;
      dirty = true;
      processed++;
    }
    // Build distant CPU scenery only after urgent visible work. Keep it detached:
    // it must not draw, upload or compile until its neighborhood is approached.
    if(background && !pending.length && performance.now()-started<budgetMs){
      while(backgroundPending.length && backgroundPending[0].object)backgroundPending.shift();
      const next=backgroundPending.shift();if(next)construct(next);
    }
    return changed;
  }
  function needsPreparation(position, {yaw = position?.yaw} = {}) {
    position = positionOf(position, yaw);
    return entries.some(entry => !entry.active && wanted(entry, position));
  }
  function prepare(position, {onProgress, yaw = position?.yaw, includeBounds} = {}) {
    position = positionOf(position, yaw);
    preparing++;
    const operation = prepareTail.then(async () => {
      refreshQueue(position, true);
      const targets = includeBounds ? entries.filter(entry=>!entry.active&&(wanted(entry,position)||includeBounds(entry.bounds))).sort((a,b)=>priority(a,position)-priority(b,position)) : pending.slice(), total = targets.length;
      let changed = false, completed = 0;
      if (onProgress) await onProgress(total ? 0 : 1);
      // Paint once before preparation. Batch CPU work separately from progress
      // painting: a paint callback per four tiny meshes imposed hundreds of
      // frame waits, even when their geometry took almost no time to prepare.
      if (total) await yieldToBrowser();
      let sliceStarted = performance.now(), progressAt = sliceStarted;
      for (const entry of targets) {
        changed = activate(entry) || changed;
        completed++;
        const now = performance.now(), finished = completed === total;
        if (finished || now - sliceStarted >= 8) {
          pending = targets.slice(completed);
          if (onProgress && (finished || now - progressAt >= 100)) {
            await onProgress(completed / total);
            progressAt = performance.now();
          }
          await yieldToBrowser();
          sliceStarted = performance.now();
        }
      }
      if(includeBounds){
        // The outlined district is now CPU-ready; retain the smaller drawing
        // neighborhood so startup does not compile every distant building.
        for(const entry of targets)if(entry.active&&!wanted(entry,position)){entry.object.removeFromParent();entry.active=false;}
      }
      changed = retireDistant(position) || changed;
      refreshQueue(position, true);
      return changed;
    });
    // A failed arrival propagates to its caller without poisoning later retries.
    prepareTail = operation.catch(() => {});
    return operation.finally(() => { preparing--; });
  }
  function hasUnpreparedNear(position, safetyRadius = 20) {
    position = positionOf(position);
    if (!Number.isFinite(safetyRadius) || safetyRadius < 0) throw new TypeError('Safety radius must be nonnegative');
    return entries.some(entry => !entry.object && distance(entry, position) <= safetyRadius);
  }
  function diagnostics() {
    return {active: entries.filter(entry => entry.active).length, pending: pending.filter(entry => !entry.active).length, total: entries.length, created: entries.filter(entry => entry.object).length};
  }
  return {add, addObject, prepare, update, needsPreparation, hasPending: needsPreparation, hasUnpreparedNear, diagnostics};
}
