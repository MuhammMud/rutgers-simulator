import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createCloudSky,createPrecipitation,weatherLightProfile} from '../src/atmosphere.js';

test('cloud sky stays camera-centered with finite bounded geometry and clamped animation steps',()=>{
 const cloud=createCloudSky(),camera=new THREE.PerspectiveCamera();camera.position.set(180,1.72,-450);
 assert.ok([...cloud.mesh.geometry.attributes.position.array].every(Number.isFinite));
 assert.ok(cloud.mesh.geometry.index.count/3<=1600,'cloud geometry remains one low-cost sky shell');
 assert.equal(cloud.mesh.material.depthWrite,false);assert.equal(cloud.mesh.material.side,THREE.BackSide);
 for(const dt of [0,1/60,.5,-1])cloud.update(dt,camera,false);
 assert.ok(Math.abs(cloud.uniforms.time.value-(1/60+.1))<1e-10,'large frame gaps are clamped and negative deltas ignored');
 assert.deepEqual(cloud.mesh.position.toArray(),camera.position.toArray());
 cloud.update(0,camera,true);assert.equal(cloud.uniforms.detail.value,0);cloud.update(0,camera,false);assert.equal(cloud.uniforms.detail.value,1);
});

test('precipitation reuses a bounded deterministic particle buffer with low-quality draw limits',()=>{
 const a=createPrecipitation(),b=createPrecipitation(),camera=new THREE.PerspectiveCamera();camera.position.set(-300,1.72,120);
 const positions=a.mesh.geometry.attributes.position;assert.equal(positions.count,1800);assert.deepEqual(positions.array,b.mesh.geometry.attributes.position.array);
 for(let i=0;i<positions.count;i++){assert.ok(Math.abs(positions.getX(i))<=23&&Math.abs(positions.getZ(i))<=23);assert.ok(positions.getY(i)>=0&&positions.getY(i)<=27);}
 assert.equal(a.mesh.visible,false,'fair-weather initial state has no precipitation');
 a.update(.5,camera,true);assert.equal(a.mesh.geometry.drawRange.count,600);assert.equal(a.uniforms.time.value,.1);assert.equal(a.mesh.geometry.attributes.position,positions,'animation reuses GPU data');
 a.update(1/60,camera,false);assert.equal(a.mesh.geometry.drawRange.count,1800);assert.deepEqual(a.mesh.position.toArray(),camera.position.toArray());
 assert.equal(a.mesh.material.depthWrite,false);
});

test('storybook lighting keeps wet, cloudy and night conditions distinct',()=>{
 const observation={isDay:true,cloudCover:0,condition:'clear'},clear=weatherLightProfile(observation);
 const overcast=weatherLightProfile({...observation,cloudCover:1}),night=weatherLightProfile({...observation,isDay:false});
 const rainy=weatherLightProfile({...observation,condition:'rain'}),fog=weatherLightProfile({...observation,condition:'fog'});
 assert.ok(clear.sunIntensity>overcast.sunIntensity&&overcast.sunIntensity>night.sunIntensity,'real cover and night still dim direct light');
 assert.ok(rainy.sunIntensity<1&&fog.sunIntensity<1,'wet and fog states cannot become bright sunny light even with low reported cloud');
 assert.notEqual(rainy.sunColor,clear.sunColor,'wet light has a neutral cast');
 assert.ok(night.skyBrightness<clear.skyBrightness*.03&&night.environmentIntensity<clear.environmentIntensity);
 for(const cloudCover of [-1,0,.35,1,2]){const p=weatherLightProfile({...observation,cloudCover});assert.ok(p.cover>=0&&p.cover<=1);for(const key of ['sunIntensity','fillIntensity','skyBrightness','cloudBrightness','environmentIntensity'])assert.ok(Number.isFinite(p[key])&&p[key]>=0);}
 assert.deepEqual(observation,{isDay:true,cloudCover:0,condition:'clear'},'art direction never mutates the accepted weather observation');
});
