import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
// Original reusable masonry and joinery details; no source-photo textures.
export function createQueensDetailTools(api){
 const {box,polygon,add,circles=[]}=api,{edge}=createLandmarks(api);
 const stone='@campusRedstone',brown='@campusBrownstone',glass='@campusGlass',slate='@campusSlate',wood='#584738',dark='#393d36';
 function face(e,u,y,coords,material,offset=.12){const g=new THREE.ShapeGeometry(new THREE.Shape(coords.map(q=>new THREE.Vector2(...q)))),q=e.point(u,offset);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,material);}
 function panel(e,u,base,w,h,material,offset){e.block(u,base+h/2,w,h,.09,material,offset);}
 function beam(e,u,base,a,b,width,material,offset=.2){const g=new THREE.BoxGeometry(Math.hypot(b[0]-a[0],b[1]-a[1]),width,.2),q=e.point(u,offset);g.rotateZ(Math.atan2(b[1]-a[1],b[0]-a[0]));g.translate((a[0]+b[0])/2,base+(a[1]+b[1])/2,0);g.rotateY(e.normal);g.translate(q[0],0,q[1]);add(g,material);}
 function roof(facets){for(const points of facets){const triangles=THREE.ShapeUtils.triangulateShape(points.map(q=>new THREE.Vector2(q[0],q[2])),[]),vertices=[],uv=[];
  for(const t of triangles){let [a,b,c]=t.map(i=>points[i]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const p of [a,b,c]){vertices.push(...p);uv.push(p[0],p[2]);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,slate);
 }}
 function window(e,u,base,w,h,{pediment=false,trim=wood,offset=.13}={}){
  panel(e,u,base-.05,w+.18,h+.12,dark,offset);panel(e,u,base,w,h,glass,offset+.04);
  for(const side of [-1,1]){e.block(u+side*w/2,base+h/2,.08,h+.1,.14,trim,offset+.09);e.block(u,base+(side+1)*h/2,w+.16,.09,.15,trim,offset+.09);}
  e.block(u,base+h/2,.055,h,.12,trim,offset+.11);
  for(const t of [.28,.61,.81])e.block(u,base+h*t,w,.055,.12,trim,offset+.11);
  e.block(u,base-.15,w+.32,.17,.34,trim,offset+.09);e.block(u,base+h+.15,w+.34,.18,.25,trim,offset+.09);
  if(pediment){face(e,u,base+h+.17,[[-w*.64,0],[0,.39],[w*.64,0]],trim,offset+.08);beam(e,u,base+h+.17,[-w*.64,0],[0,.4],.1,trim,offset+.2);beam(e,u,base+h+.17,[0,.4],[w*.64,0],.1,trim,offset+.2);}
 }
 function arch(e,u,base,w,h,{frame=wood,offset=.15,door=false,band=.10}={}){
  const radius=w/2,spring=base+h-radius,s=new THREE.Shape();s.moveTo(-radius,base);s.lineTo(radius,base);s.lineTo(radius,spring);s.absarc(0,spring,radius,0,Math.PI,false);s.closePath();
  const q=e.point(u,offset),g=new THREE.ShapeGeometry(s,20);g.rotateY(e.normal);g.translate(q[0],0,q[1]);add(g,door?'#332c24':glass);
  const trim=new THREE.TorusGeometry(radius+band*.5,band*.5,6,24,Math.PI);trim.rotateY(e.normal);trim.translate(q[0],spring,q[1]);add(trim,frame);
  for(const side of [-1,1])e.block(u+side*(radius+band*.5),(base+spring)/2,band,spring-base,.18,frame,offset+.03);
  if(door){for(const side of [-1,1]){panel(e,u+side*w*.25,base+.08,w*.44,spring-base-.12,wood,offset+.06);for(const y of [.7,1.8])panel(e,u+side*w*.25,base+y,w*.31,.65,'#44382b',offset+.12);}return;}
  for(const y of [base+.12,base+(spring-base)*.33,base+(spring-base)*.65,spring])e.block(u,y,w,.065,.14,frame,offset+.06);
  e.block(u,(base+spring)/2,.055,spring-base,.14,frame,offset+.08);e.block(u,base-.13,w+.3,.17,.32,brown,offset+.04);
 }
 function cornice(p,height,material=wood){for(let i=0;i<p.length;i++){const e=edge(p,i);for(const [dy,hh,depth]of [[-.43,.15,.25],[-.19,.27,.35],[.02,.14,.52]])e.block(e.length/2,height+dy,e.length+.05,hh,depth,material,.12);for(let u=.25;u<e.length;u+=.62)e.block(u,height-.38,.12,.24,.39,material,.17);}}
 function column(e,u,y,height,radius,material,offset){const q=e.point(u,offset),g=new THREE.CylinderGeometry(radius*.85,radius,height,16);g.translate(q[0],y+height/2,q[1]);add(g,material);for(const yy of [y+.08,y+height-.08])e.block(u,yy,radius*2.7,.16,radius*2.7,material,offset);return q;}
 return {edge,stone,brown,glass,slate,wood,dark,face,panel,beam,roof,window,arch,cornice,column};
}
