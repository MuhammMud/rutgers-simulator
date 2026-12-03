import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createAcademicLandmarks,academicRoof,academicMassing} from '../src/academic-landmarks.js';
import {roofFacetGeometry} from '../src/college-landmarks.js';
import {project,inside} from '../src/physics.js';
const source=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));
for(const id of [441863926,441863927])test(`Academic roof retains wing footprint and central walkway: ${id}`,()=>{
 const b=source.elements.find(e=>e.id===id),p=b.geometry.map(project),expected=Math.abs(p.slice(0,-1).reduce((s,a,i)=>s+a[0]*p[i+1][1]-a[1]*p[i+1][0],0))/2;
 let area=0;
 for(const f of academicRoof(p)){
  const g=roofFacetGeometry(f),v=g.attributes.position;
  assert.ok([...v.array].every(Number.isFinite));
  if(f.kind==='slope')for(let i=0;i<v.count;i+=3){
   const a=[v.getX(i),v.getZ(i)],b=[v.getX(i+1),v.getZ(i+1)],c=[v.getX(i+2),v.getZ(i+2)];
   area+=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2;
   assert.ok(inside((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,p),'roof cannot span the gap between wings');
  }g.dispose();
 }
 assert.ok(Math.abs(area-expected)<.02);
});
test('route models preserve source outlines and produce finite scene geometry',()=>{
 for(const id of [441863926,441863927,251382381]){
  const b=source.elements.find(e=>e.id===id),points=b.geometry.map(project),copy=JSON.stringify(points);let shapes=0;
  const model=createAcademicLandmarks({box(...v){assert.ok(v.slice(0,6).every(Number.isFinite));},polygon(p){assert.ok(p.every(q=>q.every(Number.isFinite)));shapes++;},sign(){},add(g){assert.ok([...g.attributes.position.array].every(Number.isFinite));g.dispose();}});
  assert.equal(model.build({...b,points}),true);assert.ok(shapes>=2);assert.equal(JSON.stringify(points),copy);
 }
});


test('Zimmerli entry aligns with the mapped recessed main entrance, not the solid wall',()=>{
 const xml=fs.readFileSync(new URL('../sources/college-avenue/osm-expanded.xml',import.meta.url),'utf8');
 const tag=xml.match(/<node\b[^>]*\bid="4404640335"[^>]*>/)?.[0];
 assert.ok(tag,'preserved source must include the audited main entrance');
 const entry=project({lat:Number(tag.match(/\blat="([^"]+)"/)[1]),lon:Number(tag.match(/\blon="([^"]+)"/)[1])});
 const b=source.elements.find(e=>e.id===251382381),boxes=[];
 const model=createAcademicLandmarks({box(...args){boxes.push(args);},polygon(){},sign(){},add(g){g.dispose();}});
 model.build({...b,points:b.geometry.map(project)});
 const opening=boxes.find(args=>args[6]==='#4b3930');
 assert.ok(opening,'museum entrance opening must be rendered');
 assert.ok(Math.hypot(opening[0]-entry[0],opening[2]-entry[1])<.3,
  'door should sit at the OSM entrance, with only its shallow facade offset');
});

// Protect the actual reference correction: a full ground footprint must not
// silently become a full-footprint upper extrusion again.
test('Academic projecting lower volumes retain ground footprint beneath inset upper roofs',()=>{
 const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0))/2;
 for(const id of [441863926,441863927]){
  const b=source.elements.find(e=>e.id===id),points=b.geometry.map(project),m=academicMassing(points,id);
  assert.deepEqual(m.lower,points.slice(0,-1));
  assert.ok(area(m.upper)<area(m.lower)*.9,'brick bar must reveal the lower projection');
  let roofArea=0;
  for(const f of academicRoof(m.upper,m.eave,m.rise)){
   const g=roofFacetGeometry(f),v=g.attributes.position;
   if(f.kind==='slope')for(let i=0;i<v.count;i+=3){
    const a=[v.getX(i),v.getZ(i)],b=[v.getX(i+1),v.getZ(i+1)],c=[v.getX(i+2),v.getZ(i+2)];
    assert.ok(inside((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,m.lower),'roof stays in source footprint');
    roofArea+=area([a,b,c]);
   }g.dispose();
  }
  assert.ok(Math.abs(roofArea-area(m.upper))<.02,'upper roof must cover only the upper bar');
 }
});
