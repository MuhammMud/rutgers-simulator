// Original Mettler exterior study. OSM way 251382123 supplies XY only.
// See METTLER_NOTES.md: July 2014 assessment + Rutgers Residence Life photo.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';

export const METTLER_MODEL_HEIGHT=13.62; // Authored four-storey proportion, not surveyed.
const ID=251382123;
const clean=points=>Math.hypot(points[0][0]-points.at(-1)[0],points[0][1]-points.at(-1)[1])<.01?points.slice(0,-1):points.slice();

export function buildMettler(b,api){
 if(b.id!==ID)return false;
 const {polygon,add,sign}=api,{edge}=createLandmarks(api),p=clean(b.points);
 const brick='@campusBrickWarm',glass='@campusGlass',metal='#cdcfc5',shadow='#3c413c',concrete='@campusLimestone';
 const bodyTop=13.35,groundTop=3.12;
 // Concave recesses and both wings remain the source outline, never its bounds.
 polygon(p,.08,groundTop-.08,concrete);
 polygon(p,groundTop,bodyTop-groundTop,brick);
 polygon(p,bodyTop,.035,'#807460');
 const edges=p.map((_,i)=>edge(p,i));

 function window(e,u,y,w=1.36,h=2.28,variant=0,lounge=false){
  e.block(u,y,w+.14,h+.14,.06,shadow,.035);
  e.block(u,y,w,h,.035,glass,.085);
  // Restrained cream/gray curtains sit behind the projecting silver joinery.
  const curtain=['#a8ad9b','#b9b6a5','#999e93','#c1bbaa'][variant%4];
  if(variant%5!==3)e.block(u-w*.29,y+h*.1,w*.29,h*.73,.018,curtain,.11);
  for(const s of [-1,1]){
   e.block(u+s*(w/2+.015),y,.065,h+.16,.15,metal,.15);
   e.block(u,y+s*h/2,w+.16,.07,.16,metal,.15);
  }
  e.block(u+(lounge?-.1:.12)*w,y,.045,h,.12,metal,.17);
  if(lounge){
   // The corner lounge's opening lights sit below the large upper panes.
   e.block(u,y-h*.24,w,.052,.12,metal,.17);
  }else{
   // Distinctive solid pale lower panels; these are not colonial sash windows.
   e.block(u,y-h*.32,w-.06,h*.31,.04,'#b8b3a1',.12);
   e.block(u,y-h*.155,w,.045,.13,metal,.17);
  }
  e.block(u,y-h/2-.07,w+.24,.1,.25,'#c7c5b6',.13);
 }
 function groundWindow(e,u,w,variant){window(e,u,1.65,w,2.38,variant,true);}
 function entry(e,u){
  // The documented south court entrance is at the re-entrant wing corner.
  e.block(u,1.54,2.36,2.88,.1,shadow,.04);
  for(const s of [-1,1]){
   e.block(u+s*.55,1.5,1.04,2.75,.07,s<0?'#8e2e2c':'#413d35',.12);
   e.block(u+s*.55,1.73,.73,1.83,.035,glass,.165);
   e.block(u+s*.14,1.44,.035,.45,.07,'#c4bfa8',.21);
   e.block(u+s*1.28,1.59,.2,3.02,.48,concrete,.19);
  }
  e.block(u,3.03,2.76,.17,.56,concrete,.2);
  e.block(u,.13,2.7,.13,.78,'#b4ae9c',.28);
 }

 for(let i=0;i<edges.length;i++){
  const e=edges[i];
  // Small metal coping and brick parapet, not a generic pitched roof.
  e.block(e.length/2,13.46,e.length,.23,.22,brick,-.11);
  e.block(e.length/2,13.59,e.length+.14,.06,.36,metal,-.07);
  e.block(e.length/2,3.12,e.length,.13,.18,'#b8b5a4',.055);
  // Slender pale horizontal joints are visible through the upper brickwork.
  for(const y of [6.49,9.65,12.7])e.block(e.length/2,y,e.length,.024,.025,'#b1a08b',.025);

  const bays=Math.max(2,Math.floor(e.length/3.75)),step=e.length/bays;
  for(let n=0;n<bays;n++){
   const u=step*(n+.5);
   // Main court at p2: floor-height corner glass on both meeting elevations.
   const court=i===1&&u>e.length-5.1||i===2&&u<6.1;
   if(court)continue;
   for(let level=0;level<3;level++){
    const stagger=level===1?Math.min(.6,step*.17):0;
    window(e,Math.min(e.length-1.05,u+stagger),4.83+level*3.16,1.32,2.26,(i*3+n+level)%7);
   }
   const panelWidth=step-.13;
   e.block(u,1.56,panelWidth,2.91,.055,n%3===0?'#b8b4a2':'#c3bfad',.04);
   // Broad ground-level lounge glazing alternates with exposed aggregate panels.
   if(n%3!==1)groundWindow(e,u,Math.min(2.6,step-.4),n+i);
   e.block((n+1)*step,1.6,.085,2.98,.09,metal,.09);
  }
 }

 const westCourt=edges[1],southCourt=edges[2];
 for(let level=0;level<3;level++){
  window(westCourt,westCourt.length-3.05,4.83+level*3.16,3.15,2.69,level,true);
  window(southCourt,5.0,4.83+level*3.16,3.05,2.69,level+1,true);
 }
 groundWindow(westCourt,westCourt.length-3.05,3.15,2);
 groundWindow(southCourt,5.25,3.05,1);
 entry(southCourt,1.7);
 const letters=southCourt.point(9.0,.2);
 sign('M E T T L E R',letters[0],4.1,letters[1],3.5,southCourt.normal,null,'Arial','#d4d0bc');

 // Two small roof exhausts echo the dated roof study; exact positions are inferred.
 for(const [idx,along,depth]of [[1,.38,-6],[4,.42,-6]]){
  const q=edges[idx].point(edges[idx].length*along,depth);
  const plinth=new THREE.BoxGeometry(.95,.13,.95);plinth.translate(q[0],13.44,q[1]);add(plinth,'#aaa99b');
  const stem=new THREE.CylinderGeometry(.22,.3,.36,12);stem.translate(q[0],13.68,q[1]);add(stem,'#a2aaa4');
  const hood=new THREE.CylinderGeometry(.37,.39,.14,12);hood.translate(q[0],13.91,q[1]);add(hood,'#c3c8bd');
 }
 return true;
}
