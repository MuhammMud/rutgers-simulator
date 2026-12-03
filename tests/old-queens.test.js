import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planOldQueens,buildOldQueens,OLD_QUEENS_HEIGHT} from '../src/old-queens.js';
import {roofFacetGeometry} from '../src/college-landmarks.js';
import {project,inside} from '../src/physics.js';
const data=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));
const building=()=>{const b=data.elements.find(e=>e.id===251382204);return {...b,points:b.geometry.map(project)};};
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0))/2;
test('Old Queens roof covers source outline once and keeps mapped west vestibule low',()=>{
 const b=building(),before=JSON.stringify(b.points),plan=planOldQueens(b);let covered=0;
 assert.equal(JSON.stringify(b.points),before);assert.equal(plan.core.length,plan.points.length-2);
 for(const f of plan.facets){const g=roofFacetGeometry(f),v=g.attributes.position;for(let i=0;i<v.count;i+=3){const a=[v.getX(i),v.getZ(i)],c=[v.getX(i+1),v.getZ(i+1)],d=[v.getX(i+2),v.getZ(i+2)];covered+=area([a,c,d]);assert.ok(inside((a[0]+c[0]+d[0])/3,(a[1]+c[1]+d[1])/3,plan.points));assert.ok(g.attributes.normal.getY(i)>.05);}g.dispose();}
 assert.ok(Math.abs(covered-area(plan.points))<.02);assert.ok(plan.facets.find(f=>f.name==='west-vestibule').points.every(p=>p[1]===3.22));
});
test('Old Queens emits finite material batches within its declared height and near-grade entries',()=>{
 const b=building(),volumes=[],circles=[];let highest=-Infinity,count=0;
 const api={circles,box(x,y,z,w,h,d){assert.ok([x,y,z,w,h,d].every(Number.isFinite));assert.ok(Math.min(w,h,d)>0);highest=Math.max(highest,y+h/2);},polygon(p,y,h){volumes.push({p,y,h});},add(g){count++;assert.ok(g.attributes.uv);for(const a of Object.values(g.attributes))assert.ok([...a.array].every(Number.isFinite));const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){highest=Math.max(highest,p.getY(i));assert.ok(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))>.5);}g.dispose();},sign(){}};
 assert.equal(buildOldQueens(b,api),true);assert.ok(count>40);assert.ok(highest<=OLD_QUEENS_HEIGHT);assert.deepEqual(volumes[0].p,b.points.slice(0,-1));assert.ok(volumes[0].y<-.5);assert.equal(circles.length,4);
 assert.deepEqual(b.oldQueensStudy.entries.map(e=>[e.key,e.threshold]),[['south',.16],['north',-.04],['west',.16],['east',.16]]);assert.deepEqual(b.groundFootprints,[b.points.slice(0,-1)]);
});
