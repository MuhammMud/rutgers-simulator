// CILRU at 122 College Avenue: original architectural study, not a survey.
// Source outer is preserved. See CILRU_NOTES.md for observed/provisional details.
import * as THREE from 'three';
import {inside} from './physics.js';
export const CILRU_ID=251381397;
export const CILRU_NAME='Center for Islamic Life at Rutgers University (CILRU)';

export function planCilru(source){
 const p=source.slice(0,source.length>1&&Math.hypot(source[0][0]-source.at(-1)[0],source[0][1]-source.at(-1)[1])<.01?-1:undefined);
 if(p.length!==16)return null;
 const a=p[14],z=p[9],length=Math.hypot(z[0]-a[0],z[1]-a[1]),ux=(z[0]-a[0])/length,uz=(z[1]-a[1])/length,nx=-uz,nz=ux;
 const at=(u,v)=>[a[0]+u*ux+v*nx,a[1]+u*uz+v*nz];
 const local=q=>[(q[0]-a[0])*ux+(q[1]-a[1])*uz,(q[0]-a[0])*nx+(q[1]-a[1])*nz];
 const upper=local(p[10])[0],lower=local(p[13])[0],front=(upper+lower)/2,half=(upper-lower)/2,depth=local(p[11])[1];
 return {outline:p,body:[...p.slice(0,11),...p.slice(13)],at,length,ux,uz,nx,nz,angle:Math.atan2(nx,nz),front,half,depth,
  porch:p.slice(10,14),entry:at(front,depth+3.2),heights:{eave:6.9,ridge:9.1,porch:3.85}};
}
export function buildCilru(b,{box,polygon,add,sign,circles=[]}){
 if(Number(b.id)!==CILRU_ID)return false;
 const f=planCilru(b.points);if(!f)return false;
 const {at,outline:p,length,front,half,depth,heights:h}=f;
 const block=(u,y,v,w,height,d,c)=>{const q=at(u,v);box(q[0],y,q[1],w,height,d,c,-Math.atan2(f.uz,f.ux));};
 function face(points,c){const shape=new THREE.Shape(points.map(q=>new THREE.Vector2(q[0],q[1]))),g=new THREE.ShapeGeometry(shape);g.rotateY(f.angle);const q=at(front,depth-.10);g.translate(q[0],0,q[1]);add(g,c);}
 function facet(points,c){const pos=[];for(let i=1;i<points.length-1;i++)for(const q of [points[0],points[i],points[i+1]])pos.push(...q);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();const uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i],pos[i+2]);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));add(g,c);}
 const point=(u,y,v)=>{const q=at(u,v);return[q[0],y,q[1]];};
 polygon(p,.12,.42,'#a59b86');polygon(f.body,.54,h.eave-.54,'@campusBrick');polygon(f.body,h.eave,.06,'#656961');
 // A modest hip is provisional from Rutgers' Foursquare identification. The
 // two irregular rear projections keep simple flat caps instead of invented roofs.
 const u0=-.12,u1=length+.12,v0=.18,v1=-11.52,midV=(v0+v1)/2,run=Math.min(length,Math.abs(v1-v0))*.43;
 const a=point(u0,h.eave,v0),c=point(u1,h.eave,v0),d=point(u1,h.eave,v1),e=point(u0,h.eave,v1),r0=point(length/2,h.ridge,v0-run),r1=point(length/2,h.ridge,v1+run);
 for(const vs of [[a,c,r0],[c,d,r1,r0],[d,e,r1],[e,a,r0,r1]]){
  // Explicit outward orientation is corrected by upward normal below.
  const x=new THREE.Vector3(...vs[1]).sub(new THREE.Vector3(...vs[0])),y=new THREE.Vector3(...vs[2]).sub(new THREE.Vector3(...vs[0]));
  facet(new THREE.Vector3().crossVectors(x,y).y<0?vs.slice().reverse():vs,'@campusSlate');
 }
 block(length/2,h.ridge+.025,midV,.12,.10,Math.max(.1,Math.abs(v1-v0)-2*run),'#62685f');
 for(let i=0;i<f.body.length;i++){
  const a=f.body[i],c=f.body[(i+1)%f.body.length],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz);if(l<.4)continue;
  box((a[0]+c[0])/2,h.eave-.12,(a[1]+c[1])/2,l,.20,.25,'#e0d7be',-Math.atan2(dz,dx));
 }
 function window(u,y,v,width=1.04,out=1){
  block(u,y,v,width+.18,1.73,.11,'#dfd9c3');block(u,y,v+out*.07,width,1.52,.06,'@campusGlass');
  block(u,y,v+out*.12,.055,1.5,.06,'#e6ddc4');block(u,y,v+out*.12,width,.055,.06,'#e6ddc4');
  block(u,y+.37,v+out*.13,width-.09,.36,.025,'#c5c2aa');block(u,y-.89,v+out*.03,width+.31,.14,.24,'@campusLimestone');
 }
 // Room-scale windows and restrained pale sills; exact opening locations are estimates.
 for(const u of [1.50,4.35,7.2])window(u,5.06,.06);
 for(const u of [1.55])window(u,2.12,.06,1.17);
 for(const u of [1.5,4.3,7.1]){window(u,2.12,-11.44,1.04,-1);window(u,5.06,-11.44,1.04,-1);}
 // Side sash windows use the source wall normals rather than floating off a bounding box.
 for(const [ia,ib]of [[0,1],[5,6],[8,9]]){
  const a=p[ia],c=p[ib],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz);if(l<2.5)continue;
  const angle=-Math.atan2(dz,dx);let nx=dz/l,nz=-dx/l;
  if(inside((a[0]+c[0])/2+nx*.08,(a[1]+c[1])/2+nz*.08,f.body)){nx=-nx;nz=-nz;}
  for(const y of [2.15,5.05]){const x=(a[0]+c[0])/2+nx*.065,z=(a[1]+c[1])/2+nz*.065;
   box(x,y,z,1.10,1.72,.11,'#ded9c4',angle);box(x+nx*.08,y,z+nz*.08,.92,1.50,.06,'@campusGlass',angle);box(x+nx*.12,y,z+nz*.12,.92,.055,.06,'#dfdcc8',angle);
  }
 }
 // The observed projecting portico has a stone-capped brick base, ten round
 // columns and a curved central arch. Its dimensions are authored estimates.
 polygon(f.porch,.12,.50,'@campusBrick');polygon(f.porch,.62,.13,'@campusLimestone');
 const columns=[[front-half+.28,depth-.23],[front-half+.77,depth-.23],[front+half-.77,depth-.23],[front+half-.28,depth-.23]];
 for(const u of [front-half+.28,front+half-.28])for(const v of [.24,.96,1.67])columns.push([u,v]);
 for(const [u,v]of columns){const q=at(u,v);const col=new THREE.CylinderGeometry(.16,.20,2.50,12);col.translate(q[0],2.07,q[1]);add(col,'#e8e2d0');
  for(const [y,r,hh]of [[.80,.25,.14],[.94,.22,.10],[3.29,.23,.13]]){const g=new THREE.CylinderGeometry(r,r,hh,12);g.translate(q[0],y,q[1]);add(g,'#ddd5c0');}
  circles.push({x:q[0],z:q[1],r:.23});
 }
 for(const u of [front-half+.15,front+half-.15])block(u,3.40,depth/2,.28,.22,depth+.22,'#e3dbc6');
 // Straight outer beams frame a genuine curved central opening in the fascia.
 for(const side of [-1,1])block(front+side*1.61,3.50,depth-.10,.99,.40,.22,'#e1dac4');
 const arch=[];for(let i=0;i<=24;i++){const t=Math.PI-i*Math.PI/24;arch.push([Math.cos(t)*1.32,3.10+Math.sin(t)*.69]);}
 for(let i=24;i>=0;i--){const t=Math.PI-i*Math.PI/24;arch.push([Math.cos(t)*1.12,3.10+Math.sin(t)*.51]);}face(arch,'#e8e1cc');
 block(front,3.81,depth/2,half*2+.12,.13,depth+.10,'#d7cfb8');
 block(front,3.91,depth/2,half*2+.16,.07,depth+.14,'#72776a');
 block(front,1.75,.08,1.60,2.23,.12,'#a8303c');
 for(const side of [-1,1]){block(front+side*.39,1.95,.17,.61,1.32,.035,'#4f6359');block(front+side*.39,1.02,.17,.61,.32,.035,'#842b35');block(front+side*.08,1.58,.21,.035,.24,.035,'#c4b180');}
 // Fanlight above the red double door, seen in the Rutgers opening photographs.
 const fan=new THREE.Shape();fan.moveTo(-.82,0);fan.absellipse(0,0,.82,.45,Math.PI,0,true,0);fan.closePath();const fg=new THREE.ShapeGeometry(fan,18);fg.rotateY(f.angle);const fq=at(front,.20);fg.translate(fq[0],2.91,fq[1]);add(fg,'#708379');
 for(const side of [-1,1])block(front+side*.88,1.83,.12,.13,2.38,.18,'#e3ddc9');block(front,2.95,.12,1.92,.10,.19,'#e3ddc9');
 const plaque=at(front-half+.77,depth+.10);sign?.('CILRU',plaque[0],1.50,plaque[1],.75,f.angle,'#234e47','Georgia','#f3ead2');
 const entry=at(front,depth-.08);sign?.('Center for Islamic Life',entry[0],3.78,entry[1],2.35,f.angle,'#e8e2ce','Georgia','#34554b');
 // Raised porch is already inside the source outer, so collision stays exactly
 // on that existing footprint. No second porch is projected beyond the map.
 b.displayName=CILRU_NAME;
 b.cilruModel={name:CILRU_NAME,heights:{...h},porchEstimated:true,entry:f.entry};
 return true;
}
