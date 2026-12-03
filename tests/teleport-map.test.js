import test from 'node:test';
import assert from 'node:assert/strict';
import {mapToWorld,findMapTarget} from '../src/teleport-map.js';
const bounds={minX:-650,maxX:245,minZ:-720,maxZ:255};
test('map conversion preserves north and full bounds without stretching',()=>{
 assert.deepEqual(mapToWorld(500,500,bounds,1000,1000),{x:-202.5,z:-232.5});
 assert.equal(mapToWorld(0,500,bounds,1000,1000),null);
 const north=mapToWorld(500,24,bounds,1000,1000);assert.equal(north.z,bounds.minZ);
});
test('safe selections remain exact and blocked spots get a nearby exterior point',()=>{
 const point={x:0,z:0};assert.deepEqual(findMapTarget(point,bounds,()=>true),{x:0,z:0,adjusted:false,distance:0});
 const safe=(x,z)=>Math.hypot(x,z)>4;
 const result=findMapTarget(point,bounds,safe);assert(result.adjusted);assert(safe(result.x,result.z));assert(result.distance<=12);assert(result.distance>4);
});
test('invalid or entirely blocked choices stay disabled instead of jumping farther',()=>{
 assert.equal(findMapTarget({x:0,z:0},bounds,()=>false),null);
 assert.equal(findMapTarget({x:NaN,z:0},bounds,()=>true),null);
 assert.equal(findMapTarget({x:bounds.maxX+1,z:0},bounds,()=>true),null);
 assert.equal(findMapTarget({x:0,z:0},bounds,(x,z)=>Math.hypot(x,z)>12),null);
});
