import test from 'node:test';
import assert from 'node:assert/strict';
import {followGroundHeight,safeLanding,move} from '../src/physics.js';
import {findMapTarget} from '../src/teleport-map.js';
const bounds={minX:-650,maxX:245,minZ:-720,maxZ:255};

test('ground following smooths treads without frame-rate-dependent settling',()=>{
 let fine=-2,coarse=-2;
 for(let i=0;i<100;i++)fine=followGroundHeight(fine,-1.82,.01);
 for(let i=0;i<20;i++)coarse=followGroundHeight(coarse,-1.82,.05);
 assert(Math.abs(fine-coarse)<1e-12);
 assert(fine>-2&&fine<-1.82);
});
test('relocation and reduced-motion resets accept negative terrain elevations immediately',()=>{
 assert.equal(followGroundHeight(28,-12,0,{reset:true}),-12);
 assert.equal(followGroundHeight(2,-3,.016,{reducedMotion:true}),-3);
 assert.equal(followGroundHeight(null,-5,.016),-5);
 assert.equal(followGroundHeight(-2,NaN,.016),-2);
});
test('terrain landing callback can reject steep ground without rejecting nearby safe spots',()=>{
 const isSafeGround=(x,z)=>Math.hypot(x,z)>3;
 const isSafe=(x,z)=>safeLanding(x,z,[],[],isSafeGround);
 assert(!isSafe(0,0));assert(isSafe(4,0));
 const adjusted=findMapTarget({x:0,z:0},bounds,isSafe);
 assert(adjusted.adjusted&&adjusted.distance<=12);assert(isSafe(adjusted.x,adjusted.z));
 assert(!safeLanding(NaN,0,[],[]));assert(!safeLanding(1000,0,[],[]));
});
test('terrain traversal rejects a high ledge at bike speed but permits continuous ramps',()=>{
 const wall={x:-1,z:0};
 move(wall,3,0,[],[],(x0,z0,x1)=>!(x0<0&&x1>=0));
 assert(wall.x<0);
 const ramp={x:-1,z:0};move(ramp,3,1,[],[],()=>true);
 assert(Math.abs(ramp.x-2)<1e-9);assert(Math.abs(ramp.z-1)<1e-9);
});
