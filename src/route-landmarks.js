import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';

// Winants exterior study: exact OSM way 251382394 footprint; elevations and
// ornament are estimates from Rutgers IP&O's 2024 current-photo gallery.
// https://ipo.rutgers.edu/node/1370
// https://ipo.rutgers.edu/preservation/queens-campus/winants-hall
// The former clock tower is intentionally absent from this current study.
export function createRouteLandmarks(api){
 const {box,polygon,add,circles=[]}=api,{edge}=createLandmarks(api);
 const brick='@campusBrickWarm',stone='@campusBrownstone',trim='@campusLimestone',glass='@campusGlass',roofMaterial='@campusSlate',wood='#9b8060';
 function face(e,u,y,points,material,offset=.14){const g=new THREE.ShapeGeometry(new THREE.Shape(points.map(p=>new THREE.Vector2(...p))));const q=e.point(u,offset);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,material);}
 function arch(e,u,base,width,height,{offset=.15,frame=wood}={}){
  const radius=width/2,center=base+height-radius,q=e.point(u,offset),shape=new THREE.Shape();
  shape.moveTo(-radius,base);shape.lineTo(radius,base);shape.lineTo(radius,center);shape.absarc(0,center,radius,0,Math.PI,false);shape.lineTo(-radius,base);
  const g=new THREE.ShapeGeometry(shape,18);g.rotateY(e.normal);g.translate(q[0],0,q[1]);add(g,glass);
  const rim=new THREE.TorusGeometry(radius+.065,.08,6,22,Math.PI);rim.rotateY(e.normal);rim.translate(q[0],center,q[1]);add(rim,frame);
  for(const side of [-1,1])e.block(u+side*(radius+.045),(base+center)/2,.09,center-base,.18,frame,offset+.045);
  for(const y of [base,base+(center-base)*.5,center])e.block(u,y,width,.07,.18,frame,offset+.06);
  e.block(u,base+(center-base)/2,.055,center-base,.17,frame,offset+.07);
  // A quiet fanlight pattern rather than a black unarticulated arch opening.
  for(const angle of [Math.PI*.25,Math.PI*.5,Math.PI*.75]){
   const a=new THREE.Vector3(0,center-.12,0),b=new THREE.Vector3(Math.cos(angle)*radius,center+Math.sin(angle)*radius,0),d=b.clone().sub(a),bar=new THREE.CylinderGeometry(.018,.018,d.length(),4);
   bar.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));bar.translate(...a.add(b).multiplyScalar(.5).toArray());bar.rotateY(e.normal);bar.translate(q[0],0,q[1]);add(bar,frame);
  }
  e.block(u,base-.12,width+.28,.18,.33,stone,offset+.08);
 }
 function window(e,u,y,w,h){
  e.block(u,y,w+.16,h+.16,.12,'#3c443e',.10);e.block(u,y,w,h,.08,glass,.18);
  for(const side of [-1,1]){e.block(u+side*w/2,y,.075,h,.16,wood,.23);e.block(u,y+side*h/2,w+.13,.09,.17,wood,.23);}
  e.block(u,y,w,.065,.15,wood,.24);e.block(u,y,.05,h,.16,wood,.24);e.block(u,y-h/2-.11,w+.24,.16,.35,stone,.22);
 }
 function roof(vertices,indices){
  const points=[];for(let i=0;i<indices.length;i+=3){let [a,b,c]=indices.slice(i,i+3).map(j=>vertices[j]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];points.push(...a,...b,...c);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(points.flatMap((v,i)=>i%3===1?[]:[v]),2));g.computeVertexNormals();add(g,roofMaterial);
 }
 function winants(b){
  const p=b.points.slice(0,-1),h=13.6;polygon(p,.10,h,brick);polygon(p,.12,3.4,stone);polygon(p,h+.11,0,roofMaterial);
  for(let i=0;i<p.length;i++){
   const e=edge(p,i);if(e.length<.25)continue;
   for(const [y,height,depth]of [[.38,.3,.22],[3.45,.26,.30],[10.3,.23,.27],[13.3,.32,.48],[13.65,.18,.63]])e.block(e.length/2,y,e.length+.05,height,depth,trim,.16);
   if(e.length<3)continue;
   // Low relief foundation courses, sharing one material instead of alternating
   // flat block colors. Their depth is authored, not a measured stone survey.
   for(let r=0;r<8;r++)for(let u=(r%2)*.4;u<e.length;u+=.85){const width=Math.min(.82,e.length-u);if(width>.1)e.block(u+width/2,.36+r*.39,width,.36,.05+Math.abs(Math.sin(u*9+r*4))*.035,stone,.10);}
   const n=Math.max(1,Math.round(e.length/3.2));
   for(let k=0;k<n;k++){
    const u=(k+.5)*e.length/n;if(i===3)continue;
    window(e,u,1.9,1.25,2.3);arch(e,u,4.1,1.4,2.65);window(e,u,8.75,1.5,2.55);window(e,u,11.8,1.35,2.1);
   }
   for(let u=.35;u<e.length;u+=.72)e.block(u,13.05,.16,.3,.54,wood,.22);
  }
  // Main hipped roof follows the rectangular source block. The curved rear
  // bay keeps its mapped outline and a separate low roof cap.
  const a=p[0],b1=p[1],c=p[6],d=p[18],tx=c[0]-b1[0],tz=c[1]-b1[1],len=Math.hypot(tx,tz),ux=tx/len,uz=tz/len;
  const r1=[(a[0]+b1[0])/2+ux*4,15.9,(a[1]+b1[1])/2+uz*4],r2=[(c[0]+d[0])/2-ux*4,15.9,(c[1]+d[1])/2-uz*4];
  roof([[a[0],h+.12,a[1]],[b1[0],h+.12,b1[1]],[c[0],h+.12,c[1]],[d[0],h+.12,d[1]],r1,r2],[0,1,4,1,2,5,1,5,4,2,3,5,3,0,4,3,4,5]);
  const front=edge(p,3),mid=front.length/2,width=Math.min(12.5,front.length+.4);
  // Central bay: paired rectangular windows flank the stacked central opening.
  for(const side of [-1,1]){
   window(front,mid+side*4.15,5.5,1.5,2.6);
   for(const u of [mid+side*2.8,mid+side*5.3])front.block(u,8.25,.32,9.6,.34,trim,.22);
   arch(front,mid+side*4.15,8.3,1.55,3.0,{frame:trim});
  }
  for(const y of [5.7,9.2,12.25])window(front,mid,y,2.7,y>12?1.8:2.8);
  arch(front,mid,12.9,1.8,2.0,{frame:trim});
  face(front,mid,13.65,[[-width/2,0],[0,4.4],[width/2,0]],brick,.2);
  // Gable windows and restrained carved-stone suggestion remain readable at
  // walking distance; no fictional crest text or historical clock is added.
  for(const offset of [-2.8,-1.7,1.7,2.8])window(front,mid+offset,14.4,.68,1.15);
  arch(front,mid,14.0,1.25,1.7,{frame:trim,offset:.32});
  front.block(mid,16.3,1.35,1.3,.19,trim,.34);
  for(const side of [-1,1]){
   const q0=front.point(mid+side*width/2,.27),q1=front.point(mid,.27),va=new THREE.Vector3(q0[0],13.7,q0[1]),vb=new THREE.Vector3(q1[0],18.1,q1[1]),v=vb.clone().sub(va);
   const g=new THREE.BoxGeometry(.19,.24,v.length());g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),v.normalize()));g.translate(...va.add(vb).multiplyScalar(.5).toArray());add(g,wood);
  }
  // Six slender columns and a shallow entrance entablature. These projections
  // receive collision proxies while the existing OSM building collider remains.
  const porticoWidth=width+.25;front.block(mid,3.7,porticoWidth,.38,2.6,trim,1.35);front.block(mid,3.98,porticoWidth+.3,.16,2.8,trim,1.35);
  for(let k=0;k<6;k++){
   const u=mid-porticoWidth*.46+k*porticoWidth*.92/5,q=front.point(u,2.25),g=new THREE.CylinderGeometry(.16,.20,3.25,12);g.translate(q[0],1.85,q[1]);add(g,trim);
   for(const y of [.27,3.5])front.block(u,y,.58,.23,.55,trim,2.25);
   circles.push({x:q[0],z:q[1],r:.31,kind:'architecture-column'});
  }
  front.block(mid,1.65,2.7,3.1,.18,wood,.3);arch(front,mid,2.6,2.0,1.1,{offset:.4,frame:wood});
  for(const side of [-1,1])front.block(mid+side*.58,1.6,.75,1.25,.05,glass,.41);
  for(let k=0;k<3;k++)front.block(mid,.06+k*.06,porticoWidth+1-k*.3,.12,3.1-k*.3,stone,1.6);
  // Reversible original lettering on an actual name fascia; hidden in review
  // imagery together with the other scene labels.
  const q=front.point(mid,2.78);api.sign('WINANTS HALL',q[0],3.76,q[1],4.3,front.normal,null);
 }
 return {build(b){if(b.id!==251382394)return false;winants(b);return true;}};
}
