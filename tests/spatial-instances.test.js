import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {addSpatialInstances} from '../src/spatial-instances.js';
import {createGrounding} from '../src/grounding.js';

test('spatial scenery preserves complete transforms, colors and terrain grounding',()=>{
 const geometry=new THREE.BoxGeometry(4,2,3),material=new THREE.MeshStandardMaterial(),source=new THREE.InstancedMesh(geometry,material,4),dummy=new THREE.Object3D(),color=new THREE.Color();
 const originals=[];
 for(const [i,x]of[-129,-1,127,260].entries()){
  dummy.position.set(x,2,-10);dummy.rotation.y=i*.4;dummy.scale.set(1+i*.2,1,2);dummy.updateMatrix();source.setMatrixAt(i,dummy.matrix);source.setColorAt(i,color.setRGB(.2+i*.1,.3,.4));originals.push({matrix:dummy.matrix.toArray(),color:color.toArray()});
 }
 source.castShadow=true;source.receiveShadow=true;source.layers.set(2);source.position.y=3;
 const scene=new THREE.Scene(),chunks=addSpatialInstances(scene,source);
 assert.equal(chunks.length,4);assert.equal(chunks.reduce((n,m)=>n+m.count,0),4);
 for(const [i,mesh]of chunks.entries()){
  assert.equal(mesh.geometry,geometry);assert.equal(mesh.material,material);assert.equal(mesh.castShadow,true);assert.equal(mesh.receiveShadow,true);assert.equal(mesh.layers.mask,source.layers.mask);assert.equal(mesh.position.y,3);
  const matrix=new THREE.Matrix4();mesh.getMatrixAt(0,matrix);matrix.toArray().forEach((n,k)=>assert.ok(Math.abs(n-originals[i].matrix[k])<1e-5));mesh.getColorAt(0,color);color.toArray().forEach((n,k)=>assert.ok(Math.abs(n-originals[i].color[k])<1e-6));
  const expected=geometry.boundingBox.clone().applyMatrix4(matrix);assert.ok(mesh.boundingBox.containsBox(expected));
 }
 const grounding=createGrounding(()=>7);chunks.forEach(m=>grounding.object(m));
 for(const mesh of chunks){assert.equal(mesh.instanceMatrix.array[13],9);assert.ok(mesh.boundingBox.min.y>=8);assert.equal(mesh.userData.grounded,true);}
});

test('frustum rejects distant batches without clipping a crown across its cell edge',()=>{
 const geometry=new THREE.BoxGeometry(12,12,12),source=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial(),3),matrix=new THREE.Matrix4();
 for(const [i,x]of[126,500,-500].entries())source.setMatrixAt(i,matrix.makeTranslation(x,0,-20));
 source.userData.grounded=true;
 const scene=new THREE.Scene(),chunks=addSpatialInstances(scene,source);scene.updateMatrixWorld(true);
 const camera=new THREE.PerspectiveCamera(45,1,.1,100);camera.position.set(132,0,0);camera.updateMatrixWorld(true);
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 assert.equal(chunks.filter(m=>frustum.intersectsObject(m)).length,1);assert.ok(frustum.intersectsObject(chunks[0]));
 assert.ok(chunks[0].boundingBox.max.x>128);assert.ok(chunks.every(m=>m.userData.grounded&&m.frustumCulled));
});
