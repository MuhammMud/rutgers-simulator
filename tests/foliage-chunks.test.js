import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {addFoliage,createFoliageResources} from '../src/foliage.js';

test('separate streamed foliage cells reuse geometry and atlases without losing instances',()=>{
 const previous=globalThis.document;let painted=0;
 globalThis.document={createElement:()=>{painted++;return {getContext:()=>new Proxy({},{get:()=>()=>{}})};}};
 try{
  const cache=createFoliageResources(),first=new THREE.Group(),second=new THREE.Group();
  const tree={x:10,z:10,h:10,r:3,color:1,pilot:true};
  const bark=g=>g.dispose();
  addFoliage(first,[tree],null,bark,()=>2,cache);
  const textureCount=painted;
  addFoliage(second,[{...tree,x:210,z:210}],null,bark,()=>4,cache);
  assert.equal(painted,textureCount,'later cells must not repaint leaf atlases');
  assert.ok(first.children.length&&second.children.length);
  for(const mesh of second.children){
   const source=first.children.find(m=>m.name===mesh.name);
   assert.ok(source,'same tree material family exists in each cell');
   assert.equal(mesh.geometry,source.geometry);
   assert.equal(mesh.material,source.material);
   assert.notEqual(mesh.instanceMatrix,source.instanceMatrix,'each cell owns placements');
   assert.ok(mesh.count>0);
  }
  assert.ok(cache.crownGeometry,'sculpted crown geometry is cached across cells');
 }finally{globalThis.document=previous;}
});
