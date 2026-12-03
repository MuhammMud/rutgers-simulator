import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planGymApproach,addGymApproach} from '../src/gym-approach.js';
import {createWalkSurfaces} from '../src/walk-surfaces.js';
import {project,move} from '../src/physics.js';
const source=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));
const points=source.elements.find(e=>e.id===251381434).geometry.map(project);
function fixture(options={}){const p=planGymApproach(points,options),w=createWalkSurfaces(p.surfaces,{baseHeightAt:options.terrain}),polys=[points],meshes=[];addGymApproach(p,{polys,box(){},add(g){for(const a of Object.values(g.attributes))assert.ok([...a.array].every(Number.isFinite));meshes.push([...g.getAttribute('position').array]);g.dispose();}});return{p,w,polys,meshes};}
function traverse(f,from,to){const a=f.p.at(...from),b=f.p.at(...to),pos={x:a[0],z:a[1]};move(pos,b[0]-a[0],b[1]-a[1],f.polys,[],f.w.canTraverse);return{pos,error:Math.hypot(pos.x-b[0],pos.z-b[1])};}
test('Gym staircase is walkable both ways, with height following treads',()=>{
 const f=fixture(),c=f.p.center;
 assert.ok(traverse(f,[c,5.2],[c,1.5]).error<1e-6);
 assert.ok(traverse(f,[c,1.5],[c,5.2]).error<1e-6);
 assert.equal(f.w.heightAt(...f.p.at(c,1.5)),.9);
 const heights=[5.1,4.2,3.8,3.4,3.0,2.6,1.5].map(d=>f.w.heightAt(...f.p.at(c,d)));
 assert.ok(heights.every((h,i)=>i===0||h>=heights[i-1]));
});
test('Gym side ramp connects low approach to landing in both directions',()=>{
 const f=fixture(),low=f.p.rampEnd+1,high=f.p.center+5;
 assert.ok(traverse(f,[low,1.5],[high,1.5]).error<1e-6);
 assert.ok(traverse(f,[high,1.5],[low,1.5]).error<1e-6);
 const middle=(f.p.rampStart+f.p.rampEnd)/2;
 assert.ok(Math.abs(f.w.heightAt(...f.p.at(middle,1.5))-.5)<1e-6);
});
test('high side ledges reject abrupt climbing and drops; unmapped terrain stays unchanged',()=>{
 const f=fixture(),u=f.p.center-f.p.stairHalf-.45;
 assert.equal(f.w.canTraverse(...f.p.at(u,2.45),...f.p.at(u,2.60)),false);
 assert.equal(f.w.canTraverse(...f.p.at(u,2.60),...f.p.at(u,2.45)),false);
 assert.equal(f.w.heightAt(0,0),0);
 assert.equal(f.w.canTraverse(0,0,.1,.1),true);
});
test('absolute Gym levels reconnect to sloping terrain at sidewalk and ramp tail',()=>{
 const local=planGymApproach(points),baseHeight=3.6;
 const terrain=(x,z)=>{const [u,d]=local.local(x,z);return baseHeight-.025*d+.004*(u-local.center);};
 const f=fixture({terrain,baseHeight}),c=f.p.center;
 assert.ok(Math.abs(f.w.heightAt(...f.p.at(c,1.5))-(baseHeight+.9))<1e-8);
 for(const [u,d]of [[c,25.3],[f.p.rampTailEnd,1.5],[c+f.p.stairHalf+.35+1.5,16]]){
  const q=f.p.at(u,d);assert.ok(Math.abs(f.w.heightAt(...q)-terrain(...q))<1e-8);
 }
 assert.ok(traverse(f,[c,26],[c,1.5]).error<1e-6);
 assert.ok(traverse(f,[c,1.5],[c,26]).error<1e-6);
 assert.ok(traverse(f,[f.p.rampTailEnd+.6,1.5],[c+5,1.5]).error<1e-6);
});
test('apron mesh and support sampler agree between terrain grid vertices',()=>{
 const frame=planGymApproach(points),terrain=(x,z)=>{const [u,d]=frame.local(x,z);return 2-.015*d+.08*Math.sin(u*.4)*Math.sin(d*.2);};
 const f=fixture({terrain,baseHeight:2});
 f.p.surfaces.forEach((surface,index)=>{
  if(!['apron','feather'].includes(surface.kind))return;
  const positions=f.meshes[index],topLength=surface.nu*surface.nd*18;
  for(let i=0;i<topLength;i+=9){
   const x=(positions[i]+positions[i+3]+positions[i+6])/3,y=(positions[i+1]+positions[i+4]+positions[i+7])/3,z=(positions[i+2]+positions[i+5]+positions[i+8])/3;
   assert.ok(Math.abs(f.w.heightAt(x,z)-y)<.0002,'camera support must follow rendered triangles');
  }
 });
});
test('negative terrain remains negative and teleport rejects a steep terrain edge',()=>{
 const gentle=createWalkSurfaces([],{baseHeightAt:(x,z)=>-4+.1*x});
 assert.equal(gentle.heightAt(0,0),-4);assert.equal(gentle.isSafeGround(0,0),true);
 assert.equal(gentle.canTraverse(0,0,3,0),true);
 const cliff=createWalkSurfaces([],{baseHeightAt:x=>x<0?-4:-2});
 assert.equal(cliff.isSafeGround(.05,0),false);
 assert.equal(cliff.canTraverse(-1,0,1,0),false);
});

test('indexed landscape clearance preserves rotated corners, radii and fallback surfaces',()=>{
 const surfaces=Array.from({length:12},(_,i)=>{const a=i*.41,c=Math.cos(a),s=Math.sin(a),x=i*9-54,z=(i%3)*13-19;return{u0:-2,u1:3,d0:-1,d1:2,at:(u,d)=>[x+c*u-s*d,z+s*u+c*d],local:(px,pz)=>[(px-x)*c+(pz-z)*s,-(px-x)*s+(pz-z)*c],height:()=>0};});
 surfaces.push({u0:100,u1:102,d0:-5,d1:5,local:(x,z)=>[x,z],height:()=>0});
 const indexed=createWalkSurfaces(surfaces);
 for(let x=-60;x<110;x+=1.7)for(let z=-25;z<30;z+=2.1)for(const r of[0,.4,2.8,9])assert.equal(indexed.exclude(x,z,r),surfaces.some(s=>{const[u,d]=s.local(x,z);return u>=s.u0-r&&u<=s.u1+r&&d>=s.d0-r&&d<=s.d1+r;}));
});
