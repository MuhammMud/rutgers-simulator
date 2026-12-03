import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Original drawing of the in-world sign seen in Rutgers' 2023 Old Queens photo.
// Identifying campus scenery, not an official identity asset or project logo.
export function paintRutgersBanner(canvas){
 canvas.width=512;canvas.height=768;const c=canvas.getContext('2d');
 const red=c.createLinearGradient(0,0,512,0);red.addColorStop(0,'#aa1633');red.addColorStop(.14,'#c51c3e');red.addColorStop(.66,'#cc2141');red.addColorStop(1,'#b11635');c.fillStyle=red;c.fillRect(0,0,512,768);
 c.strokeStyle='#8e1931';c.lineWidth=3;c.strokeRect(9,9,494,750);c.fillStyle='#ec64752a';c.fillRect(12,13,488,4);c.fillStyle='#590f2530';c.fillRect(12,740,488,8);
 // Slab-serif block R with its rounded bowl and diagonal leg; drawn here rather
 // than importing a restricted official logo file or using a plain font R.
 c.save();c.translate(55,145);c.scale(402,402);c.beginPath();
 c.moveTo(.02,0);c.lineTo(.55,0);c.bezierCurveTo(.86,0,.95,.15,.95,.34);c.bezierCurveTo(.95,.49,.86,.59,.72,.62);c.lineTo(.91,.87);c.lineTo(1,.87);c.lineTo(1,1);c.lineTo(.60,1);c.lineTo(.60,.87);c.lineTo(.66,.87);c.lineTo(.49,.64);c.lineTo(.36,.64);c.lineTo(.36,.87);c.lineTo(.46,.87);c.lineTo(.46,1);c.lineTo(.02,1);c.lineTo(.02,.87);c.lineTo(.12,.87);c.lineTo(.12,.14);c.lineTo(.02,.14);c.closePath();
 c.moveTo(.36,.19);c.lineTo(.36,.44);c.lineTo(.53,.44);c.bezierCurveTo(.66,.44,.69,.39,.69,.32);c.bezierCurveTo(.69,.23,.63,.19,.53,.19);c.closePath();
 c.fillStyle='#fff9e9';c.strokeStyle='#262522';c.lineWidth=.016;c.lineJoin='round';c.fill('evenodd');c.stroke();c.restore();
 c.fillStyle='#fff9e9';c.font='bold 67px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('RUTGERS',256,607,440);
 return canvas;
}
export function bannerFaceGeometry({x,z,y=3.83,rotation=0,offset=.43,width=.74,height=1.25},back=false){
 const g=new THREE.PlaneGeometry(width,height,3,6),p=g.attributes.position;
 // Restrained bow in taut fabric; no waving animation or flutter cost.
 for(let i=0;i<p.count;i++)p.setZ(i,Math.sin((p.getX(i)/width+.5)*Math.PI)*.018);
 if(back)g.rotateY(Math.PI);
 g.translate(offset,y,back?-.025:.025);g.rotateY(rotation);g.translate(x,0,z);return g;
}
export function createCampusBanners(scene,heightAt=()=>0){
 const geometries=[],records=[];
 const banner=spec=>{
  const sampledHeight=heightAt(spec.x,spec.z),groundHeight=Number.isFinite(sampledHeight)?sampledHeight:0;
  const groundedSpec={...spec,y:(spec.y??3.83)+groundHeight};
  for(const back of [false,true]){const g=bannerFaceGeometry(groundedSpec,back);g.userData.grounded=true;geometries.push(g);}
  records.push({...spec,groundHeight});
 };
 const finish=()=>{
  if(!geometries.length)return [];
  const canvas=paintRutgersBanner(document.createElement('canvas')),texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  const material=new THREE.MeshStandardMaterial({map:texture,roughness:.91,metalness:0});
  const merged=mergeGeometries(geometries);merged.userData.grounded=true;
  const mesh=new THREE.Mesh(merged,material);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.campusBanner=true;mesh.userData.grounded=true;scene.add(mesh);geometries.forEach(g=>g.dispose());return records;
 };
 return {banner,finish};
}
