import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planScottApproaches,addScottApproaches} from '../src/scott-approaches.js';
import {scottGroundLayout} from '../src/scott.js';
import {createTerrain} from '../src/terrain.js';
import {createWalkSurfaces} from '../src/walk-surfaces.js';
import {project,segmentDistance} from '../src/physics.js';
const load=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url))),survey=load('../public/data/scott-survey.json');
const ways=load('../public/data/osm.json').elements.map(w=>({...w,points:w.geometry.map(project)})),scott=ways.find(w=>w.id===251382286);
scott.points=survey.selectedRuntimeFootprint.points;scott.terrainFoundationMode='natural';scott.terrainGradeReview=true;scott.terrainAnchorPoint=survey.runtimeFrame.origin;
const terrain=createTerrain(load('../public/data/terrain.json'),[scott]),snapshot=JSON.stringify(ways),plan=planScottApproaches({ways,terrain}),walk=createWalkSurfaces(plan.surfaces,{baseHeightAt:plan.heightAt});
test('Scott entry supports meet doors while preserving the mapped underpass and source stair',()=>{
 assert.equal(JSON.stringify(ways),snapshot);assert.deepEqual(plan.modeledPathIds,[844107399]);
 for(const e of plan.entries)assert.ok(Math.abs(walk.heightAt(...e.door)-e.top)<1e-6,e.id);
 const source=ways.find(w=>w.id===844107399),route=plan.paths.find(p=>p.id==='scott-underpass');assert.deepEqual(route.points,source.points);
 for(const c of scottGroundLayout().columns)assert.ok(Math.min(...route.points.slice(1).map((b,i)=>segmentDistance(c.x,c.z,route.points[i],b)))>1.2+c.r+.35);
 const steps=ways.find(w=>w.id===320743323),q=steps.points[0].map((v,i)=>(v+steps.points[1][i])/2);assert.equal(plan.heightAt(...q),terrain.heightAt(...q),'existing stair midspan must remain untouched');
 for(const q of[[0,200],[-60,-90],[60,30]])assert.equal(plan.heightAt(...q),terrain.heightAt(...q));
});
test('Scott underpass follows gentle existing ground and remains walkable',()=>{
 const route=plan.paths.find(p=>p.id==='scott-underpass');
 for(let i=1;i<route.points.length;i++){
  const a=route.points[i-1],b=route.points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  for(let d=0;d<length;d+=.2){const at=t=>[a[0]+(b[0]-a[0])*t/length,a[1]+(b[1]-a[1])*t/length],p=at(d),q=at(Math.min(length,d+.2));assert.ok(walk.canTraverse(...p,...q));assert.ok(walk.canTraverse(...q,...p));assert.ok(Math.abs(plan.heightAt(...p)-terrain.heightAt(...p))<.025,'route must not become a raised platform');}
 }
});
test('Scott surfaces render finite world-coordinate geometry with matching support',()=>{
 let n=0;addScottApproaches(plan,{add(g){assert.ok([...g.attributes.position.array].every(Number.isFinite));assert.ok(g.attributes.uv&&g.attributes.normal);n++;g.dispose();}});assert.equal(n,plan.surfaces.length);
 for(const s of plan.surfaces){const q=s.vertices.reduce((p,v)=>[p[0]+v[0]/3,p[1]+v[2]/3],[0,0]),[u,v]=s.local(...q);assert.ok(Math.abs(walk.heightAt(...q)-s.height(u,v))<1e-5);assert.ok(plan.heightAt(...q)<=s.height(u,v)+1e-6);}
});
