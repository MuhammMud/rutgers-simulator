import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGrounding,drapeGeometry,createTerrainTiles} from '../src/grounding.js';

test('rigid building frame preserves vertical detail and accepts negative ground',()=>{
 const grounding=createGrounding((x,z)=>x*.5+z*.2);
 const a=new THREE.BoxGeometry(10,6,8),b=new THREE.BoxGeometry(1,1,1);a.translate(30,3,20);b.translate(34,5,23);
 grounding.scoped(-7,()=>{grounding.geometry(a);grounding.geometry(b);});
 a.computeBoundingBox();b.computeBoundingBox();assert.equal(a.boundingBox.min.y,-7);assert.equal(b.boundingBox.max.y,-1.5);
 grounding.geometry(a);a.computeBoundingBox();assert.equal(a.boundingBox.min.y,-7,'never apply a second offset');
});
test('subdivided paving follows the same surface, retaining custom attributes',()=>{
 const g=new THREE.PlaneGeometry(18,12);g.rotateX(-Math.PI/2);g.translate(3,.1,4);
 g.setAttribute('gardenOpacity',new THREE.Float32BufferAttribute(Array(g.attributes.position.count).fill(.75),1));
 const sample=(x,z)=>Math.sin(x*.2)+z*.05-3,out=drapeGeometry(g,sample),p=out.attributes.position;
 assert.ok(p.count>6);for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getY(i)-(.1+sample(p.getX(i),p.getZ(i))))<1e-6);
 assert.equal(out.attributes.gardenOpacity.count,p.count);assert.ok([...out.attributes.gardenOpacity.array].every(v=>v===.75));
});
test('instanced plants follow negative elevations without changing their scale',()=>{
 const grounding=createGrounding(()=>-6),mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),1),m=new THREE.Matrix4().makeScale(2,3,4);m.setPosition(7,.025,9);mesh.setMatrixAt(0,m);grounding.object(mesh);mesh.getMatrixAt(0,m);
 assert.ok(Math.abs(m.elements[13]+5.975)<1e-6);assert.equal(m.elements[0],2);assert.equal(m.elements[5],3);grounding.object(mesh);mesh.getMatrixAt(0,m);assert.ok(Math.abs(m.elements[13]+5.975)<1e-6);
});
test('terrain tile seams sample identical heights and preserve horizontal bounds',()=>{
 const gs=[];createTerrainTiles({minX:-4,maxX:5,minZ:-3,maxZ:6},(x,z)=>x*.1-z*.2,g=>gs.push(g),{spacing:2,tileSize:4});
 assert.equal(gs.length,9);for(const g of gs){const p=g.attributes.position;for(let i=0;i<p.count;i++){assert.ok(p.getX(i)>=-4&&p.getX(i)<=5);assert.ok(p.getZ(i)>=-3&&p.getZ(i)<=6);assert.ok(Math.abs(p.getY(i)-(p.getX(i)*.1-p.getZ(i)*.2-.03))<1e-6);}}
});
