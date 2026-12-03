import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planSourceSteps,addSourceSteps} from '../src/source-steps.js';
import {createTerrain} from '../src/terrain.js';
import {createWalkSurfaces} from '../src/walk-surfaces.js';
import {project,BOUNDS} from '../src/physics.js';
const way=(id,points=[[0,0],[10,0]],tags={})=>({id,points,tags:{highway:'steps',...tags}});
const bounds={minX:-20,maxX:20,minZ:-20,maxZ:20};
const linear=x=>-3+x*.1;

test('stairs retain source paths, infer upward direction and share world heights with rendering',()=>{
 const source=way(1,[[10,0],[0,0]]),before=JSON.stringify(source),p=planSourceSteps([source],{heightAt:linear,bounds}),w=createWalkSurfaces(p.surfaces,{baseHeightAt:linear});
 assert.deepEqual(p.modeledIds,[1]);assert.equal(JSON.stringify(source),before);assert.deepEqual(p.flights[0].points,source.points);
 assert.equal(p.flights[0].count,6);assert.equal(p.flights[0].width,2.4);assert.equal(p.flights[0].widthSource,'estimated');
 assert.ok(w.canTraverse(-.16,0,10.16,0));assert.ok(w.canTraverse(10.16,0,-.16,0));
 assert.equal(w.heightAt(-1,0),linear(-1));assert.ok(w.heightAt(.1,0)<0);
 let rendered=0,meshIndex=0;addSourceSteps(p,{add(g,material){
  const surface=p.surfaces[meshIndex++],center=surface.at((surface.u0+surface.u1)/2,0);
  assert.equal(w.heightAt(...center),surface.height());
  assert.equal(material,'@campusLimestone');const pos=g.getAttribute('position'),normal=g.getAttribute('normal');
  assert.ok([...pos.array].every(Number.isFinite));
  for(let i=0;i<pos.count;i++)if(normal.getY(i)>.99){
   const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i);
   // Float32 perimeter vertices can round just outside the exact rectangle.
   assert.ok(Math.abs(y-surface.height())<.00001);assert.ok(y>=linear(x)-.00001);rendered++;
  }
  g.dispose();
 }});assert.ok(rendered>0);
});

test('source count/width are retained only when usable; invalid dimensions are explicit',()=>{
 const p=planSourceSteps([way(1,undefined,{step_count:'8',width:'1.8 m'}),way(2,undefined,{step_count:'1'}),way(3,undefined,{width:'99'})],{heightAt:linear,bounds});
 assert.equal(p.flights[0].count,8);assert.equal(p.flights[0].countSource,'OSM step_count');assert.equal(p.flights[0].width,1.8);assert.equal(p.flights[0].widthSource,'OSM width');
 assert.equal(p.flights[1].width,2.4);assert.equal(p.flights[1].widthSource,'estimated');
 assert.deepEqual(p.stats.skipped,[{id:2,reason:'unsupported-source-step-count'}]);
});

test('non-ground and ambiguous levels never produce false ground stairs',()=>{
 const tags=[{bridge:'yes'},{tunnel:'yes'},{conveying:'forward'},{indoor:'yes'},{layer:'1'},{level:'0;1'},{level:'unknown'},{level:'-1'}];
 const p=planSourceSteps(tags.map((t,i)=>way(i,undefined,t)),{heightAt:linear,bounds});
 assert.equal(p.surfaces.length,0);assert.equal(p.stats.skipped.length,tags.length);
 assert.equal(planSourceSteps([way(9,undefined,{layer:'0',level:'0'})],{heightAt:linear,bounds}).flights.length,1);
});

test('unresolved humps, crossfall, bounds and near-flat paths remain explicitly unresolved',()=>{
 const attempt=(points,heightAt,b=bounds)=>planSourceSteps([way(1,points)],{heightAt,bounds:b});
 assert.equal(attempt([[0,0],[10,0]],x=>x*.1+Math.sin(Math.PI*x/10)*2).stats.skipped[0].reason,'terrain-crest-or-reversal');
 assert.equal(attempt([[0,0],[10,0]],(x,z)=>x*.1+z*.5).stats.skipped[0].reason,'unresolved-endpoint-crossfall');
 assert.equal(attempt([[0,0],[10,0]],x=>x*.01).stats.skipped[0].reason,'near-flat-source-rise');
 assert.equal(attempt([[0,0],[10,0]],linear,{minX:0,maxX:10,minZ:-1,maxZ:1}).stats.skipped[0].reason,'corridor-outside-bounds');
 assert.equal(attempt([[0,0],[5,0],[5,5]],(x,z)=>(x+z)*.1).stats.skipped[0].reason,'unresolved-turn-or-switchback');
});

const osm=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));
const ways=osm.elements.filter(e=>e.geometry).map(e=>({...e,points:e.geometry.map(project)}));
const buildings=ways.filter(e=>e.tags?.building&&e.tags.building!=='roof');
for(const b of buildings){if(b.id===251381434)b.terrainAnchorPoint=[-396.400,-399.615];if(b.id===251382259)b.terrainAnchorPoint=[-334.591,-334.322];}
const terrain=createTerrain(JSON.parse(fs.readFileSync(new URL('../public/data/terrain.json',import.meta.url))),buildings);

test('real Brower/Stonier source stairs connect both ways and clear the terrain corridor',()=>{
 const p=planSourceSteps(ways,{heightAt:terrain.heightAt,bounds:BOUNDS}),w=createWalkSurfaces(p.surfaces,{baseHeightAt:terrain.heightAt});
 for(const id of[320747501,320747502])assert.ok(p.modeledIds.includes(id));
 for(const f of p.flights){
  const a=f.points[0],b=f.points.at(-1),dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),tx=dx/length,tz=dz/length;
  assert.ok(w.canTraverse(a[0]-tx*.16,a[1]-tz*.16,b[0]+tx*.16,b[1]+tz*.16),`forward ${f.id}`);
  assert.ok(w.canTraverse(b[0]+tx*.16,b[1]+tz*.16,a[0]-tx*.16,a[1]-tz*.16),`backward ${f.id}`);
  for(const s of f.surfaces)for(let i=0;i<=20;i++)for(let j=0;j<=8;j++){
   const u=s.u0+(s.u1-s.u0)*i/20,d=s.d0+(s.d1-s.d0)*j/8,q=s.at(u,d);
   assert.ok(s.height(u,d)>=terrain.heightAt(...q)-.001,`buried source tread ${f.id}`);
  }
 }
 assert.equal(p.stats.skipped.find(s=>s.id===1554608034).reason,'elevated');
 assert.ok(p.stats.skipped.some(s=>s.id===320743323&&s.reason==='terrain-crest-or-reversal'));
});
