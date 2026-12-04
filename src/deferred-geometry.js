import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const NO_SHADOW = new Set(['@grass','@paving','@yardPaving','@yardBoardwalk','@asphalt','@scottConcrete','@scottConcreteWarm','@scottMulch']);
const signature = g => JSON.stringify(Object.keys(g.attributes).sort().map(name => {
  const a = g.attributes[name];
  return [name,a.itemSize,a.normalized,a.array.constructor.name];
}));

/** Queue geometry recipes, not constructed meshes. Factories supply grounded geometry.
 * Bounds must conservatively cover the complete recipe in campus coordinates.
 * Grounding belongs inside create(), with any scoped datum captured by its caller.
 */
export function createDeferredGeometry({scene, materialFor, grounding, cellSize = 64, maxCommands = 32} = {}) {
  if (!scene?.isObject3D || typeof materialFor !== 'function' || !(cellSize > 0) || !Number.isInteger(maxCommands) || maxCommands < 1) throw new TypeError('Invalid deferred geometry configuration');
  const buckets = new Map(), batches = [];
  let installed = false, queuedCommands = 0, builtCommands = 0, builtBatches = 0;
  function queue({bounds, color, create}) {
    if (installed) throw new Error('Queue scenery recipes before installing deferred geometry');
    if (!bounds || !['minX','maxX','minZ','maxZ'].every(k => Number.isFinite(bounds[k])) || bounds.minX > bounds.maxX || bounds.minZ > bounds.maxZ || typeof create !== 'function' || typeof color !== 'string') throw new TypeError('A geometry recipe requires finite bounds, color and create');
    const key = JSON.stringify([color,Math.floor((bounds.minX+bounds.maxX)/(2*cellSize)),Math.floor((bounds.minZ+bounds.maxZ)/(2*cellSize))]);
    let batch = buckets.get(key);
    if (!batch || batch.commands.length >= maxCommands) {
      batch = {color,commands:[],bounds:{...bounds}};
      buckets.set(key,batch);batches.push(batch);
    }
    batch.commands.push(create);queuedCommands++;
    for (const key of ['minX','minZ']) batch.bounds[key] = Math.min(batch.bounds[key],bounds[key]);
    for (const key of ['maxX','maxZ']) batch.bounds[key] = Math.max(batch.bounds[key],bounds[key]);
  }
  function build(batch) {
    const allocated = new Set(), mergedOutputs = [], groups = new Map();
    try {
      for (const create of batch.commands) {
        const source = create();
        if (!source?.isBufferGeometry) throw new TypeError('Deferred recipe must return BufferGeometry');
        allocated.add(source);
        const geometry = source.index ? source.toNonIndexed() : source;
        allocated.add(geometry);
        const key = signature(geometry);
        if (!groups.has(key)) groups.set(key,[]);
        groups.get(key).push(geometry);
      }
      const group = new THREE.Group();group.name = 'Deferred campus surfaces';
      for (const geometries of groups.values()) {
        // Attribute variants remain separate: do not lose vertex colors/UVs by
        // forcing incompatible geometries into a single merged buffer.
        const merged = mergeGeometries(geometries);
        if (!merged) throw new Error('A deferred campus surface could not be merged');
        mergedOutputs.push(merged);merged.userData.grounded = true;
        const mesh = new THREE.Mesh(merged,materialFor(batch.color));
        mesh.castShadow = !batch.color.startsWith('@mallWalk') && !NO_SHADOW.has(batch.color);
        mesh.receiveShadow = true;mesh.userData.grounded = true;group.add(mesh);
      }
      group.userData.grounded = true;
      builtCommands += batch.commands.length;builtBatches++;
      batch.commands.length = 0;
      return group;
    } catch (error) {
      for (const geometry of mergedOutputs) geometry.dispose();
      throw error;
    } finally {
      for (const geometry of allocated) geometry.dispose();
    }
  }
  function install(streaming) {
    if (installed) throw new Error('Deferred geometry is already installed');
    if (typeof streaming?.add !== 'function') throw new TypeError('A streaming manager is required');
    for (const batch of batches) streaming.add({bounds:batch.bounds,disposeGeometry:true,create:()=>build(batch)});
    installed = true;buckets.clear();
    return batches.length;
  }
  function diagnostics() {return {queuedCommands,builtCommands,queuedBatches:batches.length,builtBatches};}
  return {queue,install,diagnostics};
}
