import * as THREE from 'three';
import {inside,segmentDistance} from './physics.js';
import {streetWidth} from './city-streets.js';

// The installation is documented by Rutgers; the array positions, module count
// and dimensions below are an original interpretation fitted to OSM Lot 30.
// No source imagery is traced, georeferenced or included in the model.
export const LOT30_ID=182887284;
const edges=ways=>ways.flatMap(w=>w.points.slice(1).map((b,i)=>({a:w.points[i],b,w})));
const local=(p,u,v)=>[p.x+Math.cos(p.rotation)*u+Math.sin(p.rotation)*v,p.z-Math.sin(p.rotation)*u+Math.cos(p.rotation)*v];
const corners=p=>[[-p.length/2,-p.width/2],[p.length/2,-p.width/2],[p.length/2,p.width/2],[-p.length/2,p.width/2]].map(q=>local(p,...q));

export function planLot30({ways,buildings=[],roads=[],paths=[],obstacles=[]}){
 const lot=ways.find(w=>w.id===LOT30_ID),canopies=[],posts=[];
 const source='OSM Lot 30 outline and access aisles; Rutgers 2023 solar project and College Avenue celebration photographs. Original interpreted canopy rows, heights, module count and steel dimensions; not an as-built plan.';
 if(!lot)return {lotId:LOT30_ID,canopies,posts,source};
 // The long source boundary determines direction; no arbitrary world-axis grid.
 let longest=null;
 for(let i=1;i<lot.points.length;i++){const a=lot.points[i-1],b=lot.points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!longest||length>longest.length)longest={a,b,length};}
 if(!longest||longest.length<20)return {lotId:LOT30_ID,canopies,posts,source};
 const tx=(longest.b[0]-longest.a[0])/longest.length,tz=(longest.b[1]-longest.a[1])/longest.length;
 const toLocal=([x,z])=>[(x-longest.a[0])*tx+(z-longest.a[1])*tz,-(x-longest.a[0])*tz+(z-longest.a[1])*tx];
 const toWorld=(u,v)=>[longest.a[0]+u*tx-v*tz,longest.a[1]+u*tz+v*tx];
 const p=lot.points.map(toLocal),u0=Math.min(...p.map(q=>q[0])),u1=Math.max(...p.map(q=>q[0]));
 const nearby=w=>w.points.some(q=>segmentDistance(...q,longest.a,longest.b)<100);
 const driveSegments=edges(ways.filter(w=>w.tags.highway==='service'&&nearby(w)));
 const roadSegments=edges(roads.filter(nearby)),pathSegments=edges(paths.filter(nearby));
 const nearbyBuildings=buildings.filter(nearby);
 function clear(x,z,pad=.6){
  if(!inside(x,z,lot.points)||lot.points.some((a,i)=>segmentDistance(x,z,a,lot.points[(i+1)%lot.points.length])<pad))return false;
  if(nearbyBuildings.some(b=>inside(x,z,b.points)||b.points.some((a,i)=>segmentDistance(x,z,a,b.points[(i+1)%b.points.length])<1.2+pad)))return false;
  if(driveSegments.some(s=>segmentDistance(x,z,s.a,s.b)<3.1+pad))return false;
  if(roadSegments.some(s=>segmentDistance(x,z,s.a,s.b)<streetWidth(s.w)/2+1+pad))return false;
  if(pathSegments.some(s=>segmentDistance(x,z,s.a,s.b)<(s.w.tags.highway==='pedestrian'?2:1.2)+.4+pad))return false;
  return !obstacles.some(c=>Math.hypot(x-c.x,z-c.z)<(c.r||.3)+pad);
 }
 // Two double-bay bands and a narrower perimeter band follow the parking
 // channels between mapped aisles. These offsets are authored, not measurements
 // of the physical arrays. Split each band at source cross-aisles/access drives.
 for(const [band,v,width] of [[0,-18.4,9.4],[1,-36.8,9.4],[2,-51.7,4.6]]){
  let start=null,last=null;
  const finish=()=>{if(start!==null&&last-start>=16){
   const length=Math.floor((last-start-1.4)/1.12)*1.12;
   if(length>=16){const [x,z]=toWorld((start+last)/2,v),row={x,z,rotation:Math.atan2(-tz,tx),length,width,band,roofCenter:4.35,slope:.055,sourceLotId:lot.id};
    row.points=corners(row);row.supports=[];
    const count=Math.max(3,Math.ceil((length-5)/7.8)+1);
    for(let i=0;i<count;i++){const u=-length/2+2.5+i*(length-5)/(count-1),q=local(row,u,0);const post={x:q[0],z:q[1],r:.4,kind:'lot30-canopy-column',u,canopyIndex:canopies.length};row.supports.push(post);posts.push(post);}
    canopies.push(row);
   }
  }start=null;last=null;};
  for(let u=u0+1;u<u1-1;u+=.7){let fits=true;
   for(let vOffset=-width/2;vOffset<=width/2+.01;vOffset+=width/10)if(!clear(...toWorld(u,v+vOffset))){fits=false;break;}
   if(fits){if(start===null)start=u;last=u;}else finish();
  }finish();
 }
 return {lotId:lot.id,canopies,posts,source};
}

export function addLot30(plan,{add,box,circles}){
 const steel='#a1aaa3',edge='#bbc0b2',web='#818e88',panel=['#334d59','#38525d','#3b545c'];
 let modules=0;
 for(const row of plan.canopies){
  const slopeAngle=-Math.atan(row.slope),roofY=v=>row.roofCenter+v*row.slope;
  const block=(u,y,v,w,h,d,c)=>{const q=local(row,u,v);box(q[0],y,q[1],w,h,d,c,row.rotation);};
  const sloped=(u,v,w,d,h,y,c)=>{const q=local(row,u,v),g=new THREE.BoxGeometry(w,h,d);g.rotateX(slopeAngle);g.rotateY(row.rotation);g.translate(q[0],y,q[1]);add(g,c);};
  const beam=(a,b,w,d,c)=>{const A=local(row,a[0],a[2]),B=local(row,b[0],b[2]),start=new THREE.Vector3(A[0],a[1],A[1]),end=new THREE.Vector3(B[0],b[1],B[1]),delta=end.clone().sub(start),g=new THREE.BoxGeometry(w,delta.length(),d);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));g.translate(...start.add(end).multiplyScalar(.5).toArray());add(g,c);};
  // Thin framed modules and open supporting steel: the underside is not an
  // opaque slab. Geometry/material families are authored, no photo textures.
  const nx=Math.max(1,Math.round(row.length/1.12)),nz=Math.max(1,Math.round(row.width/1.62)),mw=row.length/nx,md=row.width/nz;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const u=-row.length/2+(i+.5)*mw,v=-row.width/2+(j+.5)*md,y=roofY(v);
   sloped(u,v,mw-.025,md-.025,.045,y,edge);
   sloped(u,v,mw-.075,md-.075,.018,y+.031,panel[(i*7+j*3)%panel.length]);
   // One restrained cell division reads at eye height without noisy fine stripes.
   sloped(u,v,.012,md-.09,.012,y+.045,'#71858a');modules++;
  }
  for(const v of [-row.width/2,row.width/2])sloped(0,v,row.length+.08,.10,.13,roofY(v)-.04,edge);
  for(const u of [-row.length/2,row.length/2])sloped(u,0,.10,row.width,.13,row.roofCenter-.04,edge);
  // Continuous purlins under the panel grid, separated from the deeper crossbeams.
  for(let v=-row.width/2+.2;v<row.width/2;v+=1.55)sloped(0,v,row.length,.075,.15,roofY(v)-.15,steel);
  for(const post of row.supports){
   const u=post.u,top=row.roofCenter-.42;
   const footing=new THREE.CylinderGeometry(.29,.32,.22,12);footing.translate(post.x,.16,post.z);add(footing,'#b8b4a2');
   block(u,.31,0,.38,.09,.40,web);
   // Visible wide-flange column, matching the project-family galvanized steel.
   block(u,(top+.34)/2,0,.09,top-.34,.24,web);
   for(const v of [-.12,.12])block(u,(top+.34)/2,v,.23,top-.34,.035,steel);
   sloped(u,0,.13,row.width-.2,.29,row.roofCenter-.36,web);
   for(const offset of [-.13,.13])sloped(u,0,.31,row.width-.2,.035,row.roofCenter-.36+offset,steel);
   for(const side of [-1,1])beam([u,top-1.15,0],[u,roofY(side*1.7)-.45,side*1.7],.10,.13,steel);
   circles.push({...post});
  }
 }
 return {canopyRows:plan.canopies.length,columns:plan.posts.length,panelModules:modules,lotId:plan.lotId,source:plan.source};
}
