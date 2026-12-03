import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {addCampusLife} from '../src/campus-life.js';
import {segmentDistance} from '../src/physics.js';
function build(benches,{polys=[],paths=[],roads=[],circles=[]}={}){
 const geometry=[],api={polys,paths,roads,circles,add(g){geometry.push(g);},box(x,y,z,w,h,d,mat,r=0){const g=new THREE.BoxGeometry(w,h,d);g.rotateY(r);g.translate(x,y,z);geometry.push(g);}};
 return {stats:addCampusLife({benches},api),geometry,circles};
}

test('campus furnishings have bounded cost, finite geometry and enclosing collision proxies',()=>{
 const benches=Array.from({length:30},(_,i)=>({x:-500+i%15*40,z:-300-Math.floor(i/15)*80,rotation:i*.4}));
 const a=build(benches),b=build(benches);assert.deepEqual(a.stats,b.stats);assert.deepEqual(a.circles,b.circles);
 assert.deepEqual(a.stats,{bins:12,bikeRacks:6,bicycles:6});assert.equal(a.circles.length,18);
 let triangles=0;for(const g of a.geometry){const p=g.attributes.position;assert.ok([...p.array].every(Number.isFinite));triangles+=(g.index?.count||p.count)/3;for(let i=0;i<p.count;i++){assert.ok(p.getY(i)>=-.001&&p.getY(i)<1.1);assert.ok(a.circles.some(c=>Math.hypot(p.getX(i)-c.x,p.getZ(i)-c.z)<=c.r+.002),'prop geometry is enclosed by a blocker');}}
 assert.ok(triangles<25000,'props stay below 25k triangles for the full placement budget');
});

test('furnishings reject source walls and existing blockers',()=>{
 const r=build([{x:0,z:0,rotation:0}],{polys:[[[0,-2],[5,-2],[5,2],[0,2]]],circles:[{x:-3.8,z:0,r:1.4}]});
 assert.deepEqual(r.stats,{bins:0,bikeRacks:0,bicycles:0});assert.equal(r.geometry.length,0);
});

test('furnishing collider envelopes stay outside four-metre pedestrian paths',()=>{
 const path={tags:{highway:'pedestrian'},points:[[-20,0],[20,0]]};
 for(const z of [2.15,3]){const r=build([{x:0,z,rotation:0}],{paths:[path]});for(const c of r.circles)assert.ok(segmentDistance(c.x,c.z,...path.points)-c.r>=2,'wide pedestrian surface remains unobstructed');}
 const ordinary=build([{x:0,z:2.15,rotation:0}],{paths:[{...path,tags:{highway:'footway'}}]});assert.ok(ordinary.stats.bins>0,'safe ordinary-path placement is still allowed');
});
