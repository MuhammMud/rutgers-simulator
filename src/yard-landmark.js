import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';

export const YARD_ID=436905035;
// Source XY is unchanged. Storey counts are architect/photo supported; metre
// heights, panel modules, rear details and roof service screens are interpreted.
export function planYard(b){
 if(b?.id!==YARD_ID)return null;
 const p=b.points;
 const wings=[
  {id:'south',points:[...p.slice(0,5),...p.slice(14,19)],height:21.5,floors:6,material:'@panel',edges:[0,1,2,3,14,15,16,17,18]},
  {id:'tower',points:[...p.slice(4,9),...p.slice(11,15)],height:47.1,floors:14,material:'@terra',edges:[4,5,6,7,11,12,13]},
  {id:'north',points:p.slice(8,12),height:27.9,floors:8,material:'@panel',edges:[8,9,10]}
 ];
 const edgeHeights=Object.fromEntries(wings.flatMap(w=>w.edges.map(i=>[i,w.height])));
 return {id:b.id,wings,edgeHeights,groundFootprints:[p],retailFasciaHeight:3.85,firstResidentialFloor:4.6,
  streetEnds:{south:18,north:9},courtyardEdges:{south:[14,15,16,17],north:[10],back:[11,12,13]},
  source:'OSM436905035 footprint; Elkus Manfredi/Island/DEVCO exterior references; authored facade dimensions'};
}

export function buildYard(b,api){
 const plan=planYard(b);if(!plan)return false;
 const {polygon,box,add,sign}=api,{edge}=createLandmarks(api),p=b.points;
 const metal='#48565b',cap='#6d7775',pale='#cec5ad',glass='@glass';
 const groundAt=(e,u)=>{const q=e.point(u,.12),h=api.yardGroundAt?.(...q);return Number.isFinite(h)?h-(api.baseHeight??0):.12;};
 function glazing(e,u,y,w,h,{offset=.18,split=true,heavy=false}={}){
  if(w<.25||h<.25)return;
  e.block(u,y,w+.13,h+.13,.1,'#2c3d43',offset-.08);
  e.block(u,y,w,h,.07,glass,offset);
  const t=heavy?.105:.055;
  for(const side of [-1,1]){e.block(u+side*(w/2),y,t,h+.12,.18,metal,offset+.08);e.block(u,y+side*h/2,w+.12,t,.18,metal,offset+.08);}
  if(split){e.block(u-w*.19,y,.045,h,.15,metal,offset+.08);e.block(u-w*.345,y-h*.24,w*.31,.045,.15,metal,offset+.08);}
 }
 function curtain(e,lo,hi,bottom,top,rows,offset=.28){
  const width=hi-lo,mid=(lo+hi)/2;
  e.block(mid,(bottom+top)/2,width+.28,top-bottom+.24,.20,metal,offset-.06);
  const cols=Math.max(2,Math.round(width/1.35));
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)glazing(e,lo+(c+.5)*width/cols,bottom+(r+.5)*(top-bottom)/rows,width/cols-.04,(top-bottom)/rows-.09,{offset:offset+.1,split:false});
  for(const u of[lo-.15,hi+.15])e.block(u,(bottom+top)/2,.28,top-bottom+.55,.48,metal,offset+.12);
  for(const y of[bottom-.12,top+.12])e.block(mid,y,width+.58,.26,.48,metal,offset+.12);
 }
 for(const w of plan.wings){
  // Extend the plinth below local grades; the upper floors remain level.
  polygon(w.points,-2,w.height+2,w.material);polygon(w.points,w.height+.025,0,'#697570');
  for(let i=0;i<w.points.length;i++){
   const e=edge(w.points,i);if(e.length<.1)continue;
   e.block(e.length/2,w.height+.18,e.length,.35,.24,cap,-.12);
  }
  // Restrained screens seen above the parapets, not a claim of equipment survey.
  const cx=w.points.reduce((n,q)=>n+q[0],0)/w.points.length,cz=w.points.reduce((n,q)=>n+q[1],0)/w.points.length;
  const angle=edge(w.points,0).angle,sw=w.id==='tower'?7:5.8,sd=w.id==='tower'?3.2:2.3;
  box(cx,w.height+.78,cz,sw,1.5,sd,'#7c8178',angle);
  for(let y=w.height+.2;y<w.height+1.48;y+=.22){box(cx,y,cz,sw+.06,.045,sd+.06,'#a3a598',angle);}
 }
 for(let i=0;i<p.length-1;i++){
  const e=edge(p,i),wing=plan.wings.find(w=>w.edges.includes(i));if(e.length<1.2||!wing)continue;
  const h=wing.height,step=(h-4.6)/(wing.floors-1),end=i===9||i===18;
  // Continuous dark retail fascia, lower mullions and vents establish a real
  // mixed-use base. Tenants/signs belong to the independent retail module.
  const n=Math.max(1,Math.round(e.length/3.1));
  for(let k=0;k<n;k++){
   const u=(k+.5)*e.length/n,width=e.length/n-.16,bottom=groundAt(e,u)+.14;
   glazing(e,u,(bottom+3.25)/2,width,Math.max(.6,3.25-bottom),{offset:.23,split:false,heavy:true});
   e.block(u,3.67,e.length/n-.07,.72,.16,metal,.25);
   for(let y=3.37;y<4.0;y+=.13)e.block(u,y,e.length/n-.14,.035,.20,'#7a8582',.35);
  }
  e.block(e.length/2,4.42,e.length,.24,.36,wing.id==='tower'?metal:pale,.21);
  if(i===9){
   // Two-storey charcoal street-end volume; upper cream block is separated
   // from it by a slim glazed floor. It stays within source body XY.
   e.block(e.length/2,7.9,e.length,6.6,.22,metal,.13);
   for(let f=1;f<=2;f++)for(let k=0;k<3;k++)glazing(e,(k+.5)*e.length/3,4.6+(f-.5)*step,e.length/3-1.2,step-.55,{offset:.4});
   curtain(e,.55,e.length-.55,4.6+2*step+.13,4.6+3*step-.12,1,.20);
   curtain(e,.7,e.length-.7,4.6+3*step+.24,h-.55,4,.23);
  }else if(i===18){
   // South wing's blank band, ribbon level and three glazed upper levels.
   e.block(e.length/2,4.6+step*.5,e.length,step,.16,'@panel',.13);
   curtain(e,.48,e.length-.48,4.6+step+.12,4.6+2*step-.15,1,.20);
   curtain(e,.7,e.length-.7,4.6+2*step+.20,h-.55,3,.23);
  }else{
   for(let f=1;f<wing.floors;f++){
    const y=4.6+(f-.5)*step;
    for(let k=0;k<n;k++){
     const u=(k+.5)*e.length/n;
     // The south end of the tower front has a genuine glazed spine and
     // projecting upper lounge, not another generic punched-window bay.
     if(i===12&&u>e.length*.73)continue;
     const wide=k%5===2||k%5===3,width=Math.min(e.length/n-.70,wide?2.15:1.42);
     glazing(e,u,y,width,step-.63);
    }
   }
  }
  // Fine warm courses and restrained vertical joints produce relief without
  // a uniform heavy black grid at every window. Street-end glass stays clear.
  if(!end){
   for(let y=4.6;y<h-.2;y+=.58)e.block(e.length/2,y,e.length,.018,.045,wing.id==='tower'?'#9c5e45':'#b4aa96',.055);
   const joints=Math.max(1,Math.round(e.length/3.3));for(let j=1;j<joints;j++)e.block(j*e.length/joints,(h+4.6)/2,.025,h-4.6,.05,wing.id==='tower'?'#a3664c':'#aaab9e',.058);
  }
  e.block(e.length/2,h-.13,e.length,.22,.22,cap,.12);
 }
 const back=edge(p,12),bh=plan.wings[1].height;
 curtain(back,back.length*.76,back.length-.24,4.75,bh-.65,13,.24);
 // The upper projecting lounge is a dark metal box with real depth, glazing
 // and a double-height top room. Projection only starts high above circulation.
 const lo=back.length*.74,hi=back.length-.50,bottom=bh-6*3.27,top=bh-.25;
 back.block((lo+hi)/2,(bottom+top)/2,hi-lo+.65,top-bottom+.45,1.0,metal,.55);
 curtain(back,lo,hi,bottom+.30,top-.20,6,1.10);
 // North tower/wing re-entrant glass connector; leave original XY intact.
 const corner=edge(p,11);if(corner.length>1.2)curtain(corner,.12,corner.length-.12,4.7,27.3,7,.18);
 const entry=edge(p,10),entryU=entry.length-2.8;
 entry.block(entryU,4.15,4.3,2.4,.20,metal,.36);
 if(sign){const q=entry.point(entryU,.49);for(const [text,y] of [['Sojourner',4.80],['Truth',4.15],['Apartments',3.50]])sign(text,q[0],y,q[1],3.65,entry.normal,null,'Arial','#ebe8d9');}
 // Broad articulated commons bays. Closed glazing preserves exterior-only
 // scope; shallow sloping hangar-door canopies reference the open-door photos.
 const canopySpan=back.length*.70,bays=Math.max(2,Math.floor(canopySpan/6));
 for(let k=0;k<bays;k++){
  const u=(k+.5)*canopySpan/bays,w=canopySpan/bays-.20;
  const canopyCenter=back.point(u,1.20),canopy=new THREE.BoxGeometry(w,.035,Math.hypot(1.7,.38));
  canopy.rotateX(-Math.atan2(.38,1.7));canopy.rotateY(back.normal);canopy.translate(canopyCenter[0],4.44,canopyCenter[1]);add(canopy,glass);
  for(const d of[.35,2.05])back.block(u,d<1?4.25:4.63,w,.09,.10,metal,d);
  for(const side of[-1,1]){
   const q=back.point(u+side*w/2,1.20),frame=new THREE.BoxGeometry(.085,.09,1.75);frame.rotateX(-Math.atan2(.38,1.7));frame.rotateY(back.normal);frame.translate(q[0],4.44,q[1]);add(frame,metal);
  }
 }
 b.groundFootprints=plan.groundFootprints;
 return plan;
}
