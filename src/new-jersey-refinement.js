// New Jersey Hall: original procedural exterior, source review section-08.
// OSM supplies XY; heights, trim and entrance levels are interpreted, not surveyed.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
import {planHeritageRoofs} from './heritage-landmarks.js';
import {roofFacetGeometry} from './college-landmarks.js';
const clean=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
const edge=(p,i)=>createLandmarks({}).edge(p,i);
export function planNewJersey(b){
 const p=clean(b.points),north=edge(p,14),south=edge(p,7);
 const rectangle=(a,c,d)=>[p[a],p[c],p[d],[p[a][0]+p[d][0]-p[c][0],p[a][1]+p[d][1]-p[c][1]]];
 return {id:b.id,anchor:south.point(south.length/2,2),points:p,
  towers:[{id:'north',points:rectangle(13,14,15)},{id:'south',points:rectangle(6,7,8)}],
  entries:[{id:'north',edge:north,u:north.length/2,threshold:1.45,doorOffset:.35},{id:'south',edge:south,u:south.length/2,threshold:.15,doorOffset:.35}],
  roofFacets:planHeritageRoofs(b),height:24.5};
}
export function buildNewJersey(b,api){
 if(b.id!==251382162)return false;
 const plan=planNewJersey(b),p=plan.points,{box,polygon,add,sign}=api;
 const brick='@campusBrickWarm',stone='@campusBrownstone',slate='@campusSlate',glass='@campusGlass',copper='@campusCopper',trim='#bdb6a0',dark='#4b4137';
 const put=(e,u,y,w,h,d,m,o=.12)=>{const q=e.point(u,o);box(q[0],y,q[1],d,h,w,m,e.angle);};
 function beam(a,b,r,m){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),v=bv.clone().sub(av),g=new THREE.CylinderGeometry(r,r,v.length(),8);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));g.translate(...av.add(bv).multiplyScalar(.5).toArray());add(g,m);}
 function flat(e,u,y,s,m,o=.16){const g=new THREE.ShapeGeometry(s,24),q=e.point(u,o);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,m);}
 const archShape=(w,h)=>{const r=w/2,s=new THREE.Shape();s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.closePath();return s;};
 function arch(e,u,y,w,h,m=trim,o=.2){flat(e,u,y,archShape(w+.2,h+.1),m,o);flat(e,u,y+.04,archShape(w,h-.02),glass,o+.04);put(e,u,y+(h-w/2)/2,.055,h-w/2,.10,dark,o+.1);put(e,u,y+h-w/2,w,.065,.10,dark,o+.1);for(let yy=.5;yy<h-w/2;yy+=.62)put(e,u,y+yy,w,.03,.07,trim,o+.1);}
 function sash(e,u,y,w,h){put(e,u,y,w+.18,h+.2,.09,dark,.12);put(e,u,y,w,h,.07,glass,.18);for(const s of[-1,1]){put(e,u+s*w/2,y,.065,h+.08,.12,trim,.24);put(e,u,y+s*h/2,w+.1,.065,.12,trim,.24);}put(e,u,y,w,.065,.13,trim,.25);for(const s of[-1,1])put(e,u+s*w/6,y,.025,h,.08,trim,.26);for(const s of[-1,1])put(e,u,y+s*h/3,w,.026,.08,trim,.26);put(e,u,y+h/2+.13,w+.28,.23,.28,stone,.12);put(e,u,y-h/2-.1,w+.26,.15,.34,stone,.16);}
 function cornice(e,y){for(const[dy,h,d]of [[-.22,.17,.26],[0,.2,.42],[.17,.12,.6]])put(e,e.length/2,y+dy,e.length+.08,h,d,trim,.14);for(let u=.55;u<e.length-.3;u+=1.15){put(e,u,y-.42,.18,.42,.38,trim,.15);put(e,u,y-.62,.25,.12,.26,trim,.12);}}
 function circle(e,u,y,r,m,o=.22){const g=new THREE.CircleGeometry(r,40),q=e.point(u,o);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,m);}
 function ring(e,u,y,r,m,o=.25){const g=new THREE.TorusGeometry(r,.095,7,40),q=e.point(u,o);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,m);}
 function gable(e,u,y,w,h){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);s.closePath();flat(e,u,y,s,brick,.1);const a=e.point(u-w/2,.2),c=e.point(u,.2),d=e.point(u+w/2,.2);beam([a[0],y,a[1]],[c[0],y+h,c[1]],.09,trim);beam([c[0],y+h,c[1]],[d[0],y,d[1]],.09,trim);}
 // Keep source outline and continuous foundations, with exposed basement rather
 // than an artificial plateau. The shared terrain stage provides the datum.
 polygon(p,-2.4,4.25,stone);polygon(p,1.85,10.7,brick);
 const towerEdges=new Set([6,7,8,12,13,14,15]);
 for(let i=0;i<p.length;i++){
  const e=edge(p,i);if(e.length<.3||towerEdges.has(i))continue;cornice(e,12.45);
  for(const y of[1.85,5.95,9.7])put(e,e.length/2,y,e.length,.13,.17,stone,.12);
  if(e.length<3.2)continue;
  const count=i===2?3:Math.max(1,Math.round(e.length/5.2));
  for(let k=0;k<count;k++){
   const center=(k+.5)*e.length/count;
   for(const off of[-.78,.78])for(const y of[3.92,7.83])sash(e,center+off,y,1.19,2.6);
   sash(e,center,0.73,1.15,1.22);
   if(i!==2)for(const off of[-.72,.72])sash(e,center+off,11.18,1.0,1.45);
  }
 }
 // Roof coverage is the unchanged accepted source plan; no substitution with a
 // narrow rectangular cap. Add modest roof finish only after preserving facets.
 for(const f of plan.roofFacets)add(roofFacetGeometry(f),f.kind==='gable'?brick:slate);
 const axis=edge(p,10),front=edge(p,2),mid=front.length/2;
 const part=[front.point(0),front.point(front.length),front.point(front.length,-4.8),front.point(0,-4.8)];polygon(part,12.25,3,brick);
 for(let k=0;k<5;k++)arch(front,(k+.5)*front.length/5,10,1.52,4.15,brick,.3);
 gable(front,mid,15.2,front.length,3.75);for(const du of[-1.8,1.8])sash(front,mid+du,16.35,.98,1.55);
 for(const side of[-1,1]){const u=mid+side*(front.length/2-.2),q=front.point(u,.45);const g=new THREE.CylinderGeometry(.2,.27,3.15,12);g.translate(q[0],14.6,q[1]);add(g,brick);const cap=new THREE.SphereGeometry(.29,12,8);cap.scale(1,1.5,1);cap.translate(q[0],16.35,q[1]);add(cap,brick);}
 // Explicit 3D triangles preserve vertical cross-roof closure faces.
 function triangles(points,m){const pos=[],uv=[];for(let i=1;i<points.length-1;i++)for(const v of[points[0],points[i],points[i+1]]){pos.push(...v);uv.push(v[0]+v[2],v[1]);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,m);}
 function crossRoof(e,u,w,base,peak,depth){const a=e.point(u-w/2),c=e.point(u+w/2),tip=e.point(u),back=e.point(u,-depth),ba=e.point(u-w/2,-depth),bc=e.point(u+w/2,-depth),v=(q,y)=>[q[0],y,q[1]];for(const points of[[v(a,base),v(tip,peak),v(back,18.1),v(ba,18.1)],[v(tip,peak),v(c,base),v(bc,18.1),v(back,18.1)]])add(roofFacetGeometry({kind:'slope',points}),slate);if(base>12.56)for(const[q,r]of[[a,ba],[c,bc]])triangles([v(q,12.55),v(q,base),v(r,18.1)],brick);beam(v(tip,peak+.035),v(back,18.14),.035,copper);}
 crossRoof(front,mid,front.length,15.2,18.95,8.25);const rear=edge(p,10);gable(rear,rear.length/2,12.55,11.2,5.5);crossRoof(rear,rear.length/2,11.2,12.55,18.05,8.25);for(const u of[-2.2,0,2.2])arch(rear,rear.length/2+u,12.7,1.1,2.45,stone,.24);
 // Source tower corners replace the old regular octagons that hid the mapped
 // broad entry faces. Four-sided steep slate roofs match the full obliques.
 for(const tower of plan.towers){const t=tower.points,center=t.reduce((a,q)=>[a[0]+q[0]/4,a[1]+q[1]/4],[0,0]);polygon(t,-2.4,4.25,stone);polygon(t,1.85,14.8,brick);for(let i=0;i<4;i++){const e=edge(t,i);cornice(e,16.55);for(const y of[1.85,9.7])put(e,e.length/2,y,e.length,.14,.17,stone,.1);const entrySide=i===1;for(const off of[-.68,.68])arch(e,e.length/2+off,13.6,.95,2.35,trim,.2);
   if(entrySide){if(tower.id==='south'){circle(e,e.length/2,10.7,.48,glass);ring(e,e.length/2,10.7,.49,stone);}else sash(e,e.length/2,10.9,1.46,1.9);}
   else {put(e,e.length/2,7.5,1.18,2.8,.025,'#a46a55',.14);for(const yy of[6.02,8.99])put(e,e.length/2,yy,1.42,.19,.18,stone,.18);}
   const a=t[i],c=t[(i+1)%4],apex=[center[0],23.8,center[1]];add(roofFacetGeometry({kind:'slope',points:[[a[0],16.77,a[1]],[c[0],16.77,c[1]],apex]}),slate);beam([a[0],16.8,a[1]],apex,.035,copper);
  }beam([center[0],23.8,center[1]],[center[0],24.3,center[1]],.04,copper);}
 // Blind circular brick end-gable medallions are architectural identifiers.
 for(const i of[9,11]){const e=edge(p,i),u=e.length/2;gable(e,u,12.55,e.length,5.55);circle(e,u,15.04,1.42,'#a56a57',.16);ring(e,u,15.04,1.42,brick,.2);}
 for(const[u,d]of[[2.2,-3.7],[29.3,-3.7],[10.1,-3.7],[21.4,-3.7],[10.1,-13.5],[21.4,-13.5]]){const q=axis.point(u,d);box(q[0],17.15,q[1],.95,6.3,1.12,brick,axis.angle);for(const[yy,w,h]of[[20.1,1.08,.16],[20.31,1.19,.2],[20.52,1.12,.22]])box(q[0],yy,q[1],w,h,w+.13,brick,axis.angle);for(const off of[-.26,0,.26]){const s=axis.point(u+off,d+.58);box(s[0],17.6,s[1],.055,3.3,.055,'#764e42',axis.angle);}}
 // Thin cresting reads as crafted detail rather than a solid fence on the roof.
 for(let u=3.2;u<28.7;u+=.9){const q=axis.point(u,-8.25),g=new THREE.TorusGeometry(.16,.026,5,16);g.rotateY(axis.normal);g.translate(q[0],18.29,q[1]);add(g,copper);}
 for(const entry of plan.entries){const{edge:e,u,threshold:y}=entry,w=3.25,h=5.2,o=entry.doorOffset;flat(e,u,y,archShape(w+.8,h+.4),stone,o);flat(e,u,y+.04,archShape(w,h),dark,o+.03);flat(e,u,y+.1,archShape(w-.18,h-.16),glass,o+.06);const spring=y+h-w/2;
  for(let n=0;n<11;n++){const a=(n+.5)*Math.PI/11,du=Math.cos(a)*(w/2+.23),yy=spring+Math.sin(a)*(w/2+.23);put(e,u+du,yy,.045,.35,.08,'#776a58',o+.11);}
  for(const side of[-1,1]){const q=e.point(u+side*(w/2+.25),o+.3),g=new THREE.CylinderGeometry(.23,.28,spring-y-.22,14);g.translate(q[0],(spring+y)/2,q[1]);add(g,stone);put(e,u+side*(w/2+.25),y+.13,.63,.26,.65,stone,o+.3);put(e,u+side*(w/2+.25),spring-.06,.68,.32,.62,stone,o+.3);put(e,u+side*.59,y+1.38,.91,2.55,.09,trim,o+.15);put(e,u+side*.59,y+1.53,.71,1.76,.04,glass,o+.21);put(e,u+side*.14,y+1.2,.035,.24,.06,'#b7a37e',o+.26);}
  put(e,u,spring,w,.13,.15,trim,o+.17);put(e,u,y+2.72,w,.11,.15,trim,o+.17);put(e,u,y+1.35,.08,2.7,.15,trim,o+.17);
  const q=e.point(u-.65,o+.55);if(sign)sign('NEW JERSEY HALL',q[0],y+5.9,q[1],2.6,e.normal,null);
 }
 return true;
}
