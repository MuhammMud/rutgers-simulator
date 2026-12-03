import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {planFoliageTree,addFoliage} from '../src/foliage.js';

test('individual crowns remain stable and varied when campus planting order changes',()=>{
 const trees=Array.from({length:30},(_,i)=>({x:i*9.1,z:-i*13.7,h:10+i%4,r:4.5+(i%5)*.3,color:i%4}));
 const plans=trees.map(planFoliageTree),reverse=[...trees].reverse().map(planFoliageTree).reverse();
 assert.deepEqual(plans,reverse,'tree appearance is keyed to location, not array order');
 assert.equal(new Set(plans.map(p=>p.form)).size,3,'broad, upright and spreading crown forms occur');
 for(let i=0;i<trees.length;i++){
  const p=plans[i],t=trees[i],ys=p.leaves.map(l=>l.position[1]);
  assert.ok(Math.max(...ys)-Math.min(...ys)>t.r*.8,'crowns have depth rather than a flat leaf disk');
  assert.ok(p.leaves.length<=240&&p.branches.length<=13,'per-tree rendering cost is bounded');
  for(const l of p.leaves){assert.ok([...l.position,...l.rotation,l.scale,l.tint].every(Number.isFinite));assert.ok(l.position[1]-l.scale*.71>2,'leaf cards preserve pedestrian headroom');assert.ok(Math.hypot(l.position[0]-t.x,l.position[2]-t.z)<t.r*1.1);}
 }
});

test('foliage keeps four shared alpha-tested materials in local batches with outward-facing bark',()=>{
 const previous=globalThis.document;
 // Texture painting is verified visually in the browser; this canvas stand-in
 // lets the scene test check real geometry, materials and instance transforms.
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
 try{
  const trees=Array.from({length:12},(_,i)=>({x:i*12,z:20-i*9,h:11,r:5.5,color:i%4}));
  const scene=new THREE.Scene(),bark=[];addFoliage(scene,trees,{},(g,m)=>bark.push({g,m}));
  assert.equal(new Set(scene.children.map(m=>m.material)).size,4);assert.ok(scene.children.every(m=>m.userData.spatialCell));let triangles=0;
  for(const mesh of scene.children){assert.ok(mesh.isInstancedMesh);assert.ok(mesh.material.alphaTest>0);assert.equal(mesh.material.transparent,false);assert.ok([...mesh.instanceMatrix.array].every(Number.isFinite));assert.ok(mesh.instanceColor);triangles+=mesh.count*2;}
  for(const {g,m}of bark){assert.equal(m,'@bark');assert.ok([...g.attributes.position.array,...g.attributes.normal.array].every(Number.isFinite));assert.equal(g.attributes.position.count,g.attributes.uv.count);triangles+=g.index.count/3;}
  assert.ok(bark[0].g.attributes.normal.getX(0)>.5,'trunk surface normals point outward');
  assert.ok(triangles/trees.length<1000,'leaf and bark geometry stays below 1,000 triangles per mature tree');
 }finally{globalThis.document=previous;}
});
