import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {project,blocked} from '../src/physics.js';
import {planKirkpatrick,buildKirkpatrick} from '../src/kirkpatrick.js';
const way=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url))).elements.find(b=>b.id===251381943),building={...way,points:way.geometry.map(project)};
const area=p=>Math.abs(p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-b[0]*a[1];},0))/2;
function fixture(){const meshes=[],mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),add=g=>{assert([...g.attributes.position.array].every(Number.isFinite));assert([...g.attributes.normal.array].every(Number.isFinite));meshes.push(new THREE.Mesh(g,mat));};return{meshes,api:{add,sign(){},box(x,y,z,w,h,d,c,rot=0){const g=new THREE.BoxGeometry(w,h,d);g.rotateY(rot);g.translate(x,y,z);add(g);},polygon(p,y,h){const s=new THREE.Shape(p.map(q=>new THREE.Vector2(q[0],-q[1]))),g=h?new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}):new THREE.ShapeGeometry(s);g.rotateX(-Math.PI/2);g.translate(0,y,0);add(g);}}};}
test('Chapel keeps source outline and opens all three real porch arcades',()=>{
 const b=structuredClone(building),before=JSON.stringify(b.points),f=fixture(),plan=buildKirkpatrick(b,f.api);assert.equal(JSON.stringify(b.points),before);assert.equal(b.groundFootprints.length,5);
 for(const opening of plan.openings){for(let d=.8;d>-2.1;d-=.2){const q=plan.front.point(opening.u,d);assert(!blocked(...q,b.groundFootprints,[],.3),'arcade route remains free');}
  const a=plan.front.point(opening.u,1),target=plan.front.point(opening.u,-2.2),dir=new THREE.Vector3(target[0]-a[0],0,target[1]-a[1]).normalize(),ray=new THREE.Raycaster(new THREE.Vector3(a[0],plan.floor+1.6,a[1]),dir,0,3.15);assert.equal(ray.intersectObjects(f.meshes).length,0,'rendered arcade has real opening at eye height');
 }
 for(const p of plan.piers)assert(blocked(...p.point,b.groundFootprints,[],.05));
});
test('Nave and transverse gable tile source roof without overlap or missing faces',()=>{
 const p=planKirkpatrick(building),roofArea=p.roof.reduce((s,f)=>s+area(f.points.map(q=>[q[0],q[2]])),0);assert(Math.abs(roofArea-area(p.main))<1e-5);
 assert(p.roof.some(f=>f.name==='cross-gable'));assert(p.roof.some(f=>f.name==='nave'));assert(p.roof.some(f=>f.name==='aisle'));
 const front=p.front.local(p.main[0]);assert(p.crossFront<front[1]-15,'former library occupies north end, not porch');assert.equal(p.heights.naveRidge,p.heights.crossRidge);
});
test('Principal entrances share single interior datum and doors stay recessed',()=>{
 const p=planKirkpatrick(building);assert(Object.values(p.entries).every(e=>e.threshold===p.floor));assert(p.porchDepth>2.8&&p.porchDepth<3.4);assert(p.shellBase<-2);
 assert(p.front.local(p.entries.front.point)[1]<-2.9,'front doors behind porch');assert(p.front.local(p.entries.east.point)[1]<p.crossFront);assert(p.front.local(p.entries.northwest.point)[1]<p.crossFront);
 assert(!planKirkpatrick({id:123,points:[]}));
});

test('Clerestory ends are closed to the intersecting cross-roof and porch slab stays below paving',()=>{
 const f=fixture(),slabs=[],basePolygon=f.api.polygon;f.api.polygon=(points,y,h,key)=>{slabs.push({points,y,h,key});basePolygon(points,y,h,key);};const p=buildKirkpatrick(structuredClone(building),f.api);
 const slab=slabs.find(s=>s.key==='@campusLimestone'&&s.h===.16);assert(Math.abs(slab.y+slab.h-(p.floor-.025))<1e-8);
 for(const u of [0,p.front.length]){const d=p.crossFront-.25,q=p.front.point(u+(u===0?-1:1),d),end=p.front.point(u+(u===0?1:-1),d),ray=new THREE.Raycaster(new THREE.Vector3(q[0],11.08,q[1]),new THREE.Vector3(end[0]-q[0],0,end[1]-q[1]).normalize(),0,1.2);assert(ray.intersectObjects(f.meshes).length>0,'no triangular sky gap at either nave eave');}
});
