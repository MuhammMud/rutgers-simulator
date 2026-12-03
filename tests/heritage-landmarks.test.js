import {planNewJersey,buildNewJersey} from '../src/new-jersey-refinement.js';
import {planVoorhees,buildVoorhees} from '../src/voorhees-refinement.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHeritageLandmarks,planHeritageRoofs,HERITAGE_MODEL_HEIGHTS} from '../src/heritage-landmarks.js';
import {roofFacetGeometry} from '../src/college-landmarks.js';
import {inside,project} from '../src/physics.js';
const data=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));
const building=id=>{const b=data.elements.find(e=>e.id===id);return{...b,points:b.geometry.map(project)};};
for(const id of[251382139,251382162,251382382])test(`Heritage ${id} retains source body and finite detailed geometry`,()=>{
 const b=building(id),polys=[];let meshes=0,highest=0;
 const api={box(x,y,z,w,h,d){assert.ok([x,y,z,w,h,d].every(Number.isFinite));highest=Math.max(highest,y+h/2);},polygon(p,y,h){polys.push(p);highest=Math.max(highest,y+h);},sign(){},add(g){meshes++;for(const a of Object.values(g.attributes))assert.ok([...a.array].every(Number.isFinite));assert.ok(g.attributes.uv);const n=g.attributes.normal,v=g.attributes.position;for(let i=0;i<n.count;i++){assert.ok(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))>.5,'no degenerate normals');highest=Math.max(highest,v.getY(i));}g.dispose();}};
 assert.equal(createHeritageLandmarks(api).build(b),true);assert.deepEqual(polys[0],b.points.slice(0,-1));assert.ok(meshes>12);assert.ok(highest<=HERITAGE_MODEL_HEIGHTS[id]+.02);
 // All separately raised bodies (towers/dormer) remain inside the main source
 // collider. Sample each polygon edge just inside its centroid to avoid ties.
 for(const p of polys.slice(1).filter(p=>p!==polys[0])){const c=p.reduce((s,q)=>[s[0]+q[0]/p.length,s[1]+q[1]/p.length],[0,0]);for(const q of p)assert.ok(inside(q[0]*.999+c[0]*.001,q[1]*.999+c[1]*.001,b.points),'raised volumes cannot occupy extra ground');}
});
test('Milledoler supports the falling rear ground without extending its footprint or repeating the tall front mass',()=>{
 const b=building(251382139),volumes=[];
 createHeritageLandmarks({box(){},polygon(points,y,height){volumes.push({points,y,height});},sign(){},add(g){g.dispose();}}).build(b);
 const source=b.points.slice(0,-1),basement=volumes.find(v=>v.y<0);
 assert.deepEqual(basement.points,source);
 assert.ok(basement.y<=-3.2&&basement.y+basement.height>=0,'continuous basement must cover the rear fall and meet the entry datum');
 const tallVolumes=volumes.filter(v=>v.height>0&&v.y+v.height>8);
 assert.ok(tallVolumes.length>0);
 const rearMid=b.points[4].map((n,i)=>(n+b.points[5][i])/2),center=b.points[3];
 const rearInside=rearMid.map((n,i)=>n*.95+center[i]*.05);
 assert.ok(tallVolumes.every(v=>!inside(...rearInside,v.points)),'rear lecture wing must remain visibly lower than the main office wing');
 const roof=planHeritageRoofs(b).find(f=>f.name==='milledoler-lecture');
 assert.ok(roof&&roof.points.every(p=>p[1]<8),'rear wing needs its own lower weather cover');
});
for(const id of[251382139,251382162,251382382])test(`Heritage ${id} roof triangles respect source footprint`,()=>{
 const b=building(id),facets=planHeritageRoofs(b);let area=0;
 for(const f of facets.filter(f=>f.kind==='slope')){const g=roofFacetGeometry(f),v=g.attributes.position;for(let i=0;i<v.count;i+=3){const a=[v.getX(i),v.getZ(i)],c=[v.getX(i+1),v.getZ(i+1)],d=[v.getX(i+2),v.getZ(i+2)];area+=Math.abs((c[0]-a[0])*(d[1]-a[1])-(c[1]-a[1])*(d[0]-a[0]))/2;for(const w of[[1/3,1/3,1/3],[.8,.1,.1],[.1,.8,.1],[.1,.1,.8]])assert.ok(inside(a[0]*w[0]+c[0]*w[1]+d[0]*w[2],a[1]*w[0]+c[1]*w[1]+d[1]*w[2],b.points),`${f.name} must stay inside source outline`);assert.ok(g.attributes.normal.getY(i)>.05);}g.dispose();}
 const p=b.points,footprint=Math.abs(p.slice(0,-1).reduce((s,a,i)=>s+a[0]*p[i+1][1]-a[1]*p[i+1][0],0))/2;
 if(id===251382162)assert.ok(Math.abs(area-footprint)<.01,'New Jersey main roof covers full mapped outline without bridging notches');else assert.ok(area<footprint&&area>100,'verified front roof remains separate from estimated rear cap');
});

// Exercise the section08 builders actually selected by the world, including the
// batch attributes that finite-vertex checks alone did not catch in section07.
for(const [id,build] of [[251382162,buildNewJersey],[251382382,buildVoorhees]])test(`Hamilton refinement ${id} keeps source geometry and valid batch attributes`,()=>{
 const b=building(id),original=structuredClone(b.points);let count=0;
 build(b,{box(...a){assert.ok(a.slice(0,6).every(Number.isFinite));},polygon(p,y,h){assert.ok(p.flat().every(Number.isFinite)&&Number.isFinite(y)&&Number.isFinite(h));},sign(){},add(g){
  for(const key of ['position','normal','uv']){const a=g.attributes[key];assert.ok(a&&a.count>0,key);assert.ok([...a.array].every(Number.isFinite),key);assert.equal(a.count,g.attributes.position.count);}
  const n=g.attributes.normal;for(let i=0;i<n.count;i++)assert.ok(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))>.5,'nondegenerate normal');count++;g.dispose();
 }});
 assert.deepEqual(b.points,original);assert.ok(count>20);
 if(id===251382162)assert.deepEqual(planNewJersey(b).roofFacets,planHeritageRoofs(b),'retain complete mapped roof coverage');
 else {const m=planVoorhees(b);assert.equal(m.volumes.length,2);assert.ok(m.roofClosures.length>0);assert.deepEqual(m.groundFootprints[0],original.slice(0,-1));}
});
