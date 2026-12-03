import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {project,blocked,BOUNDS} from '../src/physics.js';
import {PLACES} from '../src/world.js';
const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url)));
const data=read('../public/data/osm.json');
const college=read('../public/data/college-avenue.json');
const scott=read('../public/data/scott-survey.json');
const buildings=data.elements.filter(e=>e.tags.building&&e.tags.building!=='roof');
const polys=buildings.map(e=>e.id===251382286?scott.selectedRuntimeFootprint.points:e.geometry.map(project));

test('College Avenue manifest matches six closed source footprints and live bounds',()=>{
 assert.deepEqual(college.bounds,BOUNDS);
 assert.deepEqual(college.landmarks.map(p=>p.id).sort(),['chapel','gym','honors','library','queens','studentcenter']);
 assert.equal(new Set(data.elements.map(e=>e.id)).size,data.elements.length,'source way IDs stay unique');
 for(const landmark of college.landmarks){
  const source=data.elements.find(e=>e.id===landmark.osmId);
  assert.ok(source?.tags.building,landmark.name+' needs a source building');
  assert.equal(source.tags.name,landmark.sourceName);
  assert.deepEqual(source.geometry[0],source.geometry.at(-1));
  assert.ok(landmark.style&&landmark.heightStatus.includes('estimate'),'authored heights stay explicit');
  const place=PLACES[landmark.id];assert.ok(place,'source landmark keeps a playable destination');
  assert.ok(['x','z','yaw','pitch'].every(k=>Number.isFinite(place[k])));
  assert.ok(Math.hypot(place.x-landmark.spawn.x,place.z-landmark.spawn.z)<100,'reviewed entrance stays by its source landmark');
 }
 for(const building of buildings){
  assert.ok(building.geometry.length>=4,String(building.id));
  assert.deepEqual(building.geometry[0],building.geometry.at(-1),String(building.id));
  assert.ok(building.geometry.every(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)),String(building.id));
 }
});

test('expansion preserves Scott source data and its selected Rutgers footprint',()=>{
 const prior=read('../sources/college-avenue/v07-runtime-osm.json');
 assert.deepEqual(data.elements.find(e=>e.id===251382286),prior.elements.find(e=>e.id===251382286));
 const original=read('../sources/scott-survey/rutgers-scott.json').features[0].geometry.rings[0];
 assert.equal(original.length,scott.selectedRuntimeFootprint.points.length);
 original.forEach(([lon,lat],i)=>{
  const expected=project({lon,lat}),actual=scott.selectedRuntimeFootprint.points[i];
  assert.ok(Math.hypot(actual[0]-expected[0],actual[1]-expected[1])<1e-5);
 });
});

test('all navigation starts connect through collision-free exterior space',()=>{
 // Tests mapped building collision, including the effective Scott GIS outline.
 // Runtime furniture/trees are separately checked by landscape/browser tests.
 for(const id of ['yard','scott','mall',...college.landmarks.map(p=>p.id)])assert.ok(PLACES[id],'original campus destinations remain');
 for(const [id,p] of Object.entries(PLACES))assert.equal(blocked(p.x,p.z,polys),false,id+' starts clear');
 const step=4,start=PLACES.yard,queue=[[0,0]],seen=new Set(['0,0']);
 const remaining=new Map(Object.entries(PLACES).filter(([id])=>id!=='yard'));
 // Padding by half the sampling interval makes every sampled link conservative
 // for the actual .38 m player radius, including thin polygon corners.
 function clearLink(ax,az,bx,bz){
  const count=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.32));
  for(let i=0;i<=count;i++)if(blocked(ax+(bx-ax)*i/count,az+(bz-az)*i/count,polys,[],.54))return false;
  return true;
 }
 let head=0;
 while(head<queue.length&&remaining.size){
  const [ix,iz]=queue[head++],x=start.x+ix*step,z=start.z+iz*step;
  for(const [id,p] of remaining)if(Math.hypot(x-p.x,z-p.z)<=step&&clearLink(x,z,p.x,p.z))remaining.delete(id);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=ix+dx,nz=iz+dz,key=nx+','+nz,px=start.x+nx*step,pz=start.z+nz*step;
   if(seen.has(key)||px<BOUNDS.minX+.54||px>BOUNDS.maxX-.54||pz<BOUNDS.minZ+.54||pz>BOUNDS.maxZ-.54)continue;
   if(blocked(px,pz,polys,[],.54)){seen.add(key);continue;}
   if(clearLink(x,z,px,pz)){seen.add(key);queue.push([nx,nz]);}
  }
 }
 assert.deepEqual([...remaining.keys()],[],'each exact start must join the same exterior grid without teleporting');
});
