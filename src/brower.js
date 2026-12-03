// Brower Commons: original exterior shell study, not an operating dining venue.
// OSM XY retained; photo-derived heights and roof partitions are estimates.
// See BROWER_NOTES.md for dated source evidence and ongoing remediation status.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
import {inside,segmentDistance} from './physics.js';

export const BROWER_MODEL_HEIGHT=11.05;
const clean=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
function clip(points,signed){
 const out=[];
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],da=signed(a),db=signed(b);
  if(da>=0)out.push([...a]);
  if((da>=0)!==(db>=0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
 }
 return out;
}
export function planBrower(b){
 if(b.id!==251381326)return null;
 const p=clean(b.points),origin=p[3],dx=p[0][0]-origin[0],dz=p[0][1]-origin[1],length=Math.hypot(dx,dz),u=[dx/length,dz/length],v=[u[1],-u[0]];
 const local=(x,z)=>{const q=Array.isArray(x)?x:[x,z];return [(q[0]-origin[0])*u[0]+(q[1]-origin[1])*u[1],(q[0]-origin[0])*v[0]+(q[1]-origin[1])*v[1]];};
 const point=(along,back)=>[origin[0]+u[0]*along+v[0]*back,origin[1]+u[1]*along+v[1]*back];
 // Plans and source rear return p12–14 establish the tall core's rear line.
 // The former p6 cut removed five metres from it. The narrow field-side strip
 // is also a lower service volume, not a continuation of the tall dining hall.
 const split=local(p[12])[1],coreWidth=local(p[24])[0];
 const beforeRear=clip(p,q=>split-local(q)[1]);
 const main=clip(beforeRear,q=>coreWidth-local(q)[0]);
 const rear=clip(p,q=>local(q)[1]-split);
 const fieldWing=clip(beforeRear,q=>local(q)[0]-coreWidth);
 const rearParts=[rear,fieldWing].filter(poly=>poly.length>2);
 return {sourceOutline:p,main,rear,fieldWing,rearParts,point,at:point,local,origin,u,v,split,coreWidth,
  anchorPoint:point(25,-.8),frontThreshold:.63,mainHeight:8.4,rearHeight:5.2};
}

export function buildBrower(b,api){
 const plan=planBrower(b);if(!plan)return false;
 const {polygon,sign,add}=api,{edge}=createLandmarks(api),p=plan.sourceOutline;
 const brick='@campusBrickWarm',concrete='@campusLimestone',frame='#c7cabc',glass='@campusGlass',dark='#3f4b45';
 const sourceEdges=p.map((_,i)=>edge(p,i));
 // A clipped polygon can retain a zero-width boundary spur along the tall
 // hall. Classify the occupied interior, not a point exactly on the split.
 const lowerInterior=q=>!inside(q[0],q[1],plan.main)&&plan.rearParts.some(poly=>inside(q[0],q[1],poly));
 function block(e,u,y,w,h,d,mat,offset=.08){e.block(u,y,w,h,d,mat,offset);}
 function glazing(e,u,y,w,h){
  block(e,u,y,w+.1,h+.12,.05,dark,.045);block(e,u,y,w,h,.035,glass,.085);
  for(const s of [-1,1]){block(e,u+s*w/2,y,.055,h+.1,.13,frame,.15);block(e,u,y+s*h/2,w+.09,.06,.14,frame,.15);}
  if(w>2.2)for(let x=-w/2+1.2;x<w/2;x+=1.2)block(e,u+x,y,.045,h,.11,frame,.15);
 }
 function cap(poly,height,externalOnly=false){
  polygon(poly,height-.13,.13,'#8f9387');
  for(let i=0;i<poly.length;i++){
   const e=edge(poly,i);if(e.length<.15)continue;
   const mid=e.point(e.length/2);
   if(externalOnly&&!p.some((a,j)=>{
    const b=p[(j+1)%p.length],se=sourceEdges[j];
    if(se.length<.15||segmentDistance(mid[0],mid[1],a,b)>=.02)return false;
    const along=((mid[0]-a[0])*(b[0]-a[0])+(mid[1]-a[1])*(b[1]-a[1]))/se.length;
    return lowerInterior(se.point(along,-.08));
   }))continue;
   block(e,e.length/2,height-.21,e.length,.36,.23,concrete,-.1);
   block(e,e.length/2,height+.015,e.length+.06,.07,.32,'#d5d3c2',-.07);
  }
 }
 // Continuous below-grade foundations permit the source hillside to fall
 // away from the accepted front without leaving the rear shell floating.
 polygon(plan.main,-4.5,12.515,brick);
 for(const piece of plan.rearParts)polygon(piece,-4.5,9.405,brick);
 polygon(p,.055,.32,concrete);
 cap(plan.main,plan.mainHeight);
 for(const piece of plan.rearParts)cap(piece,plan.rearHeight,true);

 // Pale structural frame and high horizontal glazing distinguish the long hall
 // from a repeated three-storey dormitory facade.
 for(let i=0;i<plan.main.length;i++){
  const e=edge(plan.main,i);if(e.length<2.5)continue;
  const mid=e.point(e.length*.5),frontDepth=Math.abs((mid[0]-p[3][0])*(p[0][1]-p[3][1])-(mid[1]-p[3][1])*(p[0][0]-p[3][0]))/Math.hypot(p[0][0]-p[3][0],p[0][1]-p[3][1]);
  if(frontDepth<.08)continue; // A single frame handles the collinear south face below.
  const bays=Math.max(1,Math.round(e.length/6.0)),step=e.length/bays;
  block(e,e.length/2,.75,e.length,1.04,.2,concrete,.08);
  block(e,e.length/2,7.97,e.length,.56,.43,concrete,.12);
  for(let n=0;n<=bays;n++)block(e,n*step,4.31,.56,7.48,.37,concrete,.1);
  for(let n=0;n<bays;n++){
   glazing(e,(n+.5)*step,6.88,step-.68,1.55);
   block(e,(n+.5)*step,6.02,step-.57,.13,.25,'#c6c5b3',.12);
  }
 }
 // Source points p1/p2 mark the inner ends of the south entrance pavilions.
 const front=edge([p[0],p[3],...p.slice(4)],0),frontBays=8,spacing=front.length/frontBays;
 block(front,front.length/2,.75,front.length,1.05,.24,concrete,.11);
 block(front,front.length/2,8.02,front.length,.55,.48,concrete,.13);
 for(let i=0;i<=frontBays;i++)block(front,i*spacing,4.38,.63,7.24,.42,concrete,.14);
 for(let i=1;i<frontBays-1;i++){
  const u=(i+.5)*spacing;
  glazing(front,u,4.49,1.16,5.43);
  for(const y of [3.28,5.34])block(front,u,y,1.16,.06,.12,frame,.16);
 }
 for(const u of [spacing*.5,front.length-spacing*.5]){
  // Closed glazed entry banks, kept on the original shell; no active-use signs.
  glazing(front,u,2.38,spacing-.95,3.55);
  block(front,u,4.65,spacing-.62,.9,.65,concrete,.21);
  glazing(front,u,6.56,spacing-.97,2.42);
  for(const dx of [-.78,.78]){block(front,u+dx,1.98,1.48,2.74,.055,glass,.2);block(front,u+dx,2.02,.038,.45,.065,'#c9c4ab',.26);}
  block(front,u,.63,spacing-.8,.15,.7,concrete,.21);
 }
 const label=front.point(front.length-spacing*.5,.6);
 sign('BROWER COMMONS',label[0],4.65,label[1],4.8,front.normal,null,'Arial','#5d665a');

 // Only original exterior source segments receive lower service details.
 // Clipped partition edges are shared roof/wall joins, not extra fake facades.
 for(let i=0;i<p.length;i++){
  const e=edge(p,i);if(e.length<.3)continue;
  const A=plan.local(p[i]),B=plan.local(p[(i+1)%p.length]);
  const cuts=[0,1];
  for(const [axis,bound] of [[0,plan.coreWidth],[1,plan.split]]){
   const delta=B[axis]-A[axis];if(Math.abs(delta)<1e-6)continue;
   const t=(bound-A[axis])/delta;if(t>0&&t<1)cuts.push(t);
  }
  cuts.sort((a,b)=>a-b);
  for(let k=0;k<cuts.length-1;k++){
   const t0=cuts[k],t1=cuts[k+1];
   const start=e.length*t0,end=e.length*t1,len=end-start,mid=(start+end)/2;
   if(len<.3||!lowerInterior(e.point(mid,-.08)))continue;
   block(e,mid,4.88,len,.32,.24,concrete,.08);
   block(e,mid,.35,len,.2,.2,concrete,.07);
   // Restrained construction joints retain the irregular source branches;
   // unseen rear loading-door/window counts are intentionally unresolved.
   for(let n=0;n<=Math.floor(len/7.5);n++){
    const along=start+n*len/Math.max(1,Math.floor(len/7.5));
    block(e,along,2.59,.28,4.28,.2,'#c8c5b6',.07);
   }
  }
 }

 // The long low mechanical enclosure is oriented down the main roof, as in
 // plan56 and the louver-side photo, not the former squat centred cube.
 const roofhouse=[plan.point(20,22),plan.point(35,22),plan.point(35,52),plan.point(20,52)];
 polygon(roofhouse,8.4,2.48,concrete);cap(roofhouse,10.99);
 const mechanical=edge(roofhouse,1);
 for(const along of [4.2,10.8,17.4,24]){
  block(mechanical,along,9.63,3.3,1.75,.08,'#66746e',.065);
  for(let y=8.87;y<10.45;y+=.18)block(mechanical,along,y,3.28,.055,.14,'#b8beb4',.13);
 }
 const end=edge(roofhouse,2);block(end,7.5,9.5,2.1,2.05,.08,'#7f8a85',.08);
 block(end,7.5,9.5,.045,2.05,.11,'#c7cbbd',.15);
 // Small original roof fixtures express the photographed membrane/equipment
 // character. Locations are estimates; photo pixels are never used as assets.
 for(const [along,back,radius] of [[9,43,.55],[43,49,.65]]){
  const q=plan.point(along,back);
  api.box(q[0],8.58,q[1],1.65,.34,1.65,'#9c9f93');
  const stem=new THREE.CylinderGeometry(radius,radius,.7,12);stem.translate(q[0],9.05,q[1]);add(stem,'#a6afa7');
  const lid=new THREE.CylinderGeometry(radius*1.35,radius*1.35,.16,12);lid.translate(q[0],9.48,q[1]);add(lid,'#7e8b83');
 }
 // Ground collision is deliberately unchanged: this is a closed exterior shell.
 return true;
}
