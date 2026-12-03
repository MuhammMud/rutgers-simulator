import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createMallLandmarks,planMallRoofs,planMurraySections,MALL_MODEL_HEIGHTS} from '../src/mall-landmarks.js';
import {roofFacetGeometry} from '../src/college-landmarks.js';
import {inside,project,blocked} from '../src/physics.js';

const data=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));
const building=id=>{const b=data.elements.find(e=>e.id===id);return {...b,points:b.geometry.map(project)};};
for(const id of [251382144,251382375])test(`Mall landmark ${id} retains its mapped body and produces finite batchable detail`,()=>{
 const b=building(id),polygons=[],circles=[];let count=0,highest=0;
 const api={box(x,y,z,w,h,d){assert.ok([x,y,z,w,h,d].every(Number.isFinite));highest=Math.max(highest,y+h/2);},polygon(p,y,h){polygons.push({p,y,h});},sign(){},circles,
  add(g){count++;for(const attribute of Object.values(g.attributes))assert.ok([...attribute.array].every(Number.isFinite));assert.ok(g.attributes.uv,'all custom geometry must merge with textured batches');const n=g.attributes.normal;for(let i=0;i<n.count;i++)assert.ok(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))>.5,'no degenerate surface normals');for(let i=0;i<g.attributes.position.count;i++)highest=Math.max(highest,g.attributes.position.getY(i));g.dispose();}};
 assert.equal(createMallLandmarks(api).build(b),true);assert.ok(count>8);assert.deepEqual(polygons[0].p,b.points.slice(0,-1));
 assert.ok(highest<=MALL_MODEL_HEIGHTS[id]+.02,'reported height must include authored roof ornament');
 if(id===251382144){
  assert.equal(circles.length,2);for(const c of circles)assert.equal(blocked(c.x,c.z,[b.points],circles,.3),true);
  const center={x:(circles[0].x+circles[1].x)/2,z:(circles[0].z+circles[1].z)/2};
  assert.equal(blocked(center.x,center.z,[b.points],circles,.3),false,'Murray portal must remain approachable between projecting columns');
 }
});

for(const id of [251382144,251382375])test(`Mall roof ${id} stays inside the source outline`,()=>{
 const b=building(id),study=planMallRoofs(b);let area=0;
 for(const f of study.facets.filter(f=>f.kind==='slope')){
  const g=roofFacetGeometry(f),v=g.attributes.position;
  for(let i=0;i<v.count;i+=3){
   const a=[v.getX(i),v.getZ(i)],c=[v.getX(i+1),v.getZ(i+1)],d=[v.getX(i+2),v.getZ(i+2)];
   area+=Math.abs((c[0]-a[0])*(d[1]-a[1])-(c[1]-a[1])*(d[0]-a[0]))/2;
   for(const w of [[1/3,1/3,1/3],[.8,.1,.1],[.1,.8,.1],[.1,.1,.8]])assert.equal(inside(a[0]*w[0]+c[0]*w[1]+d[0]*w[2],a[1]*w[0]+c[1]*w[1]+d[1]*w[2],b.points),true,`${f.name} must not bridge empty space outside mapped walls`);
   assert.ok(g.attributes.normal.getY(i)>.05);
  }g.dispose();
 }
 const p=b.points,footprint=Math.abs(p.slice(0,-1).reduce((s,a,i)=>s+a[0]*p[i+1][1]-a[1]*p[i+1][0],0))/2;
 assert.ok(Math.abs(area-footprint)<.01,'section roofs must cover the source polygon exactly once without bridging the footprint notches');
});
test('Murray confines the third storey to the front pavilion and supports the rear grade drop',()=>{
 const b=building(251382144),study=planMurraySections(b),rear=study.front.point(study.front.length/2,-35),volumes=[];
 const parts=study.regions.filter(r=>inside(...rear,r.points));assert.equal(parts.length,1);assert.equal(parts[0].name,'rear-stem');
 assert.ok(parts[0].top<study.regions.find(r=>r.name==='front-central').top-2,'FCA third-floor plan marks the rear as roof below');
 createMallLandmarks({box(){},polygon(p,y,h){volumes.push({p,y,h});},add(g){g.dispose();},sign(){},circles:[]}).build(b);
 const buried=volumes.find(v=>v.y<0);assert.deepEqual(buried.p,b.points.slice(0,-1));assert.ok(buried.y<=-5&&buried.y+buried.h>=0);
 for(const v of volumes.filter(v=>v.y+v.h>12))assert.equal(inside(...rear,v.p),false,'rear cannot inherit the tall main front extrusion');
 assert.equal(b.murrayStudy.threshold,.22);
});
