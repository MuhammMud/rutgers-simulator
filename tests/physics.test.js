import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {project,inside,blocked,move,movementInput,BOUNDS} from '../src/physics.js';
const wall=[[0,0],[10,0],[10,10],[0,10]];
test('projection preserves metres and north orientation',()=>{assert.deepEqual(project({lat:40.4997,lon:-74.4477}),[0,-0]);assert.ok(Math.abs(project({lat:40.5007,lon:-74.4477})[1]+111.32)<.001)});
test('concave courtyard remains open',()=>{const u=[[0,0],[10,0],[10,10],[7,10],[7,3],[3,3],[3,10],[0,10]];assert.equal(inside(5,6,u),false);assert.equal(blocked(2,6,[u]),true);assert.equal(blocked(5,6,[u]),false)});
test('player radius, trees, and boundary collide',()=>{assert.ok(blocked(-.2,5,[wall]));assert.ok(blocked(12,5,[],[{x:12,z:5,r:.3}]));assert.ok(blocked(BOUNDS.maxX,0,[]));assert.equal(blocked(-1,5,[wall]),false)});
test('large step cannot tunnel through wall',()=>{const p={x:-5,z:5};move(p,30,0,[wall]);assert.ok(p.x<-.37);assert.ok(p.x>-.6)});
test('diagonal contact slides along the wall',()=>{const p={x:-.5,z:1};move(p,4,5,[wall]);assert.ok(p.x<-.37);assert.ok(p.z>5.8)});
test('diagonal movement normalized and camera relative',()=>{const a=movementInput(new Set(['KeyW','KeyD']),0);assert.ok(Math.abs(Math.hypot(a.x,a.z)-1)<1e-9);assert.ok(a.x>0&&a.z<0);assert.ok(movementInput(new Set(['ArrowUp']),Math.PI/2).x<-.99)});
test('downloaded sources contain all named landmarks and valid closed footprints',()=>{const data=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));for(const name of ['Scott Hall','Sojourner Truth Apartments','Voorhees Mall'])assert.ok(data.elements.some(e=>e.tags.name===name));for(const e of data.elements.filter(e=>e.tags.building)){assert.deepEqual(e.geometry[0],e.geometry.at(-1),String(e.id));assert.ok(e.geometry.every(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)))}});
test('Yard, Scott and Mall are connected by collision-free exterior space',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));
 const scott=JSON.parse(fs.readFileSync(new URL('../public/data/scott-survey.json',import.meta.url)));
 const polys=data.elements.filter(e=>e.tags.building&&e.tags.building!=='roof').map(e=>e.id===251382286?scott.selectedRuntimeFootprint.points:e.geometry.map(project));
 const goals=[[-36,18],[24,-90]],queue=[[-60,42]],seen=new Set(['-60,42']);let head=0;
 while(head<queue.length&&goals.length){const [x,z]=queue[head++];for(let i=goals.length-1;i>=0;i--)if(Math.hypot(x-goals[i][0],z-goals[i][1])<3)goals.splice(i,1);
  for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2]]){const nx=x+dx,nz=z+dz,key=nx+','+nz;if(seen.has(key)||nx< -130||nx>100||nz< -160||nz>100)continue;seen.add(key);if(!blocked(nx,nz,polys)&&!blocked(x+dx/2,z+dz/2,polys))queue.push([nx,nz]);}
 }assert.deepEqual(goals,[],'all landmark exterior regions reachable without teleporting');
});
