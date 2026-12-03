import test from 'node:test';
import assert from 'node:assert/strict';
import {updateTravelVelocity,validTravelMode,TRAVEL_SPEEDS} from '../src/travel-mode.js';
import {move,blocked} from '../src/physics.js';

test('walk remains the default and retains its original response',()=>{
 assert.equal(validTravelMode('unknown'),'walk');
 const velocity={x:0,z:0};updateTravelVelocity(velocity,{x:1,z:0},.05);
 assert(Math.abs(velocity.x-3.5*(1-Math.exp(-.6)))<1e-10);
 assert.equal(velocity.z,0);
});
test('bike accelerates gradually and diagonal input never exceeds speed cap',()=>{
 const velocity={x:0,z:0};updateTravelVelocity(velocity,{x:1,z:1},.05,{mode:'bike'});
 assert(Math.hypot(velocity.x,velocity.z)<1);
 for(let i=0;i<100;i++)updateTravelVelocity(velocity,{x:1,z:1},.05,{mode:'bike',fast:true});
 assert(Math.abs(Math.hypot(velocity.x,velocity.z)-TRAVEL_SPEEDS.bike.fast)<1e-9);
});
test('space brake overrides pedaling and release also comes to a complete stop',()=>{
 for(const brake of [false,true]){
  const velocity={x:12,z:0};
  for(let i=0;i<24;i++)updateTravelVelocity(velocity,brake?{x:1,z:0}:{x:0,z:0},.05,{mode:'bike',brake});
  assert.deepEqual(velocity,{x:0,z:0});
 }
});
test('bike-sized steps still stop at thin obstacles through existing substep collision',()=>{
 const obstacle=[[0,-5],[.12,-5],[.12,5],[0,5]],position={x:-1,z:0};
 move(position,TRAVEL_SPEEDS.bike.fast*.05*4,0,[obstacle],[]);
 assert(position.x<0);assert(!blocked(position.x,position.z,[obstacle],[]));
});
