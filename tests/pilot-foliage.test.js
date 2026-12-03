import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {planFoliageTree,planPilotFoliageTree,addFoliage} from '../src/foliage.js';

const trees=Array.from({length:40},(_,i)=>({x:20+i*1.71,z:-30-i*2.13,h:10.4+i%4,r:4.8+(i%5)*.3,color:i%4,pilot:true}));

test('pilot crowns have varied broad silhouettes and preserve pedestrian clearance',()=>{
 const plans=trees.map(planPilotFoliageTree);
 assert.deepEqual(plans,[...trees].reverse().map(planPilotFoliageTree).reverse(),'planting edits cannot shuffle established tree forms');
 assert.equal(new Set(plans.map(p=>p.form)).size,5,'several spreading forms plus upright and younger forms occur');
 for(let i=0;i<trees.length;i++){
  const t=trees[i],p=plans[i],trunk=p.branches[0];
  assert.equal(p.pilot,true);assert.deepEqual(trunk.points[0],[t.x,0,t.z]);
  assert.ok(trunk.points[3][1]>=2.65&&trunk.points[3][1]<t.h*.4,'forks are visibly lower than the old high trunk');
  for(let j=0;j<3;j++)assert.ok(Math.hypot(trunk.points[j][0]-t.x,trunk.points[j][2]-t.z)+trunk.radii[j]<=.32,'low trunk fits its existing collider');
  for(const b of p.branches.slice(1))assert.ok(b.points.every(v=>v[1]>=2.65),'branches leave walking headroom');
  assert.ok(p.branches.length<=13&&p.leaves.length<=168&&p.crowns.length<=21,'quieter pilot silhouettes reduce overlapping alpha-card work');
  for(const l of p.leaves){
   assert.ok([...l.position,...l.rotation,l.scale,l.tint].every(Number.isFinite));
   assert.ok(l.position[1]-l.scale*.71>=2.6-1e-8,'leaves leave walking headroom');
   assert.ok(l.scale<=t.r*.36,'smaller leaf sprays preserve fine silhouette');
   assert.ok(Math.hypot(l.position[0]-t.x,l.position[2]-t.z)<t.r*1.2,'crown placement stays local');
  }
  if(p.form<3){const xs=p.leaves.map(l=>l.position[0]),ys=p.leaves.map(l=>l.position[1]);assert.ok(Math.max(...xs)-Math.min(...xs)>t.r*1.1,'spreading trees have broad layered crowns');assert.ok(Math.max(...ys)-Math.min(...ys)>t.h*.3,'leaves occupy several heights');}
 }
});

test('only flagged pilot trees receive the new silhouette and canopy materials',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
 try{
  assert.equal(planFoliageTree({...trees[0],pilot:false}).pilot,undefined);
  assert.deepEqual(planFoliageTree(trees[0]),planPilotFoliageTree(trees[0]));
  const scene=new THREE.Scene(),bark=[],sample=[...trees.slice(0,8),...trees.slice(8,16).map(t=>({...t,pilot:false}))];
  addFoliage(scene,sample,{},(g,m)=>bark.push({g,m}));
  assert.equal(scene.children.length,12,'four campus leaf, four pilot spray and four shared leaf-cluster batches');
  const core=scene.children.find(m=>m.name.includes('sculpted')).geometry;
  const positions=core.attributes.position,normals=core.attributes.normal;
  for(let i=0;i<positions.count;i++){
   const p=new THREE.Vector3().fromBufferAttribute(positions,i).normalize(),n=new THREE.Vector3().fromBufferAttribute(normals,i);
   assert.ok(p.dot(n)>.2,'curved leaf faces point outward through their terminal volume');
   assert.ok(Math.abs(n.length()-1)<1e-5,'leaf normals remain normalized');
  }
  let triangles=0;
  for(const mesh of scene.children){assert.equal(mesh.isInstancedMesh,true);if(mesh.name.includes('canopy'))assert.ok(mesh.material.alphaTest>0);assert.equal(mesh.material.transparent,false);assert.ok([...mesh.instanceMatrix.array].every(Number.isFinite));triangles+=mesh.count*(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)/3;}
  for(const {g,m}of bark){assert.equal(m,'@bark');assert.ok([...g.attributes.position.array,...g.attributes.normal.array].every(Number.isFinite));triangles+=g.index.count/3;}
  assert.ok(triangles/sample.length<5000,'mixed campus/pilot geometry stays below 5000 triangles per tree; pilot budget buys modeled leaf contours');
 }finally{globalThis.document=previous;}
});
