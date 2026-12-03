import * as THREE from 'three';
import {createQueensDetailTools} from './queens-detail-utils.js';

// Section07: original exterior work from inspected Rutgers gallery/FCA views and
// the May2026 longside photograph. Source XY stays fixed; dimensions are estimates.
// FCA compass captions disagree with mapped orientation: use source frame edges.
export function buildGeology(b,plan,api){
 const {polygon,add,sign}=api;
 const {edge,stone,brown,glass,slate,face,panel,beam,roof,arch,cornice}=createQueensDetailTools(api);
 const p=plan.frame,h=plan.volumes[0].height,trim='#424b43',cap='#706457',copper='@campusCopper';
 polygon(plan.sourceOutline,.04,.28,stone);
 polygon(plan.volumes[0].points,.12,h,stone);
 roof(plan.roofFacets);cornice(p,h,cap);
 const opening=(e,u,base,w,height,{rise=.22,offset=.18,door=false,basement=false}={})=>{
  // Shallow segmental head, distinct from the museum's semicircular upper arches.
  const spring=base+height-rise,s=new THREE.Shape();
  s.moveTo(-w/2,base);s.lineTo(w/2,base);s.lineTo(w/2,spring);
  s.quadraticCurveTo(0,spring+rise*2,-w/2,spring);s.closePath();
  const q=e.point(u,offset),g=new THREE.ShapeGeometry(s,12);g.rotateY(e.normal);g.translate(q[0],0,q[1]);g.userData.geologyOpening=basement?'basement-segmental':'lower-segmental';add(g,door?'#363830':glass);
  for(const side of [-1,1])e.block(u+side*w/2,(base+spring)/2,.075,spring-base,.16,trim,offset+.06);
  const pts=[];for(let k=0;k<=16;k++){const t=k/16;pts.push(new THREE.Vector3(-w/2+w*t,spring+4*rise*t*(1-t),0));}
  const rim=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),12,.055,4,false);rim.rotateY(e.normal);rim.translate(q[0],0,q[1]);add(rim,trim);
  e.block(u,base-.13,w+.27,.15,.3,brown,offset+.02);
  if(door){
   for(const du of [-w*.22,w*.22]){panel(e,u+du,base+.18,w*.35,1.0,'#46483d',offset+.08);panel(e,u+du,base+1.35,w*.35,.85,'#46483d',offset+.08);}
   e.block(u,base+height-.65,w,.1,.16,trim,offset+.08);
  }else{
   e.block(u,(base+spring)/2,.05,spring-base,.12,trim,offset+.1);
   for(const t of basement?[.5]:[.25,.55,.8])e.block(u,base+(spring-base)*t,w,.055,.14,trim,offset+.09);
  }
 };
 for(let i=0;i<4;i++){
  const e=edge(p,i),n=i%2===0?9:3,spacing=e.length/n;
  // Isolated original stone patches break up broad uniform walls. The shared
  // redstone surface supplies the finer mortar, so these do not form a second grid.
  for(let row=0;row<16;row++)for(let k=0;k<n-1;k++){
   const seed=(row*37+k*17+i*43)%19;if(seed>7)continue;
   const u=(k+1)*spacing+(seed%3-.8)*.17,y=.55+row*.81,w=.45+(seed%5)*.16;
   e.block(u,y,w,.23+(seed%4)*.09,.025,['#92766b','#8c7269','#9b8274','#887367'][seed%4],.018);
  }
  for(const y of [1.7,6.75])e.block(e.length/2,y,e.length,.15,.22,brown,.1);
  e.block(e.length/2,h+.08,e.length+.32,.09,.42,copper,.12);
  for(let k=0;k<n;k++){
   const u=(k+.5)*spacing,isFront=i===3&&k===1,isSide=i===2&&k===4;
   if(!isFront&&!isSide){opening(e,u,.15,1.23,1.25,{rise:.16,basement:true});opening(e,u,2.3,1.58,3.5,{rise:.23});}
   arch(e,u,7.12,1.65,5.7,{frame:trim,band:.1});
   e.block(u,9.85,1.65,.26,.15,'#c2c1ad',.27);
   e.block(u,11.1,1.65,.07,.14,trim,.28);
  }
  // Broad corner quoins and drainpipes tie the tall facade down to the ground.
  for(const u of [.14,e.length-.14])e.block(u,7.2,.22,12.3,.2,stone,.08);
  if(i===0||i===2){e.block(e.length-.3,6.8,.08,12.6,.1,copper,.23);e.block(e.length-.3,.8,.22,.15,.2,copper,.25);}
 }
 // All four photographed elevations have centered wall dormers/parapets. Keep
 // their ends below18m and subordinate to the principal three-arch front crown.
 for(let i=0;i<4;i++){
  const e=edge(p,i),mid=e.length/2,w=i===3?6.7:6.1,base=h-.12,rise=i===3?2.52:1.92;
  const outline=[e.point(mid-w/2,0),e.point(mid+w/2,0),e.point(mid+w/2,-1.28),e.point(mid-w/2,-1.28)];
  polygon(outline,base,rise,stone);polygon(outline,base+rise+.015,0,slate);
  for(const d of [-1.9,0,1.9])arch(e,mid+d,base+.25,.87,d===0?rise-.4:rise-.65,{frame:trim,offset:.18,band:.07});
  for(const side of [-1,1])e.block(mid+side*(w/2-.1),base+rise/2,.23,rise+.16,.24,stone,.1);
  const peak=base+rise+.65;
  face(e,mid,base+rise,[[-w/2,0],[0,.65],[w/2,0]],stone,.07);
  for(const side of [-1,1])beam(e,mid,base+rise,[side*w/2,0],[0,.65],.14,cap,.16);
  // Close the back and slope with actual nonzero-area surfaces.
  face(e,mid,base+rise,[[-w/2,0],[0,.65],[w/2,0]],stone,-1.28);
  const l=e.point(mid-w/2,.08),r=e.point(mid+w/2,.08),lb=e.point(mid-w/2,-1.34),rb=e.point(mid+w/2,-1.34),c=e.point(mid,.08),cb=e.point(mid,-1.34);
  roof([[[l[0],base+rise,l[1]],[c[0],peak,c[1]],[cb[0],peak,cb[1]],[lb[0],base+rise,lb[1]]],[[c[0],peak,c[1]],[r[0],base+rise,r[1]],[rb[0],base+rise,rb[1]],[cb[0],peak,cb[1]]]]);
  if(i===3&&sign){const q=e.point(mid,.24);sign('GEOLOGICAL HALL',q[0],h+.01,q[1],4.7,e.normal,null,'Georgia','#d9cbb4');}
 }
 const front=edge(p,3),a=b.points[1],z=b.points[6],center=[(a[0]+z[0])/2,(a[1]+z[1])/2];
 const u=(center[0]-p[3][0])*Math.sin(front.angle)+(center[1]-p[3][1])*Math.cos(front.angle);
 // Thick stone arch around a recessed door. The open underside is real geometry;
 // shared approaches supply the walking surface and matching guards outside it.
 const threshold=1.55,half=1.325,spring=threshold+4.45-half,outer=2.18;
 for(const s of [-1,1])front.block(u+s*(half+(outer-half)/2),(threshold+spring)/2,outer-half,spring-threshold,1.72,stone,.98);
 const shape=new THREE.Shape();shape.moveTo(-outer,spring);shape.lineTo(-outer,6.2);shape.lineTo(-1.45,6.35);shape.lineTo(0,7.02);shape.lineTo(1.45,6.35);shape.lineTo(outer,6.2);shape.lineTo(outer,spring);shape.lineTo(half,spring);shape.absarc(0,spring,half,0,Math.PI,false);shape.lineTo(-outer,spring);shape.closePath();
 const g=new THREE.ExtrudeGeometry(shape,{depth:1.72,bevelEnabled:false,curveSegments:24});const q=front.point(u,.12);g.rotateY(front.normal);g.translate(q[0],0,q[1]);g.userData.geologyPortico=true;add(g,stone);
 arch(front,u,threshold,2.35,4.02,{door:true,frame:trim,offset:.2,band:.09});
 for(const s of [-1,1]){beam(front,u,6.2,[s*outer,0],[s*1.45,.15],.16,cap,1.91);beam(front,u,6.35,[s*1.45,0],[0,.67],.16,cap,1.91);front.block(u+s*1.8,3.1,.3,.18,.42,brown,1.9);}
 // Photo-confirmed side entrance; stair/cheek support belongs to root's approach.
 const side=edge(p,2),su=side.length/2;opening(side,su,threshold,1.65,4.2,{door:true,rise:.24});
 for(const d of [-1.2,1.2]){side.block(su+d,3.8,.1,.4,.14,trim,.2);side.block(su+d,4,.25,.3,.24,'#c9c3a6',.26);side.block(su+d,4.19,.33,.09,.32,trim,.26);}
 return {front:{edge:3,u,threshold,door:.22,porchEnd:1.84,width:2.65},side:{edge:2,u:su,threshold,door:.2,width:1.65}};
}
