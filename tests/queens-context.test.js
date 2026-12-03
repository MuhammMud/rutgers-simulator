import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {createQueensContext,planQueensContext,QUEENS_CONTEXT_IDS} from '../src/queens-context.js';
import {project,inside,segmentDistance} from '../src/physics.js';
const source=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url))).elements;
const buildings=QUEENS_CONTEXT_IDS.map(id=>{const b=source.find(e=>e.id===id);return {...b,points:b.geometry.map(project)};});
const contained=(p,poly)=>inside(p[0],p[1],poly)||poly.some((q,i)=>segmentDistance(p[0],p[1],q,poly[(i+1)%poly.length])<.015);
for(const b of buildings)test(b.tags.name+' retains source outline, bounded roof and finite model',()=>{
 const original=structuredClone(b.points),plan=planQueensContext(b),polygons=[],geometry=[],circles=[];
 const api={circles,sign(){},add(g,m){geometry.push({g,m});},box(x,y,z,w,h,d,m,r=0){const g=new THREE.BoxGeometry(w,h,d);g.rotateY(r);g.translate(x,y,z);geometry.push({g,m});},polygon(points,y,h,m){polygons.push({points,y,h,m});}};
 assert.equal(createQueensContext(api).build(b),true);assert.deepEqual(b.points,original,'source points are immutable');
 if(plan.kind==='schanck'){for(const volume of plan.volumes)assert(polygons.some(p=>JSON.stringify(p.points)===JSON.stringify(volume.points)),'separate visible masses preserve the neck recess');}else assert.deepEqual(polygons[0].points,original.slice(0,-1),'base preserves the full original source perimeter');
 for(const volume of plan.volumes)for(let i=0;i<volume.points.length;i++){
  const a=volume.points[i],z=volume.points[(i+1)%volume.points.length];for(let t=0;t<=1;t+=.1)assert.ok(contained([a[0]+(z[0]-a[0])*t,a[1]+(z[1]-a[1])*t],plan.sourceOutline),volume.name+' stays inside mapped envelope');
 }
 for(const facet of plan.roofFacets){const triangles=THREE.ShapeUtils.triangulateShape(facet.map(p=>new THREE.Vector2(p[0],p[2])),[]);for(const tri of triangles){const p=tri.map(i=>facet[i]);for(const [a,c]of [[.2,.2],[.6,.2],[.2,.6]]){const point=[p[0][0]*a+p[1][0]*c+p[2][0]*(1-a-c),p[0][2]*a+p[1][2]*c+p[2][2]*(1-a-c)];assert.ok(contained(point,plan.sourceOutline),'roof must not bridge space beyond source footprint');}}}
 let triangles=0,maxY=0;for(const {g,m}of geometry){const pos=g.attributes.position;assert.ok(g.attributes.uv&&g.attributes.normal,'static material batches require matching position/normal/uv attributes');assert.ok([...pos.array].every(Number.isFinite));g.computeBoundingBox();maxY=Math.max(maxY,g.boundingBox.max.y);triangles+=(g.index?.count||pos.count)/3;if(m==='@campusSlate')for(let i=0;i<g.attributes.normal.count;i++)assert.ok(g.attributes.normal.getY(i)>0,'roof normals face the sky');}
 assert.ok(maxY<18&&triangles<30000,'exterior model stays inside documented height and geometry budget');
 assert.equal(circles.length,plan.kind==='geology'?0:2,'projecting porch columns carry collision proxies');
});
test('Schanck tower and low rear workroom remain distinct, without a dome or tall envelope extrusion',()=>{
 const plan=planQueensContext(buildings.find(b=>b.id===251382275));
 assert.equal(plan.volumes.length,3);assert.equal(plan.volumes[0].points.length,8);assert.equal(plan.volumes[1].points.length,8);
 assert.ok(plan.volumes[0].height>plan.volumes[1].height+3);assert.ok(plan.volumes[1].height>plan.volumes[2].height+1);
 assert.equal(planQueensContext({id:-1}),null);assert.equal(createQueensContext({}).build({id:-1}),false);
});
