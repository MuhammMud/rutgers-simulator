import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createDeferredGeometry} from '../src/deferred-geometry.js';
import {createWorldStreaming} from '../src/world-streaming.js';
const bounds = x => ({minX:x-1,maxX:x+1,minZ:-1,maxZ:1});
const recipe = x => {const g=new THREE.BoxGeometry(2,2,2);g.translate(x,7,0);g.userData.grounded=true;return g;};

test('recipes construct and ground only the requested neighborhood, in bounded batches', async () => {
  const scene=new THREE.Scene(),material=new THREE.MeshStandardMaterial();
  const deferred=createDeferredGeometry({scene,materialFor:()=>material});
  let built=0,disposed=0;
  for(let i=0;i<35;i++)deferred.queue({bounds:bounds(10),color:'brick',create:()=>{built++;const g=recipe(10);g.addEventListener('dispose',()=>disposed++);return g;}});
  deferred.queue({bounds:bounds(200),color:'brick',create:()=>{built++;return recipe(200);}});
  const stream=createWorldStreaming(scene,{radius:20,retireRadius:60});
  assert.equal(deferred.install(stream),3);
  assert.equal(built,0);
  await stream.prepare({x:0,z:0});
  assert.equal(built,35);assert.equal(disposed,35);
  assert.deepEqual(deferred.diagnostics(),{queuedCommands:36,builtCommands:35,queuedBatches:3,builtBatches:2});
  assert.equal(scene.children.length,2);
  const worldBox=new THREE.Box3().setFromObject(scene);
  assert.equal(worldBox.min.y,6);assert.equal(worldBox.max.y,8);
  await stream.prepare({x:200,z:0});
  assert.equal(built,36);
  await stream.prepare({x:0,z:0});
  assert.equal(built,36);
});

test('attribute variants and full bounds survive batching without premature generation', async () => {
  const scene=new THREE.Scene(),material=new THREE.MeshStandardMaterial();
  const deferred=createDeferredGeometry({scene,materialFor:()=>material});
  const full={minX:5,maxX:55,minZ:-2,maxZ:2};
  deferred.queue({bounds:full,color:'@paving',create:()=>recipe(30)});
  deferred.queue({bounds:full,color:'@paving',create:()=>{const g=recipe(30);g.deleteAttribute('uv');return g;}});
  let registered;
  deferred.install({add:entry=>{registered=entry;}});
  assert.deepEqual(registered.bounds,full);
  const result=registered.create();
  assert.equal(result.children.length,2);
  assert.ok(result.children.every(mesh=>mesh.material===material&&!mesh.castShadow&&mesh.receiveShadow));
  assert.throws(()=>deferred.queue({bounds:full,color:'x',create:()=>recipe(30)}),/before installing/);
});
