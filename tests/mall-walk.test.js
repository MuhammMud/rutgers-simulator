import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {planMallWalk,addMallWalk,inMallPilot} from '../src/mall-walk.js';
import {inside,segmentDistance} from '../src/physics.js';

const green={points:[[-30,-160],[70,-160],[70,-45],[-30,-45]]};
const path={tags:{highway:'pedestrian'},points:[[0,-150],[0,-60]]};
const landscape={benches:[{x:4,z:-110,rotation:0},{x:150,z:-110,rotation:0}],greens:[green],trees:[]};
test('local paving respects source width, exclusions and building corners',()=>{
 const building={points:[[-3,-95],[3,-95],[3,-85],[-3,-85]]};
 const input={landscape,paths:[path],buildings:[building],exclude:(x,z)=>z>-70};
 const plan=planMallWalk(input);assert.deepEqual(plan,planMallWalk(input));
 assert.ok(plan.panels.length>40&&plan.panels.length<160);
 assert.equal(plan.benches.length,1);assert.equal(plan.pads.length,1);
 for(const p of plan.panels){
  assert.ok(Math.abs(p.x)+p.w/2<=2,'panels remain within existing four-metre walkway');
  for(const x of [p.x-p.w/2,p.x+p.w/2])for(const z of [p.z-p.d/2,p.z+p.d/2]){
   assert.ok(inMallPilot(x,z));assert.equal(input.exclude(x,z),false);assert.equal(inside(x,z,building.points),false);
  }
 }
});
test('interpreted seating stays finite, enclosed by blockers, and uses bounded geometry',()=>{
 const plan=planMallWalk({landscape,paths:[],buildings:[]});
 const geometries=[],circles=[];
 const stats=addMallWalk(plan,{circles,add:g=>geometries.push(g),box(x,y,z,w,h,d,m,r=0){const g=new THREE.BoxGeometry(w,h,d);g.rotateY(r);g.translate(x,y,z);geometries.push(g);}});
 assert.equal(stats.benches,1);assert.equal(circles.length,1);
 let triangles=0;for(const g of geometries){const p=g.attributes.position;assert.ok([...p.array].every(Number.isFinite));triangles+=(g.index?.count||p.count)/3;for(let i=0;i<p.count;i++)if(p.getY(i)>.1)assert.ok(Math.hypot(p.getX(i)-circles[0].x,p.getZ(i)-circles[0].z)<circles[0].r,'all above-ground furnishing geometry fits its collider');}
 assert.ok(triangles<5500,'one slatted bench remains below 5.5k triangles');
});
test('diagonal panels stay within bent paths and seating leaves a full player margin',()=>{
 const bent={tags:{highway:'footway'},points:[[-20,-150],[20,-110],[20,-60]]};
 const plan=planMallWalk({landscape,paths:[bent],buildings:[]});
 assert.ok(plan.panels.length>20);
 for(const p of plan.panels)for(const u of [-p.w/2,p.w/2])for(const v of [-p.d/2,p.d/2]){
  const x=p.x+u*Math.cos(p.angle)+v*Math.sin(p.angle),z=p.z-u*Math.sin(p.angle)+v*Math.cos(p.angle);
  assert.ok(bent.points.some((b,i)=>i&&segmentDistance(x,z,bent.points[i-1],b)<=1.2+.001),'rotated panel corners remain on the existing bent walkway');
 }
 const wide=planMallWalk({landscape:{...landscape,benches:[{x:3,z:-110,rotation:0},{x:4,z:-120,rotation:0}]},paths:[path],buildings:[]});
 assert.equal(wide.benches.length,1);assert.equal(wide.benches[0].x,4);
});
