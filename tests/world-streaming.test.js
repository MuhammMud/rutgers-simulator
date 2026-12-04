import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createWorldStreaming} from '../src/world-streaming.js';

const at = x => ({x, z: 0});
const box = (minX, maxX = minX + 2) => ({minX, maxX, minZ: -1, maxZ: 1});
const mesh = () => new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial());

test('lazy scenery uses full bounds, keeps unsplit world surfaces, and leaves initial scene alone', async () => {
  const scene = new THREE.Scene(), sky = new THREE.Object3D();
  scene.add(sky);
  const stream = createWorldStreaming(scene, {radius: 10, retireRadius: 20});
  let farBuilt = 0;
  const crossing = stream.add({bounds: box(8, 30), create: mesh});
  stream.add({bounds: box(100), create: () => { farBuilt++; return mesh(); }});
  stream.add({create: mesh});
  stream.add({bounds: box(100, 200), create: mesh});
  assert.equal(scene.children.length, 1);
  assert.equal(stream.needsPreparation(at(0)), true);
  const progress = [];
  assert.equal(await stream.prepare(at(0), {onProgress: fraction => progress.push(fraction)}), true);
  assert.equal(farBuilt, 0);
  assert.equal(crossing.object.parent, scene);
  assert.equal(sky.parent, scene);
  assert.deepEqual(stream.diagnostics(), {active: 3, pending: 0, total: 4, created: 3});
  assert.equal(progress[0], 0);
  assert.equal(progress.at(-1), 1);
  assert.ok(progress.every((p, i) => p >= (progress[i - 1] ?? 0)));
  assert.equal(stream.hasPending(at(0)), false);
});

test('update budgets one nearest build at zero budget and cached scenery respects retire hysteresis', async () => {
  const scene = new THREE.Scene(), stream = createWorldStreaming(scene, {radius: 20, retireRadius: 30, budgetMs: 0});
  const builds = [];
  const far = stream.add({bounds: box(18), create: () => { builds.push(18); return mesh(); }});
  const near = stream.add({bounds: box(2), create: () => { builds.push(2); return mesh(); }});
  assert.equal(stream.update(at(0)), true);
  assert.deepEqual(builds, [2]);
  assert.equal(stream.diagnostics().pending, 1);
  assert.equal(stream.update(at(0)), true);
  assert.deepEqual(builds, [2, 18]);
  assert.equal(stream.update(at(0)), false);
  assert.equal(stream.update(at(-22)), true);
  assert.equal(near.object.parent, scene); // Outside load radius, still inside retire radius.
  assert.equal(far.object.parent, null);
  assert.equal(stream.update(at(60)), true);
  assert.equal(near.object.parent, null);
  await stream.prepare(at(0));
  assert.deepEqual(builds, [2, 18]);
  assert.equal(near.create, null);
  assert.equal(far.create, null);
});

test('prepare serializes overlapping arrivals, blocks update, and errors remain retryable', async () => {
  const stream = createWorldStreaming(new THREE.Scene(), {radius: 10, retireRadius: 20});
  let count = 0, release;
  const gate = new Promise(resolve => { release = resolve; });
  stream.add({bounds: box(0), create: () => { count++; return mesh(); }});
  stream.add({bounds: box(100), create: () => { count++; return mesh(); }});
  const first = stream.prepare(at(0), {onProgress: p => p === 0 ? gate : undefined});
  const second = stream.prepare(at(100));
  assert.equal(stream.update(at(100)), false);
  assert.equal(count, 0);
  release();
  await Promise.all([first, second]);
  assert.equal(count, 2);
  assert.deepEqual(stream.diagnostics(), {active: 1, pending: 0, total: 2, created: 2});
  let attempts = 0;
  stream.add({bounds: box(100), create: () => { if (++attempts === 1) throw new Error('factory failure'); return mesh(); }});
  await assert.rejects(stream.prepare(at(100)), /factory failure/);
  await stream.prepare(at(100));
  assert.equal(attempts, 2);
  assert.equal(stream.needsPreparation(at(100)), false);
});

test('retirement releases unique static and instance buffers but never shared geometry, material or texture', async () => {
  const scene = new THREE.Scene(), stream = createWorldStreaming(scene, {radius: 10, retireRadius: 20});
  const material = new THREE.MeshBasicMaterial({map: new THREE.Texture()});
  const unique = new THREE.BoxGeometry(1, 1, 1), shared = new THREE.BoxGeometry(1, 1, 1), instancedGeometry = new THREE.BoxGeometry(1, 1, 1);
  const disposed = {unique: 0, shared: 0, instanced: 0, instanceBuffers: 0, material: 0, texture: 0};
  unique.addEventListener('dispose', () => disposed.unique++);
  shared.addEventListener('dispose', () => disposed.shared++);
  instancedGeometry.addEventListener('dispose', () => disposed.instanced++);
  material.addEventListener('dispose', () => disposed.material++);
  material.map.addEventListener('dispose', () => disposed.texture++);
  for (const geometry of [unique, shared, shared]) {
    stream.addObject(new THREE.Mesh(geometry, material), {disposeGeometry: true});
  }
  const instances = new THREE.InstancedMesh(instancedGeometry, material, 1);
  instances.setMatrixAt(0, new THREE.Matrix4());
  instances.morphTexture = material.map;
  instances.addEventListener('dispose', () => disposed.instanceBuffers++);
  stream.addObject(instances);
  await stream.prepare(at(0));
  stream.update(at(100));
  assert.deepEqual(disposed, {unique: 1, shared: 0, instanced: 0, instanceBuffers: 1, material: 0, texture: 0});
  await stream.prepare(at(0));
  assert.equal(instances.parent, scene);
  assert.equal(instances.instanceMatrix.array.length, 16);
  assert.equal(instances.morphTexture, material.map);
  assert.ok(unique.attributes.position.array.length > 0);
});

test('retirement obeys the same incremental frame budget as activation', async () => {
  const stream = createWorldStreaming(new THREE.Scene(), {radius: 10, retireRadius: 20, budgetMs: 0});
  for (let i = 0; i < 3; i++) stream.add({bounds: box(i), create: mesh});
  await stream.prepare(at(0));
  for (const active of [2, 1, 0]) {
    assert.equal(stream.update(at(100)), true);
    assert.equal(stream.diagnostics().active, active);
  }
  assert.equal(stream.update(at(100)), false);
});

test('existing nested objects retain world placement and full instance bounds after detaching', async () => {
  const scene = new THREE.Scene(), parent = new THREE.Group();
  parent.position.set(100, 5, 0);
  scene.add(parent);
  const object = new THREE.InstancedMesh(new THREE.BoxGeometry(4, 2, 2), new THREE.MeshBasicMaterial(), 2);
  object.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, 0));
  object.setMatrixAt(1, new THREE.Matrix4().makeTranslation(30, 0, 0));
  parent.add(object);
  scene.updateMatrixWorld(true);
  const before = object.matrixWorld.clone();
  const stream = createWorldStreaming(scene, {radius: 5, retireRadius: 30});
  const entry = stream.addObject(object);
  assert.equal(object.parent, null);
  assert.equal(entry.bounds.minX, 98);
  assert.equal(entry.bounds.maxX, 132);
  await stream.prepare(at(136)); // Far from the object origin but near its complete second instance.
  scene.updateMatrixWorld(true);
  assert.equal(object.parent, scene);
  assert.deepEqual(object.matrixWorld.toArray(), before.toArray());
});

test('unregistered visible objects protect shared geometry from retirement', async () => {
  const scene = new THREE.Scene(), geometry = new THREE.BoxGeometry(1, 1, 1);
  const initial = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
  scene.add(initial);
  const stream = createWorldStreaming(scene, {radius: 5, retireRadius: 10});
  stream.addObject(new THREE.Mesh(geometry, initial.material), {disposeGeometry: true});
  let disposals = 0;
  geometry.addEventListener('dispose', () => disposals++);
  await stream.prepare(at(0));
  stream.update(at(100));
  assert.equal(disposals, 0);
  assert.equal(initial.parent, scene);
});


test('directional loading defers CPU factories until viewed or approached, including stationary turns', async () => {
  const scene = new THREE.Scene();
  const stream = createWorldStreaming(scene, {radius: 10, forwardRadius: 40, retireRadius: 60, budgetMs: 0, coneHalfAngle: Math.PI / 4});
  const builds = [];
  const register = (name, x, z) => stream.add({bounds: {minX:x-1,maxX:x+1,minZ:z-1,maxZ:z+1}, create: () => { builds.push(name); return mesh(); }});
  register('near-behind', 0, 8);
  register('north', 0, -30);
  register('south', 0, 30);
  register('far-away', 100, 100);
  assert.deepEqual(builds, []);
  await stream.prepare(at(0)); // Initial arrival: full nearby ring, no distant cone.
  assert.deepEqual(builds, ['near-behind']);
  stream.update(at(0), {yaw: 0});
  assert.deepEqual(builds, ['near-behind', 'north']);
  stream.update(at(0), {yaw: Math.PI}); // Camera turned without position change.
  assert.deepEqual(builds, ['near-behind', 'north', 'south']);
  assert.equal(stream.diagnostics().created, 3);
  assert.equal(stream.hasUnpreparedNear({x:100,z:100}), true);
  assert.equal(stream.hasUnpreparedNear(at(0)), false);
  await stream.prepare({x:100,z:100});
  assert.deepEqual(builds, ['near-behind', 'north', 'south', 'far-away']);
  assert.equal(stream.hasUnpreparedNear({x:100,z:100}), false);
  await stream.prepare(at(0), {yaw:0});
  assert.equal(builds.length, 4); // Cached factories never regenerate on return.
});

test('directional queue keeps the complete near ring and considers building extent beyond the cone center', async () => {
  const scene = new THREE.Scene();
  const stream = createWorldStreaming(scene, {radius:10,forwardRadius:50,retireRadius:80,coneHalfAngle:Math.PI/6});
  const behind = stream.add({bounds:{minX:-2,maxX:2,minZ:4,maxZ:9}, create:mesh});
  // Center is outside 30 degrees, but this wide building crosses the view cone.
  const crossing = stream.add({bounds:{minX:5,maxX:35,minZ:-30,maxZ:-25},create:mesh});
  const side = stream.add({bounds:{minX:38,maxX:40,minZ:-1,maxZ:1},create:mesh});
  await stream.prepare(at(0), {yaw:0});
  assert.equal(behind.active,true);
  assert.equal(crossing.active,true);
  assert.equal(side.object,null);
});

test('startup region prepares distant CPU scenery without drawing it; outside work waits for entry', async()=>{
 const scene=new THREE.Scene(),stream=createWorldStreaming(scene,{radius:10,retireRadius:30,budgetMs:100});
 const made=[];
 for(const x of [0,100,200])stream.add({bounds:{minX:x-1,maxX:x+1,minZ:-1,maxZ:1},create:()=>{made.push(x);return new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());}});
 await stream.prepare({x:0,z:0},{includeBounds:b=>b.minX<150});
 assert.deepEqual(made,[0,100]);assert.equal(stream.diagnostics().active,1);
 stream.update({x:0,z:0});assert.deepEqual(made,[0,100]);
 stream.update({x:0,z:0},{background:true});assert.deepEqual(made,[0,100,200]);assert.equal(stream.diagnostics().active,1);
 await stream.prepare({x:100,z:0});assert.deepEqual(made,[0,100,200]);assert.equal(stream.diagnostics().active,1);
});
