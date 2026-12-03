// College Avenue architectural studies. Footprints: OSM. Heights, roof profiles,
// facade rhythms and materials: authored estimates from REFERENCES.md photos.
// All geometry enters the world's material batches; no per-window scene nodes.
import * as THREE from 'three';
import {refineAlexander} from './alexander-refinement.js';
import {refineGym} from './gym-refinement.js';
import {inside} from './physics.js';
import {addPaneraFrontage,isPaneraFacade} from './panera-frontage.js';

const IDS={251382204:'oldQueens',251381943:'kirkpatrick',251381216:'alexander',251382259:'studentCenter',251381434:'gym',372377096:'honorsCollege'};
export const COLLEGE_MODEL_HEIGHTS={oldQueens:21.3,kirkpatrick:17.2,alexander:18.2,studentCenter:12.6,gym:22.5,honorsCollege:26.8};
const TRIM='#d4cbb6',ROOF='#525d60',DARK='#344046';

// Explicit connected roof topology for the U-shaped Honors College. The OSM
// perimeter fixes every eave; the ridge network/proportions are photo-informed
// estimates. No above-cornice wall is invented along a courtyard facade.
export function planHonorsRoof(points,{eave=15.62,ridgeHeight=20.15}={}) {
 const p=points.slice(0,22),e=i=>[p[i][0],eave,p[i][1]];
 const mid=(a,b)=>[(p[a][0]+p[b][0])/2,ridgeHeight,(p[a][1]+p[b][1])/2];
 const [n0,n1,e1,e2,s1,s0]=[[0,21],[6,18],[7,17],[8,16],[10,15],[12,13]].map(([a,b])=>mid(a,b));
 const facets=[
  {name:'north-outer',kind:'slope',points:[0,1,2,3,4,5,6].map(e).concat([n1,n0])},
  {name:'north-courtyard',kind:'slope',points:[21,20,19,18].map(e).concat([n1,n0])},
  {name:'north-elbow-outer',kind:'slope',points:[e(6),e(7),e1,n1]},
  {name:'north-elbow-courtyard',kind:'slope',points:[e(18),e(17),e1,n1]},
  {name:'east-outer',kind:'slope',points:[e(7),e(8),e2,e1]},
  {name:'east-courtyard',kind:'slope',points:[e(17),e(16),e2,e1]},
  {name:'south-elbow-outer',kind:'slope',points:[e(8),e(9),e(10),s1,e2]},
  {name:'south-elbow-courtyard',kind:'slope',points:[e(16),e(15),s1,e2]},
  {name:'south-outer',kind:'slope',points:[e(10),e(11),e(12),s0,s1]},
  {name:'south-courtyard',kind:'slope',points:[e(15),e(14),e(13),s0,s1]},
  {name:'north-end',kind:'gable',points:[e(0),e(21),n0]},
  {name:'south-end',kind:'gable',points:[e(12),e(13),s0]}
 ];
 return {eave,ridgeHeight,facets,ridges:[[n0,n1],[n1,e1],[e1,e2],[e2,s1],[s1,s0]]};
}

export function roofFacetGeometry(facet) {
 const points=facet.points;
 const triangles=facet.kind==='gable'?[[0,1,2]]:THREE.ShapeUtils.triangulateShape(points.map(p=>new THREE.Vector2(p[0],p[2])),[]);
 const positions=[],uv=[];
 for(const tri of triangles){let [a,b,c]=tri.map(i=>points[i]);
  const n=new THREE.Vector3().crossVectors(new THREE.Vector3().subVectors(new THREE.Vector3(...b),new THREE.Vector3(...a)),new THREE.Vector3().subVectors(new THREE.Vector3(...c),new THREE.Vector3(...a)));
  if(facet.kind!=='gable'&&n.y<0)[b,c]=[c,b];
  for(const p of [a,b,c]){positions.push(...p);uv.push(p[0],p[2]);}
  // End gables may be approached from either side; a second physical triangle
  // avoids depending on a global double-sided material for these two faces.
  if(facet.kind==='gable')for(const p of [c,b,a]){positions.push(...p);uv.push(p[0],p[1]);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}

export function createCollegeLandmarks({box,polygon,sign,add,circles=[]}) {
 function ring(p){return p.length>1&&Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p;}
 function edge(p,i){
  const a=p[i],b=p[(i+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  let nx=dz/length,nz=-dx/length;
  if(inside((a[0]+b[0])/2+nx*.1,(a[1]+b[1])/2+nz*.1,p)){nx=-nx;nz=-nz;}
  return {length,angle:Math.atan2(dx,dz),normal:Math.atan2(nx,nz),nx,nz,
   point:(u,d=0)=>[a[0]+dx*u/length+nx*d,a[1]+dz*u/length+nz*d],
   block(u,y,w,h,d,c,offset=.08){const q=this.point(u,offset);box(q[0],y,q[1],d,h,w,c,this.angle);}
  };
 }
 function edges(p,fn){for(let i=0;i<p.length;i++){const e=edge(p,i);if(e.length>.2)fn(e,i);}}
 function frame(p,axis){
  const es=p.map((_,i)=>edge(p,i));const e=Array.isArray(axis)?{angle:Math.atan2(axis[1][0]-axis[0][0],axis[1][1]-axis[0][1])}:axis===undefined?es.reduce((a,b)=>a.length>b.length?a:b):es[axis];
  const ux=Math.sin(e.angle),uz=Math.cos(e.angle),vx=-uz,vz=ux;
  const us=p.map(q=>q[0]*ux+q[1]*uz),vs=p.map(q=>q[0]*vx+q[1]*vz);
  const u0=Math.min(...us),u1=Math.max(...us),v0=Math.min(...vs),v1=Math.max(...vs);
  return {ux,uz,vx,vz,u0,u1,v0,v1,angle:Math.atan2(-uz,ux),center:[ux*(u0+u1)/2+vx*(v0+v1)/2,uz*(u0+u1)/2+vz*(v0+v1)/2]};
 }
 function clip(p,axis,value,above){const result=[];for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],da=a[0]*axis[0]+a[1]*axis[1]-value,db=b[0]*axis[0]+b[1]*axis[1]-value;
  const ia=above?da>=-.00001:da<=.00001,ib=above?db>=-.00001:db<=.00001;
  if(ia)result.push(a);if(ia!==ib){const t=da/(da-db);result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
 }return result;}
 function face(e,u,y,coords,c,offset=.16){
  const s=new THREE.Shape(coords.map(q=>new THREE.Vector2(q[0],q[1]))),g=new THREE.ShapeGeometry(s),q=e.point(u,offset);
  g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,c);
 }
 function beam(e,u,y,a,b,width,depth,color,offset=.25){
  const g=new THREE.BoxGeometry(Math.hypot(b[0]-a[0],b[1]-a[1]),width,depth),q=e.point(u,offset);
  g.rotateZ(Math.atan2(b[1]-a[1],b[0]-a[0]));g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,0);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,color);
 }
 function shaped(e,u,y,shape,color,offset=.2,depth=.1){
  const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:12}),q=e.point(u,offset);
  g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,color);
 }
 function doorPanels(e,u,base,w,h,offset){
  for(const side of [-1,1]){const at=u+side*w*.255;e.block(at,base+h/2,w*.47,h,.08,'#39362d',offset);
   for(let row=0;row<3;row++)e.block(at,base+(row+.5)*h/3,w*.35,h/3-.14,.035,'#494335',offset+.06);
   e.block(u+side*.12,base+h*.5,.055,.24,.07,'#ad9769',offset+.1);
  }
 }
 // Split the real outline at every roof-profile break. This keeps concave
 // wings/courtyards open and creates actual ridges rather than a bounding box.
 function roof(p,eave,rise,{axis,profile=[[0,0],[.5,1],[1,0]],color='@campusSlate',wall='@campusBrick'}={}){
  const f=frame(p,axis),v=[f.vx,f.vz],span=f.v1-f.v0;
  for(let j=1;j<profile.length;j++){
   const [ta,ha]=profile[j-1],[tb,hb]=profile[j],a=f.v0+ta*span,b=f.v0+tb*span;
   const part=clip(clip(p,v,a,true),v,b,false);if(part.length<3)continue;
   const height=q=>eave+rise*(ha+(hb-ha)*(q[0]*v[0]+q[1]*v[1]-a)/(b-a));
   const g=new THREE.ShapeGeometry(new THREE.Shape(part.map(q=>new THREE.Vector2(q[0],-q[1]))));g.rotateX(-Math.PI/2);
   const pos=g.attributes.position;for(let k=0;k<pos.count;k++)pos.setY(k,height([pos.getX(k),pos.getZ(k)]));g.computeVertexNormals();add(g,color);
   // Only original perimeter edges receive gable infill, never clipping seams.
   edges(p,e=>{const q0=e.point(0),q1=e.point(e.length),va=q0[0]*v[0]+q0[1]*v[1],vb=q1[0]*v[0]+q1[1]*v[1];
    let lo=0,hi=e.length;if(Math.abs(vb-va)<.0001){if(va<a-.001||va>b+.001)return;}else{
     const s=(a-va)/(vb-va)*e.length,t=(b-va)/(vb-va)*e.length;lo=Math.max(0,Math.min(s,t));hi=Math.min(e.length,Math.max(s,t));}
    if(hi-lo<.01)return;const h0=height(e.point(lo))-eave,h1=height(e.point(hi))-eave;
    if(Math.max(h0,h1)<.01)return;
    // face local X is parallel or antiparallel to edge according to winding.
    const direction=Math.cos(e.normal)*Math.sin(e.angle)-Math.sin(e.normal)*Math.cos(e.angle);
    // Flush with the source wall plane. An outward offset leaves a bright open
    // ledge under the gable; a 2cm overlap seals float-precision edge cracks.
    face(e,(lo+hi)/2,eave,[[direction*(lo-hi)/2,-.02],[direction*(hi-lo)/2,-.02],[direction*(hi-lo)/2,h1],[direction*(lo-hi)/2,h0]],wall,0);
   });
  }
  return f;
 }
 function window(e,u,y,w,h,{historic=false,trim=TRIM,offset=.12,grid=false}={}){
  e.block(u,y,w+.16,h+.16,.09,DARK,offset);
  e.block(u,y,w,h,.08,'@campusGlass',offset+.045);
  for(const side of [-1,1]){e.block(u+side*w/2,y,.075,h+.12,.14,trim,offset+.1);e.block(u,y+side*h/2,w+.13,.075,.14,trim,offset+.1);}
  e.block(u,y,.055,h,.15,trim,offset+.12);
  if(historic||grid)for(const t of [-.24,.22])e.block(u,y+h*t,w,.05,.15,trim,offset+.12);
  if(historic){e.block(u,y-h/2-.12,w+.3,.17,.38,TRIM,offset+.15);e.block(u,y+h/2+.12,w+.25,.2,.19,TRIM,offset+.1);}
 }
 function stonework(p,h){polygon(p,.12,h,'@campusBrownstone');}
 function label(e,text,y,width){const q=e.point(e.length/2,.38);sign(text,q[0],y,q[1],width,e.normal,'#706052');}
 function cupola(x,z,y,w,rot=0){
  box(x,y+.22,z,w+.65,.44,w+.65,TRIM,rot);box(x,y+1.65,z,w,2.85,w,'#eee7d4',rot);
  for(let side=0;side<4;side++){const a=rot+side*Math.PI/2,dx=Math.sin(a),dz=Math.cos(a);box(x+dx*(w/2+.03),y+1.7,z+dz*(w/2+.03),w*.53,1.8,.08,DARK,a);
   for(let k=0;k<6;k++)box(x+dx*(w/2+.09),y+1.05+k*.24,z+dz*(w/2+.09),w*.56,.075,.1,TRIM,a);}
  box(x,y+3.15,z,w+.5,.32,w+.5,TRIM,rot);
  const cap=new THREE.SphereGeometry(w*.66,16,7,0,Math.PI*2,0,Math.PI/2);cap.scale(1,.75,1);cap.translate(x,y+3.32,z);add(cap,ROOF);
  box(x,y+5.3,z,.09,1.1,.09,'#8f8061');box(x+.35,y+5.65,z,.8,.06,.06,'#8f8061');
 }
 function oldQueens(b){
  const p=ring(b.points),h=12.5;stonework(p,h);const f=roof(p,h,2.3,{wall:'#806b5b'});
  edges(p,(e,i)=>{for(const [y,hh,d]of [[.65,.4,.22],[3.65,.16,.18],[12.15,.18,.45],[12.5,.22,.65]])e.block(e.length/2,y,e.length+.12,hh,d,'@campusLimestone',.18);
   if(e.length<4)return;const n=i===14?7:Math.floor(e.length/3.5);for(let k=0;k<n;k++){
    const u=(k+.5)*e.length/n;for(const [y,wh]of [[2.1,1.7],[5.8,2.6],[9.65,2.45]])if(!(i===14&&k===3&&y===2.1))window(e,u,y,1.25,wh,{historic:true});
    if(e.length>10&&!(i===14&&k===3))for(const side of [-1,1]){e.block(u+side*.9,2.1,.36,1.8,.14,'#d9d5c4',.15);for(let y=1.35;y<2.9;y+=.19)e.block(u+side*.9,y,.3,.035,.16,'#babbaa',.21);}
   }
  });
  // South-facing central block: pilasters and pediment seen in official photo.
  const front=edge(p,14),u=front.length/2;
  for(const k of [-5.3,-1.75,1.75,5.3]){front.block(u+k,8,.38,8.4,.42,'@campusBrownstone',.25);front.block(u+k,11.98,.62,.3,.52,'@campusLimestone',.3);}
  face(front,u,h,[[-6.3,0],[0,2.9],[6.3,0]],'@campusBrownstone',.3);
  front.block(u,h,13,.24,.65,'@campusLimestone',.3);
  beam(front,u,h,[-6.3,0],[0,2.9],.18,.4,'@campusLimestone',.43);beam(front,u,h,[0,2.9],[6.3,0],.18,.4,'@campusLimestone',.43);
  const q=front.point(u,.4),disc=new THREE.CircleGeometry(.55,24);disc.rotateY(front.normal);disc.translate(q[0],h+1.1,q[1]);add(disc,DARK);
  const rim=new THREE.TorusGeometry(.58,.09,5,24);rim.rotateY(front.normal);rim.translate(q[0],h+1.1,q[1]);add(rim,TRIM);
  const arch=new THREE.Shape();arch.moveTo(-1.18,.12);arch.lineTo(1.18,.12);arch.lineTo(1.18,2.2);arch.absarc(0,2.2,1.18,0,Math.PI,false);arch.lineTo(-1.18,.12);
  const opening=new THREE.Path();opening.moveTo(-.94,.12);opening.lineTo(.94,.12);opening.lineTo(.94,2.2);opening.absarc(0,2.2,.94,0,Math.PI,false);opening.lineTo(-.94,.12);arch.holes.push(opening);
  shaped(front,u,0,arch,'@campusBrownstone',.35,.22);
  const door=new THREE.Shape();door.moveTo(-.94,.12);door.lineTo(.94,.12);door.lineTo(.94,2.2);door.absarc(0,2.2,.94,0,Math.PI,false);door.lineTo(-.94,.12);shaped(front,u,0,door,'#302f29',.31,.03);
  doorPanels(front,u,.15,1.85,2.04,.38);front.block(u,.16,2.8,.12,.8,'@campusLimestone',.5);
  cupola(f.center[0],f.center[1],15.1,2.5,f.angle);
  for(const t of [-.36,.36]){const x=f.center[0]+f.ux*(f.u1-f.u0)*t,z=f.center[1]+f.uz*(f.u1-f.u0)*t;box(x,14.6,z,1.1,3,1.05,'@campusBrick',f.angle);}
 }
 function lancet(w,h){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h*.61);s.quadraticCurveTo(w/2,h*.84,0,h);s.quadraticCurveTo(-w/2,h*.84,-w/2,h*.61);s.closePath();return s;}
 function pointed(e,u,base,w,h,offset=.16,{door=false,ornate=false}={}){
  shaped(e,u,base,lancet(w,h),door?'#302d27':'@campusGlass',offset,.025);
  const band=lancet(w+.35,h+.24),hole=lancet(w,h);band.holes.push(new THREE.Path(hole.getPoints(12).map(v=>new THREE.Vector2(v.x,v.y+.08))));shaped(e,u,base,band,'@campusBrownstone',offset+.06,.18);
  if(door){doorPanels(e,u,base+.08,w*.92,h*.56,offset+.07);return;}
  for(let y=.7;y<h*.62;y+=.62)e.block(u,base+y,w*.94,.045,.07,'#8d8973',offset+.115);
  if(ornate){
   const colors=['#757f78','#7e8d8a','#91846c','#667f84'];
   // Original subdued stained-glass diamond pattern; no photographic artwork.
   for(let row=0;row<Math.floor(h*.6/.45);row++)for(let col=0;col<Math.floor(w/.5)-1;col++){
    const x=-w/2+.5+col*.5+(row%2)*.12,y=.3+row*.45;
    face(e,u,base,[[x,y+.21],[x+.2,y],[x,y-.21],[x-.2,y]],colors[(row*3+col)%colors.length],offset+.04);
   }
  }else e.block(u,base+h*.36,.06,h*.7,.07,'#8d8973',offset+.115);
 }
 function chapel(b){
  const p=ring(b.points),h=8.8,main=p.slice(1,8),porch=[p[0],p[1],p[7],p[8]];
  stonework(main,h);stonework(porch,5.8);polygon(porch,5.94,0,'@campusSlate');
  const f=roof(main,h,1,{profile:[[0,0],[.22,2],[.78,2],[1,0]],wall:'@campusBrownstone'});
  const span=f.v1-f.v0,nave=clip(clip(main,[f.vx,f.vz],f.v0+span*.22,true),[f.vx,f.vz],f.v0+span*.78,false);
  polygon(nave,h,3.4,'@campusBrownstone');roof(nave,12.2,4.7,{wall:'@campusBrownstone'});
  edges(nave,e=>{if(e.length<15)return;const n=Math.floor(e.length/3.3);for(let k=0;k<n;k++)window(e,(k+.5)*e.length/n,11.45,1.15,1.2,{trim:'#6e776d'});});
  edges(main,(e,i)=>{e.block(e.length/2,.6,e.length,.6,.32,'@campusBrownstone',.13);e.block(e.length/2,h-.15,e.length,.23,.4,'@campusBrownstone',.14);
   if(i===0||i===5)pointed(e,e.length/2,1.8,1.2,4.4,.18,{ornate:true});
   if(e.length<8)return;const n=Math.floor(e.length/5);for(let k=0;k<n;k++){const u=(k+.5)*e.length/n;pointed(e,u,2.1,1.45,4.5);}
   for(let k=0;k<=n;k++){const u=.45+(e.length-.9)*k/n;e.block(u,3.9,.72,7.6,.8,'#8d7865',.36);e.block(u,1.1,1.05,.35,1.05,'#b5a18a',.48);e.block(u,5.8,.9,.24,1,'#b5a18a',.4);}
  });
  // Front gable follows the source southern porch, with a tall traceried window.
  const front=edge(p,8),back=edge(main,6),mid=front.length/2;
  pointed(back,back.length/2,6.6,4.05,6.1,.2,{ornate:true});
  for(const [du,w,hh]of [[-2.5,1.35,3.9],[0,2.05,4.45],[2.5,1.35,3.9]])pointed(front,mid+du,.25,w,hh,.22,{door:true});
  for(const du of [-3.7,-1.45,1.45,3.7])front.block(mid+du,2.95,.35,5.5,.4,'@campusBrownstone',.32);
  front.block(mid,5.75,front.length+.15,.28,.5,'@campusBrownstone',.28);
  face(front,mid,4.15,[[-1.5,0],[0,2.35],[1.5,0]],'@campusBrownstone',.16);
  beam(front,mid,4.15,[-1.5,0],[0,2.35],.16,.23,'@campusBrownstone',.67);beam(front,mid,4.15,[0,2.35],[1.5,0],.16,.23,'@campusBrownstone',.67);
  // Small trefoil and open parapet motifs visible in Rutgers' front photograph.
  for(const [dx,dy]of [[-.18,0],[.18,0],[0,.28]]){const q=front.point(mid,.73),g=new THREE.TorusGeometry(.23,.045,5,16);g.rotateY(front.normal);g.translate(q[0]+Math.cos(front.normal)*dx,5.25+dy,q[1]-Math.sin(front.normal)*dx);add(g,'@campusLimestone');}
  for(const du of [-3,-2.4,2.4,3])pointed(front,mid+du,5.28,.36,.42,.31);
  front.block(mid,.18,3.3,.13,.8,'@campusLimestone',.46);
  // A restrained roof finial, not a fabricated church steeple.
  const q=front.point(front.length/2,-2.5);box(q[0],16.5,q[1],.13,1.2,.13,'#8e8d76');box(q[0],16.75,q[1],.6,.1,.13,'#8e8d76');
  return f;
 }
 function alexander(b){return refineAlexander(b,{box,polygon,sign,add,edge,window,circles});}
 function studentCenter(b){
  // Wider official Rutgers photographs supersede the former entrance crop:
  // a tall overhanging main block, deeply recessed entry and lower metal-roof
  // south pavilion are distinct volumes. Panera occupies the southern frontage;
  // the Atrium dining venue is inside the Student Center, not a separate building. Source XY outline stays fixed; heights,
  // internal split, piers and opening widths remain authored estimates.
  const p=ring(b.points),h=12.2,masonry='@studentCenterBrick';
  const origin=p[43],end=p[54],length=Math.hypot(end[0]-origin[0],end[1]-origin[1]),
   tangent=[(end[0]-origin[0])/length,(end[1]-origin[1])/length],normal=[tangent[1],-tangent[0]],
   originU=origin[0]*tangent[0]+origin[1]*tangent[1],originV=origin[0]*normal[0]+origin[1]*normal[1],
   at=(u,v)=>[origin[0]+tangent[0]*u+normal[0]*v,origin[1]+tangent[1]*u+normal[1]*v];
  const main=clip(p,tangent,originU+length,false),southWing=clip(p,tangent,originU+length,true),
   front=edge([origin,end,at(length,-12),at(0,-12)],0),recess=6,soffit=6.35,passageU=22.88,passageHalf=2;
  b.studentCenterFront={origin:[...origin],end:[...end],tangent,normal,length,entryU:7.9,passageU};
  // Recessed ground floor plus mapped source passage 972908904: do not leave
  // an invisible solid building collision underneath the visible overhang.
  const behind=clip(main,normal,originV-recess,false),ground=[
   clip(behind,tangent,originU+passageU-passageHalf,false),
   clip(behind,tangent,originU+passageU+passageHalf,true)
  ].filter(q=>q.length>=3);
  for(const part of ground)polygon(part,.12,soffit-.12,masonry);
  polygon(main,soffit,h-soffit,masonry);polygon(main,h+.125,0,ROOF);
  polygon(southWing,.12,4.18,masonry);
  const pierPolys=[];
  for(const u of [.9,15.8,length-.9]){
   const q=[at(u-.8,-.1),at(u+.8,-.1),at(u+.8,-1.7),at(u-.8,-1.7)];
   pierPolys.push(q);polygon(q,.12,soffit-.12,masonry);
   front.block(u,.4,1.65,.55,1.64,'#8f8879',-.9);
  }
  b.groundFootprints=[...ground,southWing,...pierPolys];
  // Warm concrete coffer grid beneath the deep public edge. Keep it entirely
  // overhead and leave the two ground bays and through-passage open.
  front.block(length/2,soffit-.04,length,.16,recess,'#a9a58f',-recess/2);
  for(let u=.8;u<length;u+=1.75)front.block(u,soffit-.19,.13,.22,recess,'#c7c2ab',-recess/2);
  for(let v=-.12;v>-recess;v-=1.45)front.block(length/2,soffit-.19,length,.22,.14,'#c7c2ab',v);
  // Pale continuous roof fascia and upper-floor band, with narrow slit windows
  // grouped in singles/pairs. This replaces the invented three identical rows.
  edges(main,(e,i)=>{
   e.block(e.length/2,h-.28,e.length,.85,.18,'@campusLimestone',.10);
   e.block(e.length/2,h+.2,e.length+.04,.13,.34,'#a5a79a',.035);
   if(e.length<5)return;
   const a=e.point(0),c=e.point(e.length),onFront=Math.abs(a[0]*normal[0]+a[1]*normal[1]-originV)<.13&&Math.abs(c[0]*normal[0]+c[1]*normal[1]-originV)<.13;
   if(onFront)return;
   // Rear public references show large blank masonry panels and projecting
   // brick piers. Exact service openings remain unverified, so no fake ground
   // floor ribbon of windows is applied to the Lot 30 walls.
   for(let u=2.6;u<e.length-1;u+=7.3)e.block(u,h/2,.28,h-.8,.24,masonry,.13);
   if(e.length>12&&i<4)for(let u=3;u<e.length-2;u+=6.3){
    e.block(u,8.5,.55,4.6,.08,'@studentCenterGlass',.11);
    e.block(u,8.5,.045,4.6,.10,'#414a43',.17);
   }
  });
  front.block(length/2,soffit+.25,length,.72,.33,'@campusLimestone',.14);
  for(const offset of [0,15.8])for(const du of [3.15,3.95,7.5,11.15,11.95]){
   const u=offset+du;if(u>length-1.8)continue;
   front.block(u,9.15,.66,4.36,.10,'#353c36',.13);
   front.block(u,9.15,.49,4.25,.06,'@studentCenterGlass',.20);
   for(const y of [7.64,9.43,11.25])front.block(u,y,.57,.065,.12,'#424940',.25);
  }
  // Main entrance belongs behind the northern overhang bay, not on the low
  // southWing's outer east wall (the former hard-coded source edge 59).
  const entryOrigin=at(0,-recess),entryEnd=at(length,-recess),entry=edge([entryOrigin,entryEnd,at(length,-recess-2),at(0,-recess-2)],0),
   u=7.9,w=10.7,base=.16,top=3.65,frameColor='#343b37',silver='#a4aaa3';
  entry.block(u,(base+top)/2,w+.16,top-base,.16,'#2e3836',.095);
  const panes=8,bay=w/panes;
  for(let i=0;i<panes;i++){
   const at=u-w/2+(i+.5)*bay;
   entry.block(at,(base+top)/2,bay-.075,top-base-.07,.05,'@studentCenterGlass',.2);
  }
  for(let i=0;i<=panes;i++)entry.block(u-w/2+i*bay,(base+top)/2,.07,top-base+.08,.17,frameColor,.285);
  for(const y of [base,2.37,top])entry.block(u,y,w+.1,.075,.2,frameColor,.29);
  for(const side of [-1,1]){
   entry.block(u+side*(w/2+.18),(base+top)/2,.28,top-base+.18,.46,masonry,.19);
   // Two glazed double-door groups beneath the full-width transom.
   const center=u+side*w*.25;
   for(const leaf of [-1,1]){
    const at=center+leaf*bay*.51,dw=bay*.94;
    for(const jamb of [-1,1])entry.block(at+jamb*dw/2,1.265,.065,2.19,.1,silver,.385);
    for(const y of [.2,2.33])entry.block(at,y,dw+.06,.075,.11,silver,.385);
    entry.block(at,.37,dw-.05,.26,.06,'#69746e',.37);
    entry.block(at-leaf*dw*.3,1.26,.035,.42,.1,silver,.46);
   }
  }
  // The source fascia uses red mixed-case letters on pale stone; the original
  // game lettering is drawn at runtime, not extracted from the reference photo.
  entry.block(u,4.07,w+.3,.72,.38,'@campusLimestone',.19);
  entry.block(u,3.68,w+.34,.055,.44,frameColor,.24);
  const q=entry.point(u,.395);sign('College Avenue Student Center',q[0],4.07,q[1],w*.92,entry.normal,null,'Arial','#a23f46');
  entry.block(u,.135,w+.42,.06,.75,'#b8b2a2',.31);
  // The separately visible low southWing has a pale standing-seam hip-like roof
  // and small raised glazed lantern. A clipped four-plane cap keeps all eaves
  // on the source outline; proportions are original photo-informed estimates.
  const af=frame(southWing,[origin,end]),cx=(af.u0+af.u1)/2,cz=(af.v0+af.v1)/2,
   ru=(af.u1-af.u0)/2,rv=(af.v1-af.v0)/2,roofHeight=q=>4.38+2.05*Math.max(0,1-Math.max(Math.abs((q[0]*af.ux+q[1]*af.uz-cx)/ru),Math.abs((q[0]*af.vx+q[1]*af.vz-cz)/rv)));
  // Split at the four diagonal plane boundaries before triangulation.
  for(const su of [-1,1])for(const sv of [-1,1]){
   let part=clip(clip(southWing,[af.ux,af.uz],cx,su>0),[af.vx,af.vz],cz,sv>0);
   const diagonal=[su*af.ux/ru-sv*af.vx/rv,su*af.uz/ru-sv*af.vz/rv],d=su*cx/ru-sv*cz/rv;
   for(const above of [true,false]){const facet=clip(part,diagonal,d,above);if(facet.length<3)continue;
    const g=new THREE.ShapeGeometry(new THREE.Shape(facet.map(q=>new THREE.Vector2(q[0],-q[1]))));g.rotateX(-Math.PI/2);const pos=g.attributes.position;
    for(let k=0;k<pos.count;k++)pos.setY(k,roofHeight([pos.getX(k),pos.getZ(k)]));g.computeVertexNormals();add(g,'#b9c3b7');
   }
  }
  edges(southWing,e=>{e.block(e.length/2,4.3,e.length,.20,.24,'#d1cfba',.08);if(e.length>5){
   const a=e.point(0),c=e.point(e.length);if(isPaneraFacade(a,c,p))return;if(Math.abs(a[0]*tangent[0]+a[1]*tangent[1]-originU-length)<.1&&Math.abs(c[0]*tangent[0]+c[1]*tangent[1]-originU-length)<.1)return;
   const n=Math.max(1,Math.floor(e.length/2.8));for(let k=0;k<n;k++)window(e,(k+.5)*e.length/n,2.15,Math.min(2.1,e.length/n-.45),3.2,{trim:'#526057',offset:.1});
  }});
  // Fine standing seams on the pale pavilion roof, clipped to its source ring.
  for(let u=af.u0+.8;u<af.u1-.4;u+=1.45){
   let run=[];
   const flush=()=>{if(run.length>1)add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(run),Math.max(2,run.length),.022,3,false),'#c8cec1');run=[];};
   for(let v=af.v0;v<=af.v1;v+=.45){const q=[af.ux*u+af.vx*v,af.uz*u+af.vz*v];if(inside(...q,southWing))run.push(new THREE.Vector3(q[0],roofHeight(q)+.035,q[1]));else flush();}flush();
  }
  b.paneraFrontage=addPaneraFrontage(p,{box,polygon,sign,add,circles});
  const center=af.center;box(center[0],6.40,center[1],3.7,.32,3.7,'#e1dec9',af.angle);
  const lantern=new THREE.ConeGeometry(2.5,1.35,4);lantern.rotateY(Math.PI/4+af.angle);lantern.translate(center[0],7.08,center[1]);add(lantern,'@studentCenterGlass');
 }
 function gym(b){return refineGym(b,{box,polygon,add,edge,ring,face,beam,window,doorPanels,roofFacetGeometry});}
 function honors(b){
  const p=ring(b.points),h=15.5;
  // This building is cut into a hillside. A basement shell follows the same
  // source outline down to the lower Seminary/George frontage; terrain is not
  // raised to conceal it. Main-floor datum is supplied by the shared world.
  polygon(p,-6.2,6.32,'@campusRedstone');polygon(p,.12,h,'@campusBrick');
  const entranceBase=Number.isFinite(b.honorsEntranceBase)?b.honorsEntranceBase:-3.4;
  const extraFootprints=[];
  // Large coursed red/tan stone panels distinguish exposed foundations from
  // the small warm brick above. Deterministic variation, no imported pixels.
  function stonePanels(e,from,to,low,high,offset=.16){
   const tones=['#a97d72','#bd9582','#b18a78','#8f7169','#c1a18a'];
   for(let row=0,y=low;y<high-.02;row++,y+=.62){
    let u=from-(row%2)*.72,index=0;
    while(u<to){const span=1.3+((row*3+index*7)%5)*.25,a=Math.max(from,u),c=Math.min(to,u+span),top=Math.min(high,y+.62);
     if(c>a)e.block((a+c)/2,(y+top)/2,c-a-.025,top-y-.025,.055,tones[(row*7+index*3)%tones.length],offset);
     u+=span;index++;
    }
   }
  }
  function curtain(e,u,low,high,w,offset=.3){
   e.block(u,(low+high)/2,w,high-low,.12,'@campusGlass',offset);
   for(let k=0;k<=4;k++)e.block(u-w/2+w*k/4,(low+high)/2,.065,high-low,.17,'#555d5b',offset+.08);
   for(let y=low;y<=high;y+=1.65)e.block(u,y,w,.065,.18,'#555d5b',offset+.09);
   for(let y=low+3.3;y<high;y+=3.6)e.block(u,y,w,.32,.24,'#aab0a8',offset+.1);
  }
  function projection(e,u,width,depth,base,top){
   const q=[e.point(u-width/2,0),e.point(u+width/2,0),e.point(u+width/2,depth),e.point(u-width/2,depth)];
   polygon(q,base,top-base,'#4c5755');extraFootprints.push(q);return q;
  }
  const wings=[[...p.slice(0,8),...p.slice(18,22)],[...p.slice(7,11),...p.slice(15,19)],p.slice(10,16)];
  const roofStudy=planHonorsRoof(p);
  for(const facet of roofStudy.facets)add(roofFacetGeometry(facet),facet.kind==='gable'?'@campusBrick':'@campusSlate');
  edges(p,(e,i)=>{
   stonePanels(e,0,e.length,-6.2,.62);
   e.block(e.length/2,.7,e.length,.12,.25,'#b6a48c',.14);
   // Narrow red accent courses and deep pale soffit/gutter edges observed in
   // the contractor detail photographs keep the wall and roof scales distinct.
   for(const y of [3.98,7.58,11.18])e.block(e.length/2,y,e.length,.055,.07,'#9a594c',.085);
   e.block(e.length/2,15.37,e.length+.2,.13,1.05,'#bdb7a6',.37);
   e.block(e.length/2,15.57,e.length+.3,.15,.16,'#aeb1a4',.92);
   e.block(e.length/2,h-.1,e.length,.38,.7,TRIM,.25);
   if(e.length<4)return;
   if(i===11){
    // End bay below replaces generic room windows on this narrow gabled face.
    e.block(e.length/2,17.2,1.05,1.75,.12,'#4d5954',.16);
    for(let y=16.45;y<18.05;y+=.14)e.block(e.length/2,y,1.03,.035,.15,'#788078',.24);
    return;
   }
   const n=Math.max(1,Math.floor(e.length/3.9));
   for(let k=0;k<n;k++){
    const u=(k+.5)*e.length/n;
    // Dark paired openings and restrained pale sill lintels follow the
    // courtyard photograph rather than thick identical pale window borders.
    for(let floor=0;floor<4;floor++){
     const y=2.2+floor*3.6;
     window(e,u,y,1.75,floor?2.25:3.3,{trim:'#454b47'});
     if(floor)e.block(u,y-1.24,2.05,.12,.26,'#bdb49e',.19);
    }
    if(i===10)window(e,u,-2.05,1.75,2.75,{trim:'#454b47'});
    // A small proportion of white-metal vertical bay stacks breaks repetition.
    if(k%5===2&&e.length>16){
     e.block(u,9.3,2.13,10.8,.17,'@campusMetal',.14);
     for(let floor=1;floor<4;floor++)window(e,u,2.2+floor*3.6,1.72,2.3,{trim:'#454b47',offset:.25});
    }
    if(e.length>14&&![11,13].includes(i)){
     e.block(u,16.68,2.45,2.45,2.2,'@campusSlate',-.65);
     window(e,u,16.68,1.85,1.85,{trim:'#b8bcb3',offset:.55});
     e.block(u,17.94,2.73,.16,2.7,ROOF,-.48);
     e.block(u,17.82,2.7,.08,2.62,'#c5c2b2',-.46);
     for(const side of [-1,1])e.block(u+side*1.13,16.68,.13,2.4,.2,'#c3c2b6',.59);
    }
    if(k%4===0&&u>1){
     e.block(u-.98,7.7,.09,15.25,.1,'#a7aa9e',.29);
     for(const y of [1.6,5.2,8.8,12.4])e.block(u-.98,y,.17,.065,.15,'#777f74',.33);
    }
   }
  });
  // South end entrance: a tall projecting glazed bay above a sidewalk door,
  // not a flight of steps leading directly into that door. The separate mapped
  // stairs stay west of this bay and are built by the shared walking-surface pass.
  // Source edge 11 faces southwest toward Seminary Place. Edge 12 is the
  // perpendicular notch return, so it must not carry the front entrance bay.
  const south=edge(p,11),su=south.length/2,bayWidth=Math.min(5.05,south.length-.4),bayDepth=1.25;
  const bay=projection(south,su,bayWidth,bayDepth,entranceBase,14.65);
  for(const i of [1,2,3]){
   const f=edge(bay,i);curtain(f,f.length/2,entranceBase+3.15,14.6,f.length-.08,.08);
   stonePanels(f,0,f.length,entranceBase,entranceBase+3.05,.12);
  }
  const front=edge(bay,2),doorU=front.length*.53;
  window(front,doorU,entranceBase+1.46,2.25,2.9,{trim:'#555e57',offset:.24});
  for(const du of [-.13,.13])front.block(doorU+du,entranceBase+1.35,.045,.62,.07,'#c5c7b8',.42);
  front.block(front.length/2,entranceBase+3.22,front.length+.6,.18,1.7,'#bcc0b5',.55);
  front.block(front.length/2,14.76,front.length+.68,.22,2.2,'#b4b9b0',.46);
  const entrance=front.point(doorU,.34),plaque=front.point(front.length-.5,.24);
  sign('5  SEMINARY PLACE',plaque[0],entranceBase+2.13,plaque[1],1.5,front.normal,'#a7353b','Arial','#eee9da');
  b.honorsEntrance={x:entrance[0],z:entrance[1],relativeHeight:entranceBase,source:'island-9; source end face; dimensional interpretation'};
  // George/Seminary corner: low occupied stone terrace wraps the corner,
  // with articulated parapets and dark railings. Projection depth is estimated.
  const terraceFaces=[];
  for(const [idx,from,to] of [[9,Math.max(0,edge(p,9).length-9),edge(p,9).length],[10,0,17]]){
   const f=edge(p,idx),u=(from+to)/2,w=to-from,depth=2.5;
   const q=projection(f,u,w,depth,-6.2,1.0);
   polygon(q,1.0,.13,'@campusLimestone');
   const outside=edge(q,2);stonePanels(outside,0,outside.length,-6.2,1.32,.08);
   outside.block(outside.length/2,1.38,outside.length+.12,.17,.42,'#c9b89b',.12);
   // Railings leave the center visually open above the stone base.
   for(let u=.35;u<outside.length;u+=.23)outside.block(u,1.94,.035,1.02,.045,'#3d4c43',-.1);
   outside.block(outside.length/2,2.47,outside.length,.06,.08,'#3d4c43',-.1);
   terraceFaces.push(outside);
  }
  const terraceCorner=[p[10],edge(p,9).point(edge(p,9).length,2.5),edge(p,10).point(0,2.5)];
  polygon(terraceCorner,-6.2,7.33,'@campusRedstone');extraFootprints.push(terraceCorner);
  polygon(terraceCorner,1.13,0,'@campusLimestone');
  const cornerFace=edge(terraceCorner,1);stonePanels(cornerFace,0,cornerFace.length,-6.2,1.32,.08);
  cornerFace.block(cornerFace.length/2,1.38,cornerFace.length,.17,.42,'#c9b89b',.12);
  for(const [i,text,width] of [[0,'HONORS COLLEGE',5.1],[1,'RUTGERS UNIVERSITY',10.8]]){
   const f=terraceFaces[i],q=f.point(f.length/2,.18);sign(text,q[0],-.7,q[1],Math.min(width,f.length-.5),f.normal,'#d3d7c9','Georgia','#3c5149');
  }
  // Multi-storey faceted glass elbow beside the courtyard tower. Its polygon
  // is authored; it is included in collision rather than a walk-through prop.
  const e16=edge(p,16),e17=edge(p,17),near=e16.point(e16.length-2.8),far=e17.point(2.8),tip=[p[17][0]-2.7,p[17][1]+1.5];
  const elbow=[near,p[17],far,[far[0]-1.45,far[1]+1.1],tip,[near[0]-1.5,near[1]+.6]];
  polygon(elbow,.12,1.1,'@campusRedstone');extraFootprints.push(elbow);
  polygon(elbow,1.22,15.45,'#4d5954');
  for(const i of [2,3,4,5]){const f=edge(elbow,i);curtain(f,f.length/2,1.3,16.65,Math.max(.12,f.length-.1),.08);}
  polygon(elbow,16.7,.58,'@campusRedstone');polygon(elbow,17.29,.1,'#b7ad97');
  b.groundFootprints=[p,...extraFootprints];
  b.honorsStudy={references:'section-01 honors multi-view audit',entrance:'south end glass bay at sidewalk datum',terrace:'red/tan stone corner volume; interpreted depth',dimensions:'photo-informed estimates; clock total and face orientation unresolved'};
  // A source path reaches the courtyard elbow at p16. Its street-level entry
  // remains a separate lower level; no guessed exterior stairs are added here.
  const court=edge(p,15),u=court.length-.2,q=court.point(u,.46);
  court.block(u,2,3.6,4,.22,'@campusMetal',.25);
  window(court,u,1.85,3.25,3.55,{trim:'#454b47',offset:.4});
  sign('HONORS COLLEGE',q[0],4.45,q[1],7,court.normal,null);
  // Architect's northwest tower photograph shows at least two adjacent clock faces,
  // wide brick piers, pale bands and tall gray infill with chevron relief.
  // Keep the source courtyard elbow location; dimensions remain estimates.
  const a=p[17],c=p[7],x=a[0]*.65+c[0]*.35,z=a[1]*.65+c[1]*.35;
  const rot=frame(wings[1]).angle,w=6.8;
  box(x,20.4,z,w,12.1,w,'@campusBrick',rot);
  const faces=Array.from({length:4},(_,side)=>{const angle=rot+side*Math.PI/2;return {angle,dx:Math.sin(angle),dz:Math.cos(angle)};});
  const clockFaces=new Set(faces.map((f,i)=>({i,v:f.dx+f.dz})).sort((a,b)=>a.v-b.v).slice(0,2).map(f=>f.i));
  for(let side=0;side<4;side++){
   const {angle,dx,dz}=faces[side],tx=Math.cos(angle),tz=-Math.sin(angle),front=w/2+.08;
   const at=(u,y,width,height,depth,color,d=front)=>box(x+dx*d+tx*u,y,z+dz*d+tz*u,width,height,depth,color,angle);
   at(0,20.8,2.9,10.8,.16,'@campusMetal');
   for(const u of [-2.13,2.13]){at(u,21,1.2,11.7,.45,'@campusBrick');at(u,26.92,1.24,.12,.52,TRIM);}
   for(const y of [18.8,23.75])at(0,y,w,.12,.16,'#b8aa91',front+.25);
   if(clockFaces.has(side)){
    for(let y=18.5;y<22;y+=.16)at(0,y,2.65,.055,.21,'#525a55',front+.14);
    for(const y of [24.15,24.55,24.95,25.35,25.75]){
     for(const side of [-1,1]){
      const g=new THREE.BoxGeometry(1.35,.045,.045);g.rotateZ(side*.36);g.translate(side*.63,y,front+.22);g.rotateY(angle);g.translate(x,0,z);add(g,'#5a605a');
     }
    }
    const disc=new THREE.CircleGeometry(.99,40);disc.rotateY(angle);disc.translate(x+dx*(front+.25),22.8,z+dz*(front+.25));add(disc,'#e9e4d3');
    for(let k=0;k<12;k++){const t=k*Math.PI/6,uu=Math.sin(t)*.82,yy=22.8+Math.cos(t)*.82;at(uu,yy,.045,k%3===0?.2:.12,.035,DARK,front+.29);}
    at(0,23.07,.055,.6,.04,DARK,front+.31);at(.22,22.8,.49,.055,.04,DARK,front+.32);
   }
  }
  box(x,26.6,z,w+.18,.2,w+.18,TRIM,rot);
 }
 const builders={oldQueens,kirkpatrick:chapel,alexander,studentCenter,gym,honorsCollege:honors};
 return {build(b){const key=b.campusStyle||b.landmarkStyle||IDS[b.id];if(!builders[key])return false;builders[key](b);return true;}};
}
