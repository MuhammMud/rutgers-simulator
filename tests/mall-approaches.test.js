import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planMallApproaches,addMallApproaches} from '../src/mall-approaches.js';
import {createLandmarks} from '../src/landmarks.js';
import {createTerrain} from '../src/terrain.js';
import {createWalkSurfaces} from '../src/walk-surfaces.js';
import {project} from '../src/physics.js';
const data=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));
const ways=data.elements.map(w=>({...w,points:w.geometry.map(project)})),buildings=ways.filter(w=>w.tags.building&&w.tags.building!=='roof');
for(const b of buildings){
 if([441863926,441863927,372377096,372376846,88914214,251382139,251382375,251381699,251381846,251382144].includes(b.id))b.terrainFoundationMode='natural';
 if([251382139,251382375,251381699,251381846,251382144].includes(b.id))b.terrainGradeReview=true;
 if(b.id===251382144){const e=createLandmarks({}).edge(b.points,4);b.terrainAnchorPoint=e.point(e.length/2,.8);}
 if(b.id===251382139)b.terrainAnchorPoint=[52.03,-144.35];
 if(b.id===251382375)b.terrainAnchorPoint=[-11.91,-117.47];
 if([251381699,251381846].includes(b.id)){const e=createLandmarks({}).edge(b.points,b.id===251381846?3:6);b.terrainAnchorPoint=e.point(e.length/2,.8);}
}
const terrain=createTerrain(JSON.parse(fs.readFileSync(new URL('../public/data/terrain.json',import.meta.url))),buildings);
const snapshot=JSON.stringify(ways),plan=planMallApproaches({ways,terrain}),walk=createWalkSurfaces(plan.surfaces,{baseHeightAt:plan.heightAt});
test('reviewed entries connect to their actual model thresholds and preserve source ways',()=>{
 assert.equal(JSON.stringify(ways),snapshot);assert.equal(plan.entries.length,6);
 for(const e of plan.entries){assert.ok(Math.abs(walk.heightAt(...e.door)-e.top)<1e-6,e.id);assert.ok(plan.exclude(...e.end));}
 for(const q of[[0,0],[-500,-500],[160,-300]])assert.equal(plan.heightAt(...q),terrain.heightAt(...q));
 const south=plan.entries.find(e=>e.id==='ford-south-entry');assert.ok(south.startStation<=-4,'nearby sidewalk needs a broad grade blend, not a sharp short ramp');
});
test('GSE canopy frontage has continuous paving without grass overlap or a raised platform',()=>{
 const f=plan.forecourts[0];assert.equal(f.widthM,4.4);assert.match(f.dimensions,/Estimated/);
 for(let u=f.u0+.25;u<f.u1-.25;u+=.8)for(const d of[-2.1,-1.1,.2,1.7]){
  const q=f.edge.point(u,d),cover=plan.surfaces.filter(s=>Number.isFinite(s.local(...q)[0]));
  assert.ok(cover.some(s=>s.kind==='mall-education-forecourt'),'paving covers the full front');
  assert.ok(cover.every(s=>s.kind!=='mall-entry-lawn'),'paving replaces grass');
  assert.ok(plan.exclude(...q));assert.ok(walk.heightAt(...q)-plan.heightAt(...q)<.101);
 }
});
test('continuous approaches and lawn shoulders remain traversable in both directions',()=>{
 for(const e of plan.entries){
  for(let u=e.startStation;u<e.length;u+=.15){const a=e.at(u),b=e.at(Math.min(e.length,u+.15));assert.ok(walk.canTraverse(...a,...b),`${e.id} approach ${u}`);assert.ok(walk.canTraverse(...b,...a));}
  for(const fraction of[.35,.65,.9])for(const side of[-1,1]){
   const u=e.length*fraction;
   for(let d=0;d<e.width/2+e.shoulder;d+=.15){const a=e.at(u,d*side),b=e.at(u,(d+.15)*side);assert.ok(walk.canTraverse(...a,...b),`${e.id} lawn ${u}/${d}`);assert.ok(walk.canTraverse(...b,...a));}
  }
 }
});
test('rendering and support share surface vertices with ground below their skin',()=>{
 let count=0;addMallApproaches(plan,{box(){},circles:[],add(g){assert.ok([...g.attributes.position.array].every(Number.isFinite));assert.ok(g.attributes.normal);count++;g.dispose();}});assert.ok(count>=plan.surfaces.length);
 for(const s of plan.surfaces){const q=s.vertices.reduce((a,v)=>[a[0]+v[0]/3,a[1]+v[2]/3],[0,0]),[u,v]=s.local(...q),h=s.height(u,v);assert.ok(Math.abs(walk.heightAt(...q)-h)<1e-5,`${s.sourceId}/${s.kind} supports its rendered surface`);assert.ok(plan.heightAt(...q)<=h+1e-6);}
});
