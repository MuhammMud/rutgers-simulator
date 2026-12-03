import * as THREE from 'three';
import {createQueensDetailTools} from './queens-detail-utils.js';

// Original geometry informed by Rutgers' May 2024 and February 2021 exteriors.
// The two octagons remain subdivisions of the coarse source envelope; dimensions
// and ornament are estimates. Historical rear chimney details are not imported.
export function buildSchanck(b,plan,api){
 const {polygon,add,circles=[]}=api;
 const {edge,brown,glass,wood,dark,face,panel,beam,roof,cornice}=createQueensDetailTools(api);
 const white='@campusWhitewashedBrick',trim='#4e4134',lightTrim='#75644e';
 for(const v of plan.volumes){
  // Separate visible bases leave the outdoor recesses beside the neck open.
  polygon(v.points,.03,.19,brown);polygon(v.points,.12,v.height,white);
  cornice(v.points,v.height,trim);
  for(let i=0;i<v.points.length;i++){
   const e=edge(v.points,i);
   e.block(e.length/2,.27,e.length,.3,.12,brown,.04);
   if(v.name==='octagonal-tower'){
    for(const y of [6.63,8.02])e.block(e.length/2,y,e.length,.11,.12,'#d3cfbc',.06);
    const q=e.point(e.length/2,.14),disc=new THREE.CircleGeometry(.36,32);
    disc.rotateY(e.normal);disc.translate(q[0],7.35,q[1]);add(disc,glass);
    for(const [r,t,d]of [[.385,.04,.15],[.435,.025,.12]]){
     const rim=new THREE.TorusGeometry(r,t,8,32);rim.rotateY(e.normal);
     const at=e.point(e.length/2,d);rim.translate(at[0],7.35,at[1]);add(rim,trim);
    }
   }
   if(v.name==='rear-workroom'){
    // The newer full views support corner relief, while the hidden rear opening
    // and former chimney remain deliberately unresolved.
    for(const u of [.12,e.length-.12])e.block(u,v.height*.5,.23,v.height-.3,.17,white,.075);
    e.block(e.length/2,v.height-.64,e.length,.1,.12,'#d3cfbc',.09);
   }
  }
 }
 roof(plan.roofFacets);
 const tower=plan.volumes[0].points,e=edge(tower,plan.frontIndex),u=e.length/2;
 // Only the north face carries this tall shuttered opening in the inspected
 // reverse oblique. Keep the blank south face visible in the 2024 image.
 const north=edge(tower,0),nu=north.length/2,w=.98,h=2.55,base=1.22;
 panel(north,nu,base-.08,w+.23,h+.16,dark,.13);
 panel(north,nu,base,w,h,glass,.19);
 for(const side of [-1,1]){
  north.block(nu+side*w/2,base+h/2,.075,h+.12,.15,trim,.24);
  north.block(nu,base+(side+1)*h/2,w+.14,.08,.15,trim,.24);
  const su=nu+side*(w*.5+.26);
  panel(north,su,base,.38,h,trim,.21);
  for(const y of [base+.66,base+1.88]){
   panel(north,su,y-.48,.27,.96,'#3c342e',.267);
   north.block(su,y,.27,.035,.06,lightTrim,.305);
  }
 }
 north.block(nu,base+h/2,.055,h,.12,trim,.27);
 for(const t of [.25,.5,.75])north.block(nu,base+h*t,w,.055,.12,trim,.27);
 north.block(nu,base-.16,w+.27,.17,.29,brown,.16);
 north.block(nu,base+h+.16,w+.31,.23,.17,brown,.14);

 // Paneled entrance and attached pilasters sit behind the open two-column porch.
 panel(e,u,.22,1.32,2.86,'#292820',.14);
 for(const side of [-1,1]){
  const du=u+side*.32;
  panel(e,du,.31,.59,2.7,trim,.2);
  for(const [y,ph]of [[.48,.65],[1.28,.72],[2.14,.62]]){
   panel(e,du,y,.43,ph,'#3b332b',.257);
   for(const dy of [0,ph])e.block(du,y+dy,.45,.035,.04,lightTrim,.302);
  }
  e.block(u+side*.75,1.68,.17,2.92,.13,trim,.2);
 }
 e.block(u,3.13,1.65,.16,.2,trim,.19);
 e.block(u+.1,1.27,.035,.18,.04,'#a4966c',.31);

 // Flutes are actual shallow recesses in the shaft silhouette, not black lines
 // pasted over a plain cylinder. Capitals are a restrained leaf-like study.
 for(const side of [-1,1]){
  const cu=u+side*.84,q=e.point(cu,1.05),segments=80,vertices=[],indices=[],uv=[];
  for(let row=0;row<2;row++)for(let k=0;k<=segments;k++){
   const a=k/segments*Math.PI*2,r=(row?.115:.135)-.012*(.5+.5*Math.cos(a*16));
   vertices.push(q[0]+Math.cos(a)*r,.37+row*2.48,q[1]+Math.sin(a)*r);
   uv.push(k/segments,row);
  }
  for(let k=0;k<segments;k++){const j=k+segments+1;indices.push(k,j,k+1,k+1,j,j+1);}
  const shaft=new THREE.BufferGeometry();shaft.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));shaft.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));shaft.setIndex(indices);shaft.computeVertexNormals();add(shaft,trim);
  for(const [y,r,hh]of [[.29,.18,.14],[.39,.145,.06],[2.89,.15,.1],[3.04,.185,.13]]){
   const g=new THREE.CylinderGeometry(r,r,hh,24);g.translate(q[0],y,q[1]);add(g,trim);
  }
  for(let k=0;k<8;k++){
   const a=k/8*Math.PI*2,g=new THREE.SphereGeometry(1,6,4);
   g.scale(.04,.115,.065);g.rotateY(a);g.translate(q[0]+Math.sin(a)*.145,2.97,q[1]+Math.cos(a)*.145);add(g,lightTrim);
  }
  e.block(cu,3.16,.4,.12,.4,trim,1.05);
  e.block(cu,.25,.4,.06,.4,trim,1.05);
  circles.push({x:q[0],z:q[1],r:.22,kind:'architecture-column'});
 }
 for(const [y,hh,ww,dd]of [[3.3,.28,2.2,1.5],[3.48,.12,2.4,1.65]])e.block(u,y,ww,hh,dd,trim,.65);
 // Closed front and rear gables plus two sloped roof planes. ShapeGeometry is
 // used for the vertical faces; the shared roof helper only projects onto XZ.
 for(const off of [1.5,-.15])face(e,u,3.55,[[-1.22,0],[0,.62],[1.22,0]],trim,off);
 const xyz=(du,y,offset)=>{const p=e.point(u+du,offset);return[p[0],y,p[1]];};
 roof([
  [xyz(-1.28,3.56,-.2),xyz(-1.28,3.56,1.57),xyz(0,4.2,1.57),xyz(0,4.2,-.2)],
  [xyz(0,4.2,-.2),xyz(0,4.2,1.57),xyz(1.28,3.56,1.57),xyz(1.28,3.56,-.2)],
 ]);
 for(const side of [-1,1]){
  beam(e,u,3.55,[side*1.25,0],[0,.64],.1,lightTrim,1.6);
  for(let k=0;k<6;k++){
   const du=side*(.15+k*.18);e.block(u+du,4.13-Math.abs(du)*.5,.08,.13,.14,trim,1.58);
  }
 }
 e.block(u,5.0,1.55,.8,.07,brown,.15);
 // Root owns traversable landing, stairs and chain boundary integration.
 return {front:e.point(u,0),entranceFloor:.22,columnOffset:1.05,columnRadius:.22,
  porchWidth:2.56,porchDepth:1.77,estimated:true};
}
