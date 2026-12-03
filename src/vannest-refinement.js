import * as THREE from 'three';
import {createQueensDetailTools} from './queens-detail-utils.js';

// Original exterior interpretation. Rutgers' newer gallery establishes the
// south porch; 2013 FCA side views establish basement exposure and bay rhythm.
// The source outline and main roof field remain unchanged. No photo pixels.
export function buildVanNest(b,plan,api){
 const {box,polygon,add,sign,circles=[]}=api;
 const {edge,brown,glass,dark,face,panel,beam,column,roof}=createQueensDetailTools({...api,add:(g,m)=>add(g,m==='@campusSlate'?'#686b62':m)});
 const p=plan.frame,h=plan.volumes[0].height,trim='#514237',brick='@campusBrickWarm';
 polygon(plan.sourceOutline,-1.5,1.8,brown);
 polygon(plan.volumes[0].points,.30,h-.30,brick);
 // The FCA describes a low hipped membrane roof. Keep its quiet silhouette;
 // slate tiling and speculative chimney stacks are deliberately not inferred.
 roof(plan.roofFacets);
 function sash(e,u,base,w,hh,{pediment=false,top=false}={}){
  panel(e,u,base-.045,w+.16,hh+.09,'#423c31',.11);
  panel(e,u,base,w,hh,glass,.17);
  for(const side of[-1,1]){e.block(u+side*w/2,base+hh/2,.085,hh+.10,.16,trim,.23);e.block(u,base+(side+1)*hh/2,w+.16,.09,.17,trim,.23);}
  e.block(u,base+hh/2,.052,hh,.12,trim,.255);
  if(top){e.block(u,base+hh*.5,w,.07,.13,trim,.26);}
  else{for(const t of[.23,.49,.75])e.block(u,base+hh*t,w,.055,.13,trim,.26);e.block(u,base+hh*.79,w,.12,.14,trim,.27);}
  e.block(u,base-.13,w+.28,.15,.31,brown,.14);
  e.block(u,base+hh+.10,w+.29,.16,.27,trim,.15);
  if(pediment){face(e,u,base+hh+.18,[[-w*.64,0],[0,.28],[w*.64,0]],trim,.16);for(const side of[-1,1])beam(e,u,base+hh+.18,[side*w*.64,0],[0,.29],.09,trim,.26);}
 }
 for(let i=0;i<4;i++){
  const e=edge(p,i),n=i%2===0?6:5;
  // Widely spaced shaped brackets, a dark soffit and two stepped fascia lips.
  for(const [dy,hh,depth]of[[-.33,.17,.31],[-.12,.24,.65],[.06,.12,.85]])e.block(e.length/2,h+dy,e.length+.12,hh,depth,trim,.22);
  const brackets=Math.max(6,Math.round(e.length/1.15));
  for(let k=0;k<brackets;k++){const u=(k+.5)*e.length/brackets;e.block(u,h-.48,.13,.30,.43,trim,.26);e.block(u,h-.36,.20,.12,.60,trim,.30);}
  e.block(e.length/2,.38,e.length,.12,.20,brown,.10);
  e.block(e.length/2,9.65,e.length,.10,.11,'#a36c55',.07);
  for(let k=0;k<n;k++){
   const u=(k+.5)*e.length/n;
   if(!(i===3&&k===2)){
    // The mapped porch is offset from the frame centre: move its nearest
    // lower bay clear of the left-hand column when viewed from the plaza.
    const lowerU=i===3&&k===3?13.15:u;
    sash(e,lowerU,.85,1.30,3.1);
   }
   sash(e,u,5.65,1.30,3.1,{pediment:true});
   sash(e,u,10.25,1.24,1.95,{top:true});
   if(i===0||i===1){if(!(i===1&&k===2)){panel(e,u,-1.05,1.02,.65,'#3d413b',.12);for(let z=0;z<5;z++)e.block(u,-.96+z*.11,1.0,.035,.06,'#77766b',.20);}}
  }
 }
 const e=edge(p,3),joins=[plan.sourceOutline[4],plan.sourceOutline[8]],center=joins[0].map((v,i)=>(v+joins[1][i])/2);
 const u=(center[0]-p[3][0])*Math.sin(e.angle)+(center[1]-p[3][1])*Math.cos(e.angle);
 // Actual source join4→8 departs from the simplified facade plane. Put the
 // complete shadow/door assembly in front of its outermost point, preserving
 // relative reveal depths and leaving the portico/approach axis unchanged.
 const origin=e.point(0),out=e.point(0,1),normal=out.map((v,i)=>v-origin[i]);
 const joinOffsets=joins.map(q=>(q[0]-origin[0])*normal[0]+(q[1]-origin[1])*normal[1]);
 const reliefShift=Math.max(0,...joinOffsets)+.14;
 const doorEdge={...e,point:(uu,d=0)=>e.point(uu,d+reliefShift),block(uu,y,w,hh,depth,color,d=.08){e.block(uu,y,w,hh,depth,color,d+reliefShift);}};
 // One continuous arch instead of the earlier radial boxes: the boxes were
 // placed BELOW the shadow arch crest and obscured its upper surface. Offline
 // raycasts identified the masonry wedges, not the body, as the occluder.
 function archPanel(base,spring,rx,ry,depth,offset,material){
  const shape=new THREE.Shape();shape.moveTo(-rx,base);shape.lineTo(rx,base);shape.lineTo(rx,spring);
  shape.absellipse(0,spring,rx,ry,0,Math.PI,false);shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:24}),q=doorEdge.point(u,offset);
  g.rotateY(e.normal);g.translate(q[0],0,q[1]);g.userData.vanNestDoorArch=material;add(g,material);
 }
 archPanel(.30,3.10,1.30,.90,.08,.10,'#242b26');
 for(const side of[-1,1]){
  panel(doorEdge,u+side*.60,.34,1.10,2.7,'#41382e',.19);
  panel(doorEdge,u+side*.60,1.32,.85,1.5,glass,.245);
  panel(doorEdge,u+side*.60,.54,.83,.58,'#514232',.25);
  doorEdge.block(u+side*.11,1.48,.04,.34,.10,'#a5a393',.31);
 }
 doorEdge.block(u,1.67,.065,2.7,.11,trim,.28);
 // Glazing follows the arch head; a rectangular transom alone left the crest
 // reading as an unfilled brick triangle from the under-porch walking view.
 archPanel(3.10,3.14,1.12,.68,.035,.20,glass);
 doorEdge.block(u,3.10,2.48,.10,.16,trim,.26);
 doorEdge.block(u,3.46,.055,.68,.08,trim,.28);
 const arcPoints=Array.from({length:25},(_,i)=>{const a=Math.PI*i/24;return new THREE.Vector3(Math.cos(a)*1.22,3.10+Math.sin(a)*.80,0);});
 const arc=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPoints),24,.055,6,false),aq=doorEdge.point(u,.27);
 arc.rotateY(e.normal);arc.translate(aq[0],0,aq[1]);add(arc,trim);
 for(const side of[-1,1]){
  const cu=u+side*1.85,q=column(e,cu,.30,3.8,.25,brown,1.60);
  circles.push({x:q[0],z:q[1],r:.34,kind:'architecture-column'});
  // Shallow scroll capitals and square abaci are visible in the Foundation
  // porch detail. Restrained geometry reads at walking distance.
  e.block(cu,4.01,.70,.16,.70,brown,1.60);
  for(const delta of[-.24,.24]){const v=e.point(cu+delta,1.98),g=new THREE.TorusGeometry(.105,.035,5,14);g.rotateY(e.normal);g.translate(v[0],3.93,v[1]);add(g,brown);}
 }
 e.block(u,4.28,4.40,.54,2.05,brown,.88);
 e.block(u,4.60,4.70,.15,2.20,brown,.90);
 for(const du of[-1.82,-1.30,-.78,-.26,.26,.78,1.30,1.82])e.block(u+du,4.50,.11,.13,.26,brown,1.99);
 sign?.('VAN NEST HALL',...(()=>{const q=e.point(u,1.925);return[q[0],4.29,q[1]];})(),3.30,e.normal,null,'Georgia','#51443a');
 // Open balusters wrap the front and the two returns; the old solid side wall
 // is replaced by the photographed pierced silhouette.
 const profile=[[.075,0],[.105,.07],[.07,.17],[.12,.29],[.065,.44],[.085,.58]].map(v=>new THREE.Vector2(...v));
 function baluster(uu,d){const q=e.point(uu,d),g=new THREE.LatheGeometry(profile,8);g.translate(q[0],4.68,q[1]);add(g,brown);}
 for(let i=0;i<15;i++)baluster(u-2.02+i*4.04/14,1.89);
 for(const side of[-1,1]){
  for(let i=0;i<6;i++)baluster(u+side*2.08,.10+i*1.70/5);
  e.block(u+side*2.08,5.30,.26,.18,2.10,brown,.90);
  for(const d of[.04,1.89])e.block(u+side*2.08,4.98,.24,.68,.24,brown,d);
 }
 e.block(u,5.30,4.65,.18,.27,brown,1.89);
 // Thin rainwater pipes ground the corners without copying temporary cables.
 for(const idx of[0,2]){const q=edge(p,idx).point(.30,.18),g=new THREE.CylinderGeometry(.055,.055,h-.5,7);g.translate(q[0],(h+.5)/2,q[1]);add(g,'#665747');}
 // Rear service doorway visible below the north first-floor windows. Terrain
 // conceals the skirt where the ground is higher; no whole-building terrace.
 const back=edge(p,1),mid=back.length/2;panel(back,mid,-1.44,1.23,1.65,'#493c30',.14);panel(back,mid,-.93,.96,.83,glass,.23);back.block(mid,-1.47,1.46,.10,.38,brown,.19);
 return {kind:'vanNest',floor:.30,entry:{edge:3,u,threshold:.30,door:.10,columns:[u-1.85,u+1.85],reliefShift,joinOffsets},sourceId:b.id,roof:'photo-informed low hip with historical membrane evidence',accuracy:'Source footprint unchanged; dimensions and access levels interpreted.'};
}
