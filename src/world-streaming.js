import * as THREE from 'three';

const yieldToBrowser = () => new Promise(resolve => setTimeout(resolve, 0));

/** CPU-cached static scenery; collisions and gameplay remain outside this manager. */
export function createWorldStreaming(scene, {radius = 420, retireRadius = 540, budgetMs = 4} = {}) {
  if (!scene?.isObject3D || !Number.isFinite(radius) || radius <= 0 ||
      !Number.isFinite(retireRadius) || retireRadius < radius ||
      !Number.isFinite(budgetMs) || budgetMs < 0) throw new TypeError('Invalid world streaming options');
  const entries = [], objectEntries = new WeakMap(), geometryOwners = new Map();
  let pending = [], anchor = null, dirty = true, preparing = 0, prepareTail = Promise.resolve();

  function positionOf(position) {
    if (!Number.isFinite(position?.x) || !Number.isFinite(position?.z)) throw new TypeError('Streaming position requires finite x/z');
    return {x: position.x, z: position.z};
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
  function activate(entry) {
    if (entry.active) return false;
    if (!entry.object) {
      const object = entry.create();
      rememberObject(entry, object);
      // Release the closure holding original, unmerged static geometry.
      entry.create = null;
    }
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
    if (!force && !dirty && anchor && Math.hypot(position.x - anchor.x, position.z - anchor.z) <= 12) return;
    pending = entries.filter(entry => !entry.active && distance(entry, position) <= radius)
      .sort((a, b) => distance(a, position) - distance(b, position));
    anchor = {...position};
    dirty = false;
  }
  function update(position) {
    position = positionOf(position);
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
    return changed;
  }
  function needsPreparation(position) {
    position = positionOf(position);
    return entries.some(entry => !entry.active && distance(entry, position) <= radius);
  }
  function prepare(position, {onProgress} = {}) {
    position = positionOf(position);
    preparing++;
    const operation = prepareTail.then(async () => {
      refreshQueue(position, true);
      const targets = pending.slice(), total = targets.length;
      let changed = false, completed = 0, sliceStarted = performance.now();
      if (onProgress) await onProgress(total ? 0 : 1);
      // Paint the initial stage before potentially expensive synchronous factories.
      if (total) await yieldToBrowser();
      for (const entry of targets) {
        changed = activate(entry) || changed;
        completed++;
        if (completed === total || completed % 4 === 0 || performance.now() - sliceStarted >= budgetMs) {
          pending = targets.slice(completed);
          if (onProgress) await onProgress(completed / total);
          await yieldToBrowser();
          sliceStarted = performance.now();
        }
      }
      changed = retireDistant(position) || changed;
      refreshQueue(position, true);
      return changed;
    });
    // A failed arrival propagates to its caller without poisoning later retries.
    prepareTail = operation.catch(() => {});
    return operation.finally(() => { preparing--; });
  }
  function diagnostics() {
    return {active: entries.filter(entry => entry.active).length, pending: pending.filter(entry => !entry.active).length, total: entries.length};
  }
  return {add, addObject, prepare, update, needsPreparation, hasPending: needsPreparation, diagnostics};
}
