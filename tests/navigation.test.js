import test from 'node:test';
import assert from 'node:assert/strict';
import {lookInput,walkInput,validMode,MAX_PITCH} from '../src/navigation.js';
const keys=(...codes)=>new Set(codes);
test('laptop arrows turn and walk simultaneously without a mouse',()=>{
 const input=keys('ArrowUp','ArrowRight');let view={yaw:0,pitch:0},x=0,z=0;
 for(let i=0;i<60;i++){view=lookInput(view,input,1/60,'keyboard');const move=walkInput(input,view.yaw,'keyboard');x+=move.x/60;z+=move.z/60;}
 assert.ok(view.yaw<-1.4);assert.ok(x>.5&&z<-.5,'walking follows a curved forward route while turning');
 assert.equal(Math.hypot(...Object.values(walkInput(keys('ArrowRight'),0,'keyboard'))),0,'turning alone never sidesteps');
});
test('mouse and drag modes retain arrow strafing and normalized diagonals',()=>{
 for(const mode of ['mouse','drag']){
  assert.deepEqual(lookInput({yaw:.5,pitch:0},keys('ArrowRight'),1,mode),{yaw:.5,pitch:0});
  const p=walkInput(keys('ArrowRight','ArrowUp'),0,mode);assert.ok(Math.abs(Math.hypot(p.x,p.z)-1)<1e-12);assert.ok(p.x>0&&p.z<0);
 }
 for(const key of ['KeyQ','KeyE','KeyF','KeyV'])assert.equal(Math.hypot(...Object.values(walkInput(keys(key),0))),0,'camera/bike bindings do not also move the player');
});
test('keyboard pitch clamps, levels the horizon and respects elapsed time',()=>{
 assert.equal(lookInput({yaw:0,pitch:0},keys('KeyR'),10).pitch,MAX_PITCH);
 assert.equal(lookInput({yaw:0,pitch:0},keys('PageDown'),10).pitch,-MAX_PITCH);
 assert.equal(lookInput({yaw:0,pitch:.6},keys('Digit0'),1).pitch,0);
 assert.equal(lookInput({yaw:0,pitch:0},keys('ArrowLeft'),.5).yaw,.75);
 assert.equal(validMode('unsupported'),'keyboard');
});
