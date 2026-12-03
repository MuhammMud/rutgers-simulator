import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planCollegeLandscape,addCampusLandscapeDetail} from '../src/college-landscape.js';
import * as THREE from 'three';
import {project,inside,segmentDistance} from '../src/physics.js';
const data=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));
const ways=data.elements.map(e=>({...e,points:e.geometry.map(project)}));
const buildings=ways.filter(e=>e.tags.building&&e.tags.building!=='roof');
const roads=ways.filter(e=>e.tags.highway&&!['footway','path','steps','pedestrian','cycleway','service','platform','corridor'].includes(e.tags.highway));
const paths=ways.filter(e=>['footway','path','pedestrian','steps','cycleway'].includes(e.tags.highway));
const bounds={minX:-650,maxX:245,minZ:-720,maxZ:255};
const places={yard:{x:-60,z:43},scott:{x:-36,z:18},mall:{x:23,z:-91}};
const college=JSON.parse(fs.readFileSync(new URL('../public/data/college-avenue.json',import.meta.url)));
for(const landmark of college.landmarks)if(landmark.spawn)places[landmark.id]=landmark.spawn;
const exclude=(x,z)=>Math.hypot(x+25,z-6)<22;
const input={ways,buildings,roads,paths,pointFeatures:data.pointFeatures,bounds,places,exclude};

test('campus planting is bounded, reproducible and preserves paths and starts',()=>{
 const a=planCollegeLandscape(input),b=planCollegeLandscape(input);
 assert.deepEqual(a.trees,b.trees,'rebuilds must keep the same landscape');
 assert.ok(a.trees.length>=300&&a.trees.length<=360,'full campus has a bounded canopy budget');
 assert.ok(a.groundcover.length<=2200);
 assert.equal(a.circles.length,a.trees.length);
 for(const t of a.trees){
  assert.ok(t.x>bounds.minX&&t.x<bounds.maxX&&t.z>bounds.minZ&&t.z<bounds.maxZ);
  assert.equal(exclude(t.x,t.z),false,'Scott pilot exclusion stays clear');
  assert.ok(Object.values(places).every(p=>Math.hypot(t.x-p.x,t.z-p.z)>=7),'arrival space remains open');
  if(t.kind!=='mapped')for(const p of Object.values(places)){
   if(!Number.isFinite(p.yaw))continue;
   const forward=-(t.x-p.x)*Math.sin(p.yaw)-(t.z-p.z)*Math.cos(p.yaw);
   const sideways=Math.abs((t.x-p.x)*Math.cos(p.yaw)-(t.z-p.z)*Math.sin(p.yaw));
   assert.ok(forward<=0||forward>=28||sideways>=4.8,'interpreted crowns leave each arrival landmark visible');
  }
  assert.ok(buildings.every(b=>!inside(t.x,t.z,b.points)),'trees cannot grow through buildings');
  for(const area of ways.filter(w=>w.tags.amenity==='parking'||['pitch','track','playground'].includes(w.tags.leisure)))assert.equal(inside(t.x,t.z,area.points),false,'parking and sports surfaces remain unplanted');
  if(t.kind!=='mapped')for(const p of paths)for(let i=1;i<p.points.length;i++)assert.ok(segmentDistance(t.x,t.z,p.points[i-1],p.points[i])>=2.35,'authored trunks must stay beside paths');
 }
 for(const [x,z] of a.groundcover)assert.ok(a.greens.some(g=>inside(x,z,g.points)),'ground detail stays on mapped green areas');
});

test('understory stays in mapped greens beside paths with bounded instance cost',()=>{
 const plan=planCollegeLandscape(input),scene=new THREE.Scene(),beds=[];
 assert.ok(plan.beds.length>=8&&plan.beds.length<=42,'campus route receives bounded planting drifts');
 assert.ok(plan.shrubs.length<=280&&plan.perennials.length<=560&&plan.leafLitter.length<=1100);
 for(const bed of plan.beds){
  const green=plan.greens.find(g=>g.id===bed.sourceGreenId);assert.ok(green);
  for(const [x,z]of bed.points){
   assert.ok(inside(x,z,green.points),'entire bed follows a mapped green');
   assert.equal(exclude(x,z),false,'Scott pilot remains untouched');
   assert.ok(Object.values(places).every(p=>Math.hypot(x-p.x,z-p.z)>=6),'arrival buffer remains open');
   for(const path of paths)for(let i=1;i<path.points.length;i++)assert.ok(segmentDistance(x,z,path.points[i-1],path.points[i])>=1.65,'bed edges stay clear of walking paths');
  }
 }
 addCampusLandscapeDetail(scene,plan,{add:(g,m)=>beds.push({g,m}),textureFactory:()=>null});
 assert.equal(beds.length,plan.beds.length);
 for(const {g} of beds){assert.ok([...g.attributes.normal.array].every(Number.isFinite));assert.ok(g.attributes.normal.getY(0)>.9,'garden feather faces upward');assert.ok([...g.attributes.gardenOpacity.array].some(a=>a===0)&&[...g.attributes.gardenOpacity.array].some(a=>a===1),'earth blends to grass at the boundary');}
 assert.ok(new Set(scene.children.map(m=>m.material)).size<=7,'local plant batches retain at most seven shared materials');
 assert.ok(scene.children.every(m=>m.userData.spatialCell),'plant batches have spatial bounds');
 let triangles=0;for(const mesh of scene.children){
  assert.equal(mesh.isInstancedMesh,true);triangles+=(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)/3*mesh.count;
  assert.ok([...mesh.instanceMatrix.array].every(Number.isFinite),'plant transforms must be finite');
 }
 assert.ok(triangles<25000,'fine sprigs cost under 25k triangles instead of solid shrub balls');
});

test('canopy reaches campus cores and authored verge placement stays beside source paths',()=>{
 const plan=planCollegeLandscape(input);
 for(const [id,minimum]of [['queens',55],['mall',85],['avenue',40],['library',45]])assert.ok(plan.districtCounts[id]>=minimum,`${id} keeps its share of core canopy`);
 for(const [id,minimum]of [['library',20],['studentcenter',15],['gym',12],['mall',45]]){
  const p=places[id];assert.ok(plan.trees.filter(t=>Math.hypot(t.x-p.x,t.z-p.z)<65).length>=minimum,`${id} arrival has nearby canopy`);
 }
 for(const t of plan.trees.filter(t=>t.kind==='verge')){
  const zone=plan.authoredZones.find(z=>z.id===t.sourceId);assert.ok(zone&&inside(t.x,t.z,zone.points));
  assert.ok(paths.some(p=>p.points.some((a,i)=>i&&segmentDistance(t.x,t.z,p.points[i-1],a)<8.01)),'authored trees stay in narrow path-side verges');
  assert.match(t.source,/Authored/);
 }
 for(const p of [[51,-94],[15,-128]])assert.ok(plan.trees.every(t=>Math.hypot(t.x-p[0],t.z-p[1])>=3.2),'Murray and Van Dyck approaches remain clear');
 for(const [start,end]of [[[51,-94],[87,-110]],[[15,-128],[-19,-116]]]){
  const dx=end[0]-start[0],dz=end[1]-start[1],length=Math.hypot(dx,dz);
  for(const tree of plan.trees.filter(t=>t.kind!=='mapped')){
   const x=tree.x-start[0],z=tree.z-start[1],forward=(x*dx+z*dz)/length,sideways=Math.abs((x*dz-z*dx)/length);
   assert.ok(forward<=0||forward>=28||sideways>=4.8,'Murray/Van Dyck entrance views keep the same crown corridor as menu arrivals');
  }
 }
});

test('mapped plant positions retain source IDs without claiming measured appearance',()=>{
 const point={id:987,tags:{natural:'tree'},lat:40.4997,lon:-74.4477};
 const p=planCollegeLandscape({ways:[],buildings:[],roads:[],paths:[],pointFeatures:[point],places:{view:{x:0,z:20,yaw:0}},bounds:{minX:-100,maxX:100,minZ:-100,maxZ:100}});
 assert.equal(p.trees.length,1);assert.deepEqual([p.trees[0].x,p.trees[0].z],[0,-0]);
 assert.equal(p.trees[0].sourceId,987);assert.equal(p.trees[0].source,'OSM node');
 assert.equal(p.trees[0].kind,'mapped','a source tree is retained even inside an authored arrival sightline');
 assert.ok(p.trees[0].h>0,'appearance is supplied independently of missing source height');
});
