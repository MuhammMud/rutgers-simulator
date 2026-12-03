import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {project,inside} from '../src/physics.js';
import {planGateway,buildGateway} from '../src/gateway-landmark.js';
const way=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url))).elements.find(b=>b.id===251381727),building={...way,points:way.geometry.map(project)};
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0))/2;
test('Gateway retains source footprint and separates low storefront, podium and inset tower',()=>{
 const b=structuredClone(building),before=JSON.stringify(b.points),p=planGateway(b);assert.equal(JSON.stringify(b.points),before);assert.deepEqual(p.points,b.points.slice(0,-1));assert.equal(p.groundFootprints.length,1);assert(p.tower.every(q=>inside(...q,p.points)));assert(area(p.tower)<area(p.points)*.65);assert(p.heights.tower>=76&&p.heights.tower<=78);assert(p.heights.bookstore<p.heights.office&&p.heights.office<p.heights.tower);assert(!planGateway({id:0}));
});
test('Main and promenade entrances share datum and exterior approach anchor',()=>{const p=planGateway(building);assert.equal(p.entries.front.threshold,.08);assert.equal(p.entries.cafe.threshold,.08);assert(!inside(...p.entryAnchor,p.points));assert(p.entryAnchor[1]<255);assert(p.entries.cafe.point[1]<255);assert(Math.abs(p.entryAnchor[0]-73.1604)<.001);});
test('Gateway geometry and signage are finite and preserve source collision',()=>{
 const b=structuredClone(building),meshes=[],labels=[],add=g=>{assert([...g.attributes.position.array].every(Number.isFinite));assert([...g.attributes.normal.array].every(Number.isFinite));g.computeBoundingBox();meshes.push(g);};
 const p=buildGateway(b,{add,sign:(...args)=>labels.push(args),polygon(points,y,h){const s=new THREE.Shape(points.map(q=>new THREE.Vector2(q[0],-q[1]))),g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,y,0);add(g);}});assert.deepEqual(b.groundFootprints,[p.points]);assert(labels.some(s=>s[0]==='BARNES & NOBLE'));assert(labels.some(s=>s[0]==='RUTGERS'));assert(Math.max(...meshes.map(g=>g.boundingBox.max.y))<81);
});
