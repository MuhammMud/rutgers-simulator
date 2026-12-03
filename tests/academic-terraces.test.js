import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planAcademicTerraces,addAcademicTerraces} from '../src/academic-terraces.js';
import {createTerrain} from '../src/terrain.js';
import {createWalkSurfaces} from '../src/walk-surfaces.js';
import {project} from '../src/physics.js';
const data=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));
const ways=data.elements.map(e=>({...e,points:e.geometry.map(project)}));
const buildings=ways.filter(w=>w.tags.building&&w.tags.building!=='roof');
for(const b of buildings)if([441863926,441863927,372377096,372376846,88914214].includes(b.id))b.terrainFoundationMode='natural';
const terrain=createTerrain(JSON.parse(fs.readFileSync(new URL('../public/data/terrain.json',import.meta.url))),buildings);
const before=JSON.stringify(ways),plan=planAcademicTerraces({ways,terrain}),walk=createWalkSurfaces(plan.surfaces,{baseHeightAt:plan.heightAt});

test('district terraces retain source alignments and leave distant terrain unchanged',()=>{
 assert.deepEqual(plan.modeledPathIds,[844107412,844107413,688541176,372376850,'sage-entrance']);assert.equal(JSON.stringify(ways),before);assert.equal(plan.terraces.length,3);
 for(const p of[[0,0],[-400,-400],[120,-300]])assert.equal(plan.heightAt(...p),terrain.heightAt(...p));
 for(const f of plan.flights){if(typeof f.id==='number')assert.deepEqual(f.points,ways.find(w=>w.id===f.id).points);assert.ok(f.riser<=.165);for(let i=1;i<f.boundaries.length;i++)assert.ok(f.boundaries[i]-f.boundaries[i-1]>=.2799);}
});
test('section stairs traverse in both directions, including endpoint blends',()=>{
 for(const f of plan.flights){for(let i=0;i<=Math.ceil(f.frame.length/.1);i++){const u=-2.3+(f.frame.length+4.6)*i/Math.ceil(f.frame.length/.1),v=Math.min(f.frame.length+2.3,u+.1),a=f.frame.at(u),b=f.frame.at(v);assert.ok(walk.canTraverse(...a,...b),`up ${f.id} ${u}`);assert.ok(walk.canTraverse(...b,...a),`down ${f.id} ${u}`);}}
});
test('visible surface vertices match support and remain above carved terrain',()=>{
 let count=0;addAcademicTerraces(plan,{box(){},circles:[],add(g){assert.ok([...g.attributes.position.array].every(Number.isFinite));count++;g.dispose();}});assert.ok(count>plan.surfaces.length);
 for(const s of plan.surfaces){const p=s.vertices.map(p=>[p[0],p[2]]),x=p.reduce((a,p)=>a+p[0],0)/3,z=p.reduce((a,p)=>a+p[1],0)/3,[u,d]=s.local(x,z),h=s.height(u,d);assert.ok(Math.abs(walk.heightAt(x,z)-h)<1e-5,`${s.kind} ${s.sourceId}`);assert.ok(plan.heightAt(x,z)<=h-.159);assert.ok(plan.exclude(x,z));}
});
