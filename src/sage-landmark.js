// Sage remains separate from the modern Seminary. Front portal and brick/stone
// language are supported by contemporary NBTS photographs; roof proportions are
// an interpretation checked against the developer aerial, not a measured plan.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
export const SAGE_ID=88914214;
export const SAGE_ENTRY_RISE=1.55;
export function buildSage(b,api){
 if(b.id!==SAGE_ID)return false;
 const {polygon,box,add,sign}=api,{edge}=createLandmarks(api),p=b.points.slice(0,-1);
 const stone='@campusLimestone',brick='@campusBrickWarm',slate='@campusSlate';
 polygon(p,-4,4.12,stone);polygon(p,.12,8.48,brick);polygon(p,8.62,0,slate);
 // Tall main library nave and lower rear mass remain inside the source outline.
 const nave=[p[12],p[13],p[14],p[15],p[16],p[17]];
 polygon(nave,.12,13.18,brick);
 const front=edge([p[14],p[16],p[17],p[12]],0),back=edge([p[17],p[12],p[13],p[16]],0);
 const fmid=front.point(front.length/2),bmid=back.point(back.length/2);
 roofFace([p[14],p[16],fmid],[13.3,13.3,17.1],brick);
 roofFace([p[17],p[12],bmid],[13.3,13.3,17.1],brick);
 roofFace([p[13],p[14],fmid,bmid,p[12]],[13.35,13.35,17.15,17.15,13.35],slate);
 roofFace([fmid,p[16],p[17],bmid],[17.15,13.35,13.35,17.15],slate);
 // Gable edging and recessed round-headed windows carry the actual identity.
 function beam(a,b,r,color){const aa=new THREE.Vector3(...a),bb=new THREE.Vector3(...b),g=new THREE.CylinderGeometry(r,r,aa.distanceTo(bb),7);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),bb.clone().sub(aa).normalize()));g.translate(...aa.add(bb).multiplyScalar(.5).toArray());add(g,color);}
 for(const q of[p[14],p[16]])beam([q[0],13.45,q[1]],[fmid[0],17.25,fmid[1]],.15,stone);
 function archedWindow(e,u,bottom,w,h){
  const q=e.point(u,.15),r=w/2,shoulder=bottom+h-r,shape=new THREE.Shape();
  shape.moveTo(-r,bottom);shape.lineTo(r,bottom);shape.lineTo(r,shoulder);shape.absarc(0,shoulder,r,0,Math.PI,false);shape.lineTo(-r,bottom);
  const g=new THREE.ShapeGeometry(shape,16);g.rotateY(e.normal);g.translate(q[0],0,q[1]);add(g,'@campusGlass');
  const arch=new THREE.TorusGeometry(r+.08,.095,6,20,Math.PI);arch.rotateY(e.normal);arch.translate(q[0],shoulder,q[1]);add(arch,stone);
  for(const side of[-1,1])e.block(u+side*(r+.08),(bottom+shoulder)/2,.12,shoulder-bottom,.2,stone,.22);
  e.block(u,bottom-.1,w+.4,.16,.42,stone,.22);
  e.block(u,bottom+h*.44,w,.07,.13,'#544f42',.24);e.block(u,bottom+h*.42,.055,h*.8,.12,'#544f42',.24);
 }
 for(let i=0;i<p.length;i++){
  const e=edge(p,i);if(e.length<3)continue;
  const tall=[12,16].includes(i),height=tall?13.3:8.6;
  e.block(e.length/2,.3,e.length,.42,.2,stone,.12);
  e.block(e.length/2,height-.25,e.length+.2,.22,.45,stone,.2);
  if([13,14,15].includes(i))continue;
  const count=Math.max(1,Math.floor(e.length/4.1));
  for(let k=0;k<count;k++){
   archedWindow(e,(k+.5)*e.length/count,2.25,1.1,3.3);
   if(tall)archedWindow(e,(k+.5)*e.length/count,10.15,1.05,2.1);
  }
  if(e.length>6)for(const u of[.25,e.length-.25])for(let y=1;y<height-.5;y+=.68)e.block(u,y,.55,.43,.2,stone,.17);
 }
 for(const f of[.23,.5,.77])archedWindow(front,front.length*f,8.1,1.45,4.05);
 for(const u of[.2,front.length-.2])for(let y=1;y<13.1;y+=.68)front.block(u,y,.65,.46,.24,stone,.19);
 // Portal aligns with the mapped p15 entrance, independent of roof centering.
 // Exterior stair geometry and collision are provided by the shared site plan.
 const entry=p[15];
 // Use front's source tangent directly (edge.angle is measured from +z).
 const t=[Math.sin(front.angle),Math.cos(front.angle)],n=[Math.sin(front.normal),Math.cos(front.normal)];
 const point=(u,d)=>[entry[0]+t[0]*u+n[0]*d,entry[1]+t[1]*u+n[1]*d];
 const block=(u,y,w,h,depth,color,d=.28)=>{const q=point(u,d);box(q[0],y,q[1],depth,h,w,color,front.angle);};
 const floor=SAGE_ENTRY_RISE;
 block(0,floor+1.53,2.55,3.06,.16,'#70383c');
 for(const side of[-1,1]){
  block(side*.64,floor+1.8,1.04,2.05,.06,'@campusGlass',.39);
  block(side*.64,floor+.34,1.04,.54,.07,'#8b4848',.4);
  block(side*.12,floor+1.1,.045,.46,.08,'#c5a56b',.47);
 }
 const q=point(0,.43),arch=new THREE.TorusGeometry(1.4,.22,8,24,Math.PI);arch.rotateY(front.normal);arch.translate(q[0],floor+3.04,q[1]);add(arch,stone);
 const transom=new THREE.Shape();transom.absarc(0,0,1.17,0,Math.PI,false);transom.lineTo(-1.17,0);const tg=new THREE.ShapeGeometry(transom,20);tg.rotateY(front.normal);tg.translate(q[0],floor+3.05,q[1]);add(tg,'@campusGlass');
 for(const side of[-1,1])for(const offset of[1.65,2.25]){
  const q=point(side*offset,.58),g=new THREE.CylinderGeometry(.24,.28,3.65,14);g.translate(q[0],floor+2.0,q[1]);add(g,stone);
  for(const y of[floor+.26,floor+3.83]){const ring=new THREE.CylinderGeometry(.36,.36,.17,14);ring.translate(q[0],y,q[1]);add(ring,stone);}
  block(side*offset,floor+.08,.72,.3,.95,stone,.6);
 }
 block(0,floor+4.04,5.2,.38,1.15,stone,.55);
 block(0,floor+4.43,5.6,.24,1.32,stone,.6);
 const label=point(0,.82);sign('GARDNER A. SAGE LIBRARY',label[0],floor+4.05,label[1],4.6,front.normal,null,'Georgia','#746b59');
 // Small stone gable finial, not the unverified elaborate historical ornament.
 const finial=new THREE.SphereGeometry(.23,10,6);finial.translate(fmid[0],17.42,fmid[1]);add(finial,stone);
 b.sageStudy={sourceId:SAGE_ID,entryPoint:[...entry],entryRise:floor,reference:'NBTS current portal/courtyard photos and DEVCO aerial; historical facade used only for corroboration',accuracy:'Roof and bay proportions interpreted; rear roof remains simplified'};
 return true;
 function roofFace(points,heights,color){const pos=[],uv=[];for(let i=1;i<points.length-1;i++){let ids=[0,i,i+1];const a=points[0],c=points[i],d=points[i+1];if((c[1]-a[1])*(d[0]-a[0])-(c[0]-a[0])*(d[1]-a[1])<0)ids=[0,i+1,i];for(const j of ids){pos.push(points[j][0],heights[j],points[j][1]);uv.push(points[j][0],points[j][1]);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,color);}
}
