import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {project,inside,segmentDistance} from '../src/physics.js';
import {planLot30,addLot30,LOT30_ID} from '../src/lot30.js';
const ways=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url))).elements.map(w=>({...w,points:w.geometry.map(project)}));
const buildings=ways.filter(w=>w.tags.building),roads=ways.filter(w=>w.tags.highway&&!['footway','path','steps','pedestrian','cycleway','service','platform','corridor'].includes(w.tags.highway)),paths=ways.filter(w=>['footway','path','steps','pedestrian','cycleway'].includes(w.tags.highway));
const inputs={ways,buildings,roads,paths,obstacles:[{x:-508.9,z:-313.47,r:7}]};
const lot=ways.find(w=>w.id===LOT30_ID),drives=ways.filter(w=>w.tags.highway==='service').flatMap(w=>w.points.slice(1).map((b,i)=>[w.points[i],b]));
const at=(p,u,v)=>[p.x+Math.cos(p.rotation)*u+Math.sin(p.rotation)*v,p.z-Math.sin(p.rotation)*u+Math.cos(p.rotation)*v];
test('Lot30 roof sections stay inside source lot and off mapped access aisles',()=>{
 const plan=planLot30(inputs);assert.ok(plan.canopies.length>=3,'several documented canopies should fit without displacing access');
 for(const c of plan.canopies)for(let u=-c.length/2;u<=c.length/2+.01;u+=c.length/30)for(let v=-c.width/2;v<=c.width/2+.01;v+=c.width/8){const q=at(c,u,v);assert.ok(inside(...q,lot.points));assert.ok(drives.every(([a,b])=>segmentDistance(...q,a,b)>=3.15));assert.ok(buildings.every(b=>!inside(...q,b.points)));}
 for(const p of plan.posts)assert.ok(Math.hypot(p.x+508.9,p.z+313.47)>7+p.r);
});
test('Only real support feet collide; geometry remains finite and open underneath',()=>{
 const plan=planLot30(inputs),circles=[];let pieces=0;const stats=addLot30(plan,{circles,box(...v){assert.ok(v.slice(0,6).every(Number.isFinite));pieces++;},add(g){assert.ok([...g.attributes.position.array].every(Number.isFinite));pieces++;g.dispose();}});
 assert.equal(circles.length,plan.posts.length);assert.ok(circles.every(p=>p.r<=.5));assert.ok(stats.panelModules>100);assert.ok(pieces>stats.panelModules);assert.equal(stats.canopyRows,plan.canopies.length);
});
