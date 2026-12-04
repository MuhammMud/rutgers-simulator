import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {getDeviceProfile,DESKTOP_PROFILE,PHONE_PROFILE,fogDistances} from '../src/device-profile.js';
import {addFoliage} from '../src/foliage.js';
import {atmosphere,createCloudSky,createPrecipitation} from '../src/atmosphere.js';

test('touch phones and tablets get a conservative profile; narrow mouse windows keep desktop controls',()=>{
 assert.equal(getDeviceProfile({coarsePointer:true,width:390,height:844}),PHONE_PROFILE);
 assert.equal(getDeviceProfile({coarsePointer:true,width:844,height:390}),PHONE_PROFILE);
 assert.equal(getDeviceProfile({coarsePointer:true,width:1024,height:1366}),PHONE_PROFILE);
 assert.equal(getDeviceProfile({coarsePointer:true,finePointer:true,width:390,height:844}),PHONE_PROFILE);
 assert.equal(getDeviceProfile({finePointer:true,width:390,height:844}),DESKTOP_PROFILE);
 assert.equal(getDeviceProfile({coarsePointer:true,finePointer:true,width:1440,height:900}),DESKTOP_PROFILE);
 assert.equal(getDeviceProfile({forceMobile:true,width:1440,height:900}),PHONE_PROFILE);
});

test('phone weather cannot uncover the inactive scenery beyond the streaming buffer',()=>{
 for(const weather of [{},{fog:true},{wet:true},{fog:true,wet:true}]){
  const f=fogDistances(PHONE_PROFILE,weather);
  assert.ok(f.near<f.far);
  assert.ok(f.far<PHONE_PROFILE.streaming.radius);
 }
 assert.deepEqual(fogDistances(DESKTOP_PROFILE),{near:400,far:1700});
 assert.deepEqual(fogDistances(DESKTOP_PROFILE,{wet:true}),{near:120,far:850});
});

test('phone foliage lowers geometry work without removing tree trunks or crown placements',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
 try{
  const trees=[{x:0,z:0,h:9,r:3,color:2,pilot:true},{x:6,z:-5,h:12,r:4,color:2,pilot:true}];
  const make=detail=>{const scene=new THREE.Scene(),bark=[];addFoliage(scene,trees,{},g=>bark.push(g),()=>3,{detail});return {scene,bark};};
  const desktop=make(1),phone=make(PHONE_PROFILE.foliageDetail);
  assert.equal(phone.bark.length,desktop.bark.length);
  for(let i=0;i<phone.bark.length;i++)assert.deepEqual(phone.bark[i].attributes.position.array,desktop.bark[i].attributes.position.array);
  const crowns=x=>x.scene.children.filter(m=>m.name.includes('sculpted crown'));
  assert.equal(crowns(phone).length,crowns(desktop).length);
  for(let i=0;i<crowns(phone).length;i++)assert.deepEqual(crowns(phone)[i].instanceMatrix.array,crowns(desktop)[i].instanceMatrix.array);
  const triangles=x=>x.scene.children.reduce((n,m)=>n+m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0);
  assert.ok(triangles(phone)<triangles(desktop)*.6,'smaller phone canopies reduce vertex submission while retaining each tree');
 }finally{globalThis.document=previous;}
});

test('phone weather uses a bounded particle allocation and simpler cloud shader',()=>{
 const compact=createCloudSky({compact:true}),rain=createPrecipitation({count:400});
 assert.match(compact.mesh.material.fragmentShader,/i<2/);
 assert.equal(rain.mesh.geometry.attributes.position.count,400);
 rain.update(1/30,new THREE.PerspectiveCamera(),true);
 assert.equal(rain.mesh.geometry.drawRange.count,400);
});


test('live weather updates retain the phone fog budget and do not request a reflection renderer',()=>{
 const scene=new THREE.Scene();
 const sky=atmosphere(scene,null,{profile:PHONE_PROFILE});
 for(const condition of ['clear','cloudy','rain','fog','snow','storm']){
  sky.setWeather({condition,isDay:true,cloudCover:.5});
  assert.ok(scene.fog.near<scene.fog.far);
  assert.ok(scene.fog.far<PHONE_PROFILE.streaming.radius);
 }
 assert.equal(scene.environment,null);
 assert.equal(sky.sun.castShadow,false);
});
