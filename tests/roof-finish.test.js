import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planRoofFinish,addRoofFinish} from '../src/roof-finish.js';
import {planMallRoofs} from '../src/mall-landmarks.js';
import {planHeritageRoofs} from '../src/heritage-landmarks.js';
import {project} from '../src/physics.js';
const data=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));
const buildings=[251382144,251382375,251382139].map(id=>{const b=data.elements.find(e=>e.id===id);return {...b,points:b.geometry.map(project)};});
test('roof finish follows existing slope edges without duplicate ridge caps and stays bounded',()=>{
 let triangles=0;
 for(const b of buildings){
  const facets=b.id===251382139?planHeritageRoofs(b):planMallRoofs(b).facets,plan=planRoofFinish(facets);
  assert.ok(plan.caps.some(c=>c.kind==='ridge'));
  const key=(a,c)=>[a.map(n=>n.toFixed(4)).join(','),c.map(n=>n.toFixed(4)).join(',')].sort().join('|'),edges=new Set(facets.filter(f=>f.kind==='slope').flatMap(f=>f.points.map((p,i)=>key(p,f.points[(i+1)%f.points.length]))));
  const details=plan.caps.map(c=>key(c.a,c.b));assert.equal(new Set(details).size,details.length,'shared ridge must not receive duplicate overlapping caps');
  for(const edge of details)assert.ok(edges.has(edge),'finish follows source-derived facet edges rather than bridging roof notches');
  addRoofFinish({add(g){for(const attribute of Object.values(g.attributes))assert.ok([...attribute.array].every(Number.isFinite));const normals=g.attributes.normal;for(let i=0;i<normals.count;i++)assert.ok(Math.hypot(normals.getX(i),normals.getY(i),normals.getZ(i))>.5);triangles+=(g.index?.count||g.attributes.position.count)/3;g.dispose();}},facets);
 }
 assert.ok(triangles<2500,'three buildings share a restrained construction-detail budget');
});
