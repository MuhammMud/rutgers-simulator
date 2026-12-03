// Architectural studies based on the references in REFERENCES.md.
// OSM supplies context footprints; Scott uses reviewed Rutgers/USGS data.
// Facade details remain authored estimates.
import * as THREE from 'three';
import { inside } from './physics.js';
import {buildScott} from './scott.js';
export function createLandmarks(api) {
 const {box,polygon,sign,add}=api;
 function edge(poly,index) {
  const a=poly[index],b=poly[(index+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  let nx=dz/length,nz=-dx/length;
  if(inside((a[0]+b[0])/2+nx*.1,(a[1]+b[1])/2+nz*.1,poly)){nx=-nx;nz=-nz;}
  return {length,angle:Math.atan2(dx,dz),normal:Math.atan2(nx,nz),
   point:(u,depth=0)=>[a[0]+dx*u/length+nx*depth,a[1]+dz*u/length+nz*depth],
   block(u,y,w,h,depth,color,offset=.08){const p=this.point(u,offset);box(p[0],y,p[1],depth,h,w,color,this.angle)}};
 }
 function window(e,u,y,w,h,style='modern',offset=0) {
  const trim=style==='historic'?'#d8cfb8':'#394b50';
  // Glazing sits behind the perimeter frame, giving the bay a shallow reveal.
  e.block(u,y,w+.18,h+.18,.08,'#293b3d',offset+.05);
  e.block(u,y,w,h,.07,'@glass',offset+.1);
  for(const side of [-1,1]){
   e.block(u+side*(w/2+.035),y,.075,h+.18,.22,trim,offset+.19);
   e.block(u,y+side*(h/2+.035),w+.18,.075,.22,trim,offset+.19);
  }
  e.block(u+w*.15,y,.045,h,.13,trim,offset+.18);
  if(style==='historic')e.block(u,y-h*.15,w,.045,.13,trim,offset+.18);else e.block(u+w*.325,y-h*.3,w*.35,.035,.13,trim,offset+.18);
  if(style==='historic'){
   for(const f of [-.33,.2])e.block(u,y+h*f,w,.045,.23,trim,offset+.38);
   for(const f of [-.25,.25])e.block(u+w*f,y,.035,h,.23,trim,offset+.38);
   e.block(u,y-h/2-.13,w+.4,.18,.48,'#cbbca0',offset+.25);
   e.block(u,y+h/2+.14,w+.32,.22,.28,'#cbbca0',offset+.18);
  }
 }
 function scott(b) { return buildScott(b,{...api,edge,window}); }
 function historic(b) {
  if(b.tags.name==='Milledoler Hall'){milledoler(b);return;}
  const p=b.points,murray=b.tags.name==='Murray Hall',h=murray?14.3:13;
  polygon(p,.12,h,'@brickHistoric');polygon(p,h+.13,0,'#555d5c');
  for(let i=0;i<p.length-1;i++){
   const e=edge(p,i);if(e.length<4)continue;
   for(const [y,size]of [[.55,.7],[4.5,.16],[10.7,.45],[11.1,.2],[h-.2,.5]])e.block(e.length/2,y,e.length+.18,size,.4,'#c6b695',.22);
   const n=Math.max(1,Math.floor(e.length/3.4));
   for(let k=0;k<n;k++){const u=(k+.5)*e.length/n;window(e,u,2.7,1.35,2.9,'historic');window(e,u,7.7,1.35,3.4,'historic');window(e,u,12.1,1.1,1.6,'historic');}
   // Cornice brackets and corner pilasters.
   for(let u=.5;u<e.length;u+=1.2)e.block(u,10.35,.25,.45,.65,'#d0bea0',.35);
   for(const u of [.3,e.length-.3])e.block(u,7,.48,7,.3,'#b4a184',.2);
  }
  if(murray){
   const e=edge(p,4),mid=e.length*.5;
   e.block(mid,2.8,3.3,5.5,.35,'#514e42',.4);
   for(const u of [mid-1.9,mid+1.9]){e.block(u,3, .5,6,.85,'#cabc9e',.4);e.block(u,6.1,.8,.3,1,'#d6c6a5',.4);}
   for(let k=0;k<3;k++)window(e,mid-1.05+k*1.05,2, .88,3.3,'historic',.42);
   const q=e.point(mid,.7);const arch=new THREE.TorusGeometry(1.65,.24,6,18,Math.PI);arch.rotateY(e.normal);arch.translate(q[0],4.6,q[1]);add(arch,'#cabc9e');
   const ped=new THREE.Shape([new THREE.Vector2(-2.6,0),new THREE.Vector2(0,1.1),new THREE.Vector2(2.6,0)]);const g=new THREE.ExtrudeGeometry(ped,{depth:.4,bevelEnabled:false});g.rotateY(e.normal);g.translate(q[0],6.3,q[1]);add(g,'#cabc9e');
   sign('MURRAY',q[0],4.65,q[1],2.2,e.normal,'#cabc9e');
  }
 }
 function milledoler(b){
  const p=b.points,h=8.8;polygon(p,.12,h,'@brickScott');polygon(p,h+.13,0,'#575b58');
  for(let i=0;i<p.length-1;i++){
   const e=edge(p,i);if(e.length<4)continue;
   e.block(e.length/2,.5,e.length,.4,.3,'#c4bda9',.16);
   e.block(e.length/2,5.5,e.length,.14,.25,'#c4bda9',.14);
   e.block(e.length/2,8.55,e.length,.25,.5,'#c4bda9',.25);
   const n=Math.max(1,Math.round(e.length/3.6));
   for(let k=0;k<n;k++){
    const u=(k+.5)*e.length/n;window(e,u,6.85,1.25,1.9,'historic');
    if(i===0&&k===Math.floor(n/2))continue;
    const q=e.point(u,.14),shape=new THREE.Shape();shape.moveTo(-.68,1.05);shape.lineTo(.68,1.05);shape.lineTo(.68,3.45);shape.absarc(0,3.45,.68,0,Math.PI,false);shape.lineTo(-.68,1.05);
    const g=new THREE.ShapeGeometry(shape,20);g.rotateY(e.normal);g.translate(q[0],0,q[1]);add(g,'@glass');
    const arch=new THREE.TorusGeometry(.76,.075,6,24,Math.PI);arch.rotateY(e.normal);arch.translate(q[0],3.45,q[1]);add(arch,'#d1cdbb');
    for(const d of [-.75,0,.75])e.block(u+d,2.25,.065,2.4,.18,'#d1cdbb',.25);
    for(const y of [1.05,2.1,2.85,3.45])e.block(u,y,1.5,.06,.18,'#d1cdbb',.25);
   }
  }
  const e=edge(p,0),mid=e.length/2;
  e.block(mid,1.7,1.8,3.1,.3,'#8e2937',.35);
  for(const d of [-1.12,1.12])e.block(mid+d,1.8,.3,3.5,.55,'#d3c8af',.35);
  e.block(mid,3.65,2.6,.3,.65,'#d3c8af',.4);
  for(const d of [-.48,.48])for(const y of [.65,1.45,2.25])e.block(mid+d,y,.6,.56,.08,'#a34449',.54);
  const q=e.point(mid,.65);sign('MILLEDOLER',q[0],4.2,q[1],3.4,e.normal,null);
  // Hipped main roof follows the rectangular front block; rear additions remain flat.
  const corners=[e.point(-.4,.35),e.point(e.length+.4,.35),e.point(e.length+.4,-12.5),e.point(-.4,-12.5)];
  const r1=e.point(5,-6),r2=e.point(e.length-5,-6),v=corners.map(q=>[q[0],8.95,q[1]]);v.push([r1[0],12,r1[1]],[r2[0],12,r2[1]]);
  const indices=[0,1,5,0,5,4,1,2,5,2,3,4,2,4,5,3,0,4],geo=new THREE.BufferGeometry();for(let i=0;i<indices.length;i+=3){const [a,b,c]=indices.slice(i,i+3).map(j=>v[j]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];}geo.setAttribute('position',new THREE.Float32BufferAttribute(indices.flatMap(i=>v[i]),3));geo.computeVertexNormals();const uv=[];for(const i of indices)uv.push(v[i][0],v[i][2]);geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));add(geo,'#535a58');
 }
 return {scott,historic,edge,window};
}
