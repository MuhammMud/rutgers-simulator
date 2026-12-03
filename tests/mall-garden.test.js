import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {project,inside,segmentDistance} from '../src/physics.js';
import {planCollegeLandscape} from '../src/college-landscape.js';
import {planMallGarden,addMallGarden,mallPlantGeometry,inMallGarden} from '../src/mall-garden.js';

const data=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));
const survey=JSON.parse(fs.readFileSync(new URL('../public/data/scott-survey.json',import.meta.url)));
const ways=data.elements.map(e=>({...e,points:e.id===251382286?survey.selectedRuntimeFootprint.points:e.geometry.map(project)}));
const buildings=ways.filter(w=>w.tags.building&&w.tags.building!=='roof');
const paths=ways.filter(w=>['footway','path','pedestrian','steps','cycleway'].includes(w.tags.highway));
const roads=ways.filter(w=>w.tags.highway&&!['footway','path','steps','pedestrian','cycleway','service','platform','corridor'].includes(w.tags.highway));
const places={yard:{x:-60,z:43},scott:{x:-36,z:18},mall:{x:23,z:-91}};
const exclude=(x,z)=>Math.hypot(x+20,z-4)<22;
const input={ways,buildings,paths,roads,places,exclude,pointFeatures:data.pointFeatures};
const landscape=planCollegeLandscape(input),plan=planMallGarden({...input,landscape});

test('local garden is repeatable and respects full plant envelopes beside mapped surfaces',()=>{
 assert.deepEqual(plan,planMallGarden({...input,landscape}));
 assert.ok(plan.drifts.length>=6&&plan.drifts.length<=15);
 assert.ok(plan.plants.length>=100&&plan.plants.length<=480);
 assert.match(plan.attribution,/interpretive/);
 for(const p of plan.plants){
  assert.ok(inMallGarden(p.x-p.radius,p.z-p.radius)&&inMallGarden(p.x+p.radius,p.z+p.radius));
  for(let j=0;j<8;j++){
   const x=p.x+Math.cos(j*Math.PI/4)*p.radius,z=p.z+Math.sin(j*Math.PI/4)*p.radius;
   assert.equal(exclude(x,z),false,'whole plant stays outside Scott study');
   const mapped=landscape.greens.some(g=>inside(x,z,g.points));
   assert.ok(mapped||plan.authoredZones.some(g=>inside(x,z,g.points)),'whole plant remains in source green or one bounded authored seating strip');
   if(!mapped){assert.equal(p.sourceZone,'mall-bench-backdrop');assert.match(p.source,/not mapped/);}
  }
  for(const b of buildings){assert.equal(inside(p.x,p.z,b.points),false);for(let i=0;i<b.points.length;i++)assert.ok(segmentDistance(p.x,p.z,b.points[i],b.points[(i+1)%b.points.length])>=p.radius+.44);}
  for(const path of paths)for(let i=1;i<path.points.length;i++)assert.ok(segmentDistance(p.x,p.z,path.points[i-1],path.points[i])>=p.radius+(path.tags.highway==='pedestrian'?2:1.2)+.24,'full path width and leaf envelope remain clear');
  for(const road of roads)for(let i=1;i<road.points.length;i++)assert.ok(segmentDistance(p.x,p.z,road.points[i-1],road.points[i])>=p.radius+(road.tags.name==='College Avenue'?8:road.tags.name==='Hamilton Street'?7:6)+.24);
  assert.ok(Object.values(places).every(q=>Math.hypot(p.x-q.x,p.z-q.z)>=5+p.radius));
 }
});

test('Mall rest point gets a low planted backdrop with a clear path-facing approach',()=>{
 const index=plan.drifts.findIndex(d=>d.purpose==='seating backdrop');assert.ok(index>=0);
 const bench=landscape.benches.find(p=>Math.hypot(p.x-56.59296,p.z+115.97021)<.15),plants=plan.plants.filter(p=>p.drift===index);
 assert.ok(plants.length>=6&&plants.length<=14);
 assert.ok(plants.filter(p=>p.kind==='shrub').length>=4,'rest point has a readable shrub backbone');
 for(const p of plants){const dx=p.x-bench.x,dz=p.z-bench.z,back=dx*Math.sin(bench.rotation)+dz*Math.cos(bench.rotation);assert.ok(back>p.radius+1.4,'planting stays behind the seat');assert.ok(Math.hypot(dx,dz)>=1.95+p.radius,'full leaf envelope clears the pad');}
});

test('low plant meshes fit their clearance radii with finite curved surfaces',()=>{
 const radii={shrub:.86,hosta:.62,fern:.57,sedge:.43};
 for(const [kind,radius]of Object.entries(radii)){
  const g=mallPlantGeometry(kind),p=g.attributes.position,n=g.attributes.normal;
  assert.ok(p.count>50&&p.count<2600,`${kind} has a bounded silhouette budget`);
  assert.ok([...p.array,...n.array,...g.attributes.color.array].every(Number.isFinite));
  for(let i=0;i<p.count;i++){assert.ok(Math.hypot(p.getX(i),p.getZ(i))<=radius,`${kind} geometry fits planning envelope`);assert.ok(p.getY(i)>-.04&&p.getY(i)<.86);assert.ok(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))>.9);}
  if(kind==='shrub')assert.ok(Array.from({length:p.count},(_,i)=>p.getY(i)).some(y=>y<.001),'woody stems anchor the shrub at ground level');
  g.dispose();
 }
});

test('ground variation stays on green surfaces and renders in five bounded batches',()=>{
 const scene=new THREE.Scene(),stats=addMallGarden(scene,plan),group=scene.children[0];
 assert.equal(stats.batches,5);assert.ok(stats.groundTriangles<9000);
 let triangles=0;
 for(const mesh of group.children){
  triangles+=(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)/3*(mesh.isInstancedMesh?mesh.count:1);
  if(mesh.isInstancedMesh)assert.ok([...mesh.instanceMatrix.array].every(Number.isFinite));
  if(mesh.isInstancedMesh)assert.equal(mesh.castShadow,mesh.name==='Mall shrub drifts','only the substantial woody shrubs cast extra garden shadows');
 }
 assert.ok(triangles<155000,'close-up modeled leaves stay within the pilot budget');
 assert.ok(plan.ground.opacity.every(a=>a>0&&a<.7),'ground overlay remains translucent');
 for(let i=0;i<plan.ground.positions.length;i+=3){const x=plan.ground.positions[i],z=plan.ground.positions[i+2];assert.ok(inMallGarden(x,z));assert.equal(exclude(x,z),false);assert.ok([...landscape.greens,...plan.authoredZones].some(g=>inside(x,z,g.points)));for(const p of paths)for(let j=1;j<p.points.length;j++)assert.ok(segmentDistance(x,z,p.points[j-1],p.points[j])>=(p.tags.highway==='pedestrian'?2:1.2)+.36);}
});
