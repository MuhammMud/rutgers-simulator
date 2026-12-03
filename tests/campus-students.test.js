import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {planCampusStudents,createStudentState,stepCampusStudents,createCampusStudents} from '../src/campus-students.js';
import {project,blocked,segmentDistance,BOUNDS} from '../src/physics.js';
import {planCollegeLandscape} from '../src/college-landscape.js';

const data=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url))),survey=JSON.parse(fs.readFileSync(new URL('../public/data/scott-survey.json',import.meta.url)));
const ways=data.elements.map(e=>({...e,points:e.id===251382286?survey.selectedRuntimeFootprint.points:e.geometry.map(project)}));
const buildings=ways.filter(w=>w.tags.building&&w.tags.building!=='roof'),paths=ways.filter(w=>['footway','path','pedestrian','steps','cycleway'].includes(w.tags.highway)),roads=ways.filter(w=>w.tags.highway&&!['footway','path','steps','pedestrian','cycleway','service','platform','corridor'].includes(w.tags.highway));
const landscape=planCollegeLandscape({ways,buildings,paths,roads,bounds:BOUNDS,pointFeatures:data.pointFeatures});
const input={polys:buildings.map(b=>b.points),circles:landscape.circles,paths},plan=planCampusStudents(input);

test('fictional students have reproducible source-path routes with full body clearance',()=>{
 assert.deepEqual(plan,planCampusStudents(input));assert.equal(plan.people.length,12);assert.equal(plan.routes.length,4);
 for(const r of plan.routes){
  const way=paths.find(w=>w.id===r.sourceId);assert.ok(way);
  for(let d=0;d<=r.length;d+=.12){const t=d/r.length,x=r.from.x+(r.to.x-r.from.x)*t,z=r.from.z+(r.to.z-r.from.z)*t;
   assert.equal(blocked(x,z,input.polys,input.circles,.4),false,'body stays clear between route samples');
   assert.ok(way.points.some((b,i)=>i&&segmentDistance(x,z,way.points[i-1],b)<.39),'walker follows an offset inside a source path');
  }
 }
 for(const s of plan.people.filter(s=>s.kind!=='walk'))assert.equal(blocked(s.x,s.z,input.polys,input.circles,.65),false);
});

test('walking is bounded, turns smoothly and yields before reaching the player',()=>{
 const states=createStudentState(plan),s=states[0],start={x:s.x,z:s.z};
 const r=s.route,dx=(r.to.x-r.from.x)/r.length,dz=(r.to.z-r.from.z)/r.length;
 stepCampusStudents(states,30,{player:{x:s.x+dx*.9,z:s.z+dz*.9}});assert.equal(s.moving,false);assert.equal(s.x,start.x);assert.equal(s.z,start.z);
 stepCampusStudents(states,30,{});assert.ok(Math.hypot(s.x-start.x,s.z-start.z)<=s.speed*.05+.00001,'large time deltas cannot jump through scenery');
 s.progress=r.length;s.x=r.to.x;s.z=r.to.z;s.direction=-1;s.waiting=1.3;const yaw=s.yaw;
 stepCampusStudents(states,.05,{});assert.ok(Math.abs(s.yaw-yaw)<=.1250001);assert.equal(s.moving,false,'turning happens before forward movement resumes');
 for(let i=0;i<2000;i++){stepCampusStudents(states,.05,{});for(const q of states)assert.equal(blocked(q.x,q.z,input.polys,input.circles,.4),false);}
});

test('reduced motion freezes locomotion and pauses gestures without changing source placement',()=>{
 const states=createStudentState(plan),before=states.map(s=>({x:s.x,z:s.z,yaw:s.yaw,time:s.time}));
 for(let i=0;i<120;i++)stepCampusStudents(states,1/60,{reducedMotion:true});
 assert.deepEqual(states.map(s=>({x:s.x,z:s.z,yaw:s.yaw,time:s.time})),before);
});

test('animated original students use four shared draw batches with finite transforms',()=>{
 const scene=new THREE.Scene(),students=createCampusStudents(scene,input);assert.equal(students.stats.students,12);assert.equal(students.stats.fictional,true);assert.equal(students.stats.batches,4);
 let triangles=0;
 for(let frame=0;frame<120;frame++)students.update(1/60,{player:{x:33,z:-74},isDay:true});
 for(const mesh of scene.children[0].children){
  assert.equal(mesh.isInstancedMesh,true);assert.equal(mesh.castShadow,false,'contact shading does not depend on a moving sun-shadow pass');
  assert.ok([...mesh.instanceMatrix.array].every(Number.isFinite));assert.ok([...mesh.geometry.attributes.position.array].every(Number.isFinite));
  triangles+=(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)/3*mesh.count;
 }
 assert.ok(triangles<90000,'all ambient characters stay below the bounded geometry budget');
 students.dispose();assert.equal(scene.children.length,0);
});

test('launch districts stay on mapped routes and surfaces, with bounded population',()=>{
 const launch=planCampusStudents({...input,ways,roads,studentCenter:{ways,roads},libraryWalk:{ways,roads}});
 assert.ok(launch.people.length<=28);assert.ok(launch.people.length>plan.people.length);
 for(const district of['yard','academic','bishop','hillel'])assert.ok(launch.people.some(p=>p.district===district),district+' has eligible campus life');
 for(const p of launch.people.filter(p=>['yard','academic','bishop','hillel'].includes(p.district))){
  if(p.kind==='walk'){
   const source=paths.find(w=>w.id===p.route.sourceId);assert.ok(source);assert.ok(!['steps','cycleway'].includes(source.tags.highway));
   for(let d=0;d<=p.route.length;d+=.15){const t=d/p.route.length,x=p.route.from.x+(p.route.to.x-p.route.from.x)*t,z=p.route.from.z+(p.route.to.z-p.route.from.z)*t;assert.equal(blocked(x,z,input.polys,input.circles,.4),false);}
  }else assert.equal(blocked(p.x,p.z,input.polys,input.circles,.65),false);
 }
});

test('new district route selection honors discontinuous walk heights',()=>{
 const launch=planCampusStudents({...input,ways,roads,canTraverse:()=>false});
 assert.equal(launch.people.filter(p=>p.district&&p.kind==='walk').length,0,'no long route is accepted across rejected ground connections');
});
