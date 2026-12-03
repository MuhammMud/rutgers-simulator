import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createCollegeLandmarks,planHonorsRoof,roofFacetGeometry} from '../src/college-landmarks.js';
import {project,blocked,inside} from '../src/physics.js';

const source=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));
for(const id of [251381216])test(`projecting entrance columns collide while the gap stays open: ${id}`,()=>{
 const b=source.elements.find(e=>e.id===id),points=b.geometry.map(project),circles=[];
 const model=createCollegeLandmarks({box(){},polygon(){},sign(){},add(g){g.dispose();},circles});
 assert.equal(model.build({...b,points}),true);
 assert.ok(circles.length>=2);
 for(const c of circles)assert.equal(blocked(c.x,c.z,[points],circles,.3),true);
 const [a,b2]=circles,gap=[(a.x+b2.x)/2,(a.z+b2.z)/2];
 assert.equal(blocked(gap[0],gap[1],[points],circles,.3),false,'entry bay must remain walkable between columns');
});

test('Honors slopes cover the real U-shaped footprint without filling the courtyard',()=>{
 const p=source.elements.find(e=>e.id===372377096).geometry.map(project),study=planHonorsRoof(p);
 const expected=Math.abs(p.slice(0,-1).reduce((sum,a,i)=>sum+a[0]*p[i+1][1]-a[1]*p[i+1][0],0))/2;
 let area=0;
 for(const facet of study.facets){
  const g=roofFacetGeometry(facet),v=g.attributes.position;
  for(const a of Object.values(g.attributes))assert.ok([...a.array].every(Number.isFinite));
  if(facet.kind==='slope')for(let i=0;i<v.count;i+=3){
   const a=[v.getX(i),v.getZ(i)],b=[v.getX(i+1),v.getZ(i+1)],c=[v.getX(i+2),v.getZ(i+2)];
   area+=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2;
   for(const weights of [[1/3,1/3,1/3],[.8,.1,.1],[.1,.8,.1],[.1,.1,.8]])assert.ok(inside(a[0]*weights[0]+b[0]*weights[1]+c[0]*weights[2],a[1]*weights[0]+b[1]*weights[1]+c[1]*weights[2],p),`${facet.name} must remain within the source footprint`);
   assert.ok(g.attributes.normal.getY(i)>.05,'slate faces slope upward, never become vertical courtyard infill');
  }
  g.dispose();
 }
 assert.ok(Math.abs(area-expected)<.01,'roof projection must cover the footprint exactly once');
});

test('Honors courtyard eaves stay at the cornice; gables exist only at short wing ends',()=>{
 const p=source.elements.find(e=>e.id===372377096).geometry.map(project),study=planHonorsRoof(p);
 assert.deepEqual(study.facets.filter(f=>f.kind==='gable').map(f=>f.name),['north-end','south-end']);
 for(let i=15;i<=21;i++){
  const vertices=study.facets.filter(f=>f.kind==='slope').flatMap(f=>f.points).filter(q=>Math.hypot(q[0]-p[i][0],q[2]-p[i][1])<.001);
  assert.ok(vertices.length>0);assert.ok(vertices.every(q=>q[1]===study.eave),`courtyard source vertex ${i} cannot rise into a brick wedge`);
 }
});


test('Student Center source passage and recessed main approach remain open while piers collide',()=>{
 const raw=source.elements.find(e=>e.id===251382259),points=raw.geometry.map(project),original=JSON.stringify(points),b={...raw,points};
 const model=createCollegeLandmarks({box(){},polygon(){},sign(){},add(g){assert.ok([...g.attributes.position.array].every(Number.isFinite));g.dispose();}});
 assert.equal(model.build(b),true);
 assert.equal(JSON.stringify(points),original,'upper footprint must not be shifted or reshaped');
 assert.equal(b.groundFootprints.length,6,'two enclosed ground bodies, atrium and three piers');
 const f=b.studentCenterFront,at=(u,v)=>[f.origin[0]+f.tangent[0]*u+f.normal[0]*v,f.origin[1]+f.tangent[1]*u+f.normal[1]*v];
 for(const u of [.9,15.8,f.length-.9])assert.equal(blocked(...at(u,-.9),b.groundFootprints,[],.38),true,'brick pier must block walking');
 assert.equal(blocked(...at(f.entryU,-2.5),b.groundFootprints,[],.38),false,'main doors must have an open recessed approach');
 assert.equal(blocked(...at(f.entryU,-7),b.groundFootprints,[],.38),true,'closed building beyond doors remains solid');
 const path=source.elements.find(e=>e.id===972908904).geometry.map(project),[a,c]=path,dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz);
 for(let t=0;t<=1;t+=.025)for(const side of [-.5,0,.5]){
  const x=a[0]+dx*t-dz/length*side,z=a[1]+dz*t+dx/length*side;
  assert.equal(blocked(x,z,b.groundFootprints,[],.38),false,'full player body must clear mapped passage');
 }
});


test('Honors new entrance and terrace projections preserve the mapped stair and courtyard approaches',()=>{
 const raw=source.elements.find(e=>e.id===372377096),points=raw.geometry.map(project),original=JSON.stringify(points),b={...raw,points,honorsEntranceBase:-2.7};
 const model=createCollegeLandmarks({box(...args){assert.ok(args.slice(0,6).every(Number.isFinite));},polygon(){},sign(){},add(g){assert.ok([...g.attributes.position.array].every(Number.isFinite));g.dispose();}});
 assert.equal(model.build(b),true);
 assert.equal(JSON.stringify(points),original);
 assert.equal(b.honorsEntrance.relativeHeight,-2.7,'door uses shared terrain-relative threshold');
 for(const id of [688541176,688541178]){
  const path=source.elements.find(e=>e.id===id).geometry.map(project);
  for(let i=1;i<path.length;i++)for(let t=0;t<=1;t+=.025){
   const q=path[i-1].map((v,k)=>v*(1-t)+path[i][k]*t);
   assert.equal(blocked(...q,b.groundFootprints.slice(1),[],.38),false,'new facade projections must not obstruct source approach');
  }
 }
});
