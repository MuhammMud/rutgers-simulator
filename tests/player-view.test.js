import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {clipCameraBoom,createPlayerView} from '../src/player-view.js';

test('camera boom stops at a narrow obstacle and preserves negative ground',()=>{
 const p=clipCameraBoom({x:0,y:-2,z:0},{x:0,y:-1,z:5},{heightAt:()=>-4,isBlocked:(x,z)=>z>2&&z<2.2});
 assert.ok(p.z<2&&p.z>1.7);assert.ok(p.y<0);
 const open=clipCameraBoom({x:0,y:-2,z:0},{x:0,y:-1,z:5},{heightAt:()=>-4});assert.equal(open.z,5);
});

test('camera boom retracts before rising terrain enters the view',()=>{
 const p=clipCameraBoom({x:0,y:1.32,z:0},{x:0,y:2,z:5},{heightAt:(x,z)=>z>2?3:0});assert.ok(p.z<=2);
});

test('first/third-person transitions and teleports keep independent player state',()=>{
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),view=createPlayerView(scene,{heightAt:()=>-3});
 const position={x:1,z:2},velocity={x:0,z:-3};
 view.update(.016,{camera,position,groundHeight:-3,yaw:.7,pitch:.2,velocity,thirdPerson:false});
 assert.deepEqual(position,{x:1,z:2});assert.equal(camera.position.x,1);assert.equal(camera.position.y,-1.28);assert.ok(!view.root.visible);
 view.update(.016,{camera,position,groundHeight:-3,yaw:.7,pitch:.2,velocity,thirdPerson:true});
 assert.ok(view.root.visible);assert.ok(camera.position.distanceTo(new THREE.Vector3(1,-1.68,2))>3);
 position.x=100;view.reset();view.update(.016,{camera,position,groundHeight:-3,yaw:.7,pitch:.2,velocity,thirdPerson:true,travelMode:'bike'});
 assert.ok(camera.position.x>98);assert.equal(view.diagnostics().travelMode,'bike');
 let count=0;scene.traverse(o=>{if(o.isMesh){count++;for(const n of o.geometry.attributes.position.array)assert.ok(Number.isFinite(n));assert.ok(o.position.toArray().every(Number.isFinite));}});assert.ok(count<120);
 view.dispose();assert.equal(scene.children.length,0);
});

test('third-person camera remains in front of a wall after smoothing and shoulder swap',()=>{
 const wall=[[-10,1.4],[10,1.4],[10,1.6],[-10,1.6]],scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
 const view=createPlayerView(scene,{polys:[wall],heightAt:()=>0}),position={x:0,z:0};
 for(const shoulder of[1,-1])for(let i=0;i<30;i++)view.update(.016,{camera,position,groundHeight:0,yaw:0,pitch:0,thirdPerson:true,shoulder});
 assert.ok(camera.position.z<1.2);assert.ok(camera.position.z>.5);view.dispose();
});
