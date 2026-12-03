// Static New Brunswick station context. Source XY: preserved OSM ways.
// Existing silhouette: May 29 2026 photos. Heights/widths are interpreted;
// 2025–2028 proposed modernization is deliberately not represented as built.
import * as THREE from 'three';
import {inside,segmentDistance,BOUNDS} from './physics.js';
import {createLandmarks} from './landmarks.js';
import {roofFacetGeometry} from './college-landmarks.js';
export const STATION_IDS=[277741597,277741598];
export const STATION_RAIL_Y=2.5,STATION_PLATFORM_Y=3.7;
const RAIL_IDS=[149708212,149708314,149708357,149708517],PLATFORM_IDS=[277741599,277741600];
const clean=p=>p.length>1&&Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const rect=(a,b,width)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/l*width/2,nz=-(b[0]-a[0])/l*width/2;return [[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]];};
function clipLine(a,b,bounds){let lo=0,hi=1;for(const[axis,min,max]of[[0,bounds.minX,bounds.maxX],[1,bounds.minZ,bounds.maxZ]]){const d=b[axis]-a[axis];if(Math.abs(d)<1e-8){if(a[axis]<min||a[axis]>max)return null;continue;}const t0=(min-a[axis])/d,t1=(max-a[axis])/d;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));if(lo>=hi)return null;}return [lerp(a,b,lo),lerp(a,b,hi)];}
function segments(w,bounds){const out=[];for(let i=1;i<w.points.length;i++){const q=clipLine(w.points[i-1],w.points[i],bounds);if(q)out.push({id:w.id,a:q[0],b:q[1],length:Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1])});}return out;}
export function planStationContext({ways,terrain,bounds=BOUNDS}){
 // Context extends only far enough to include the two existing station shells;
 // playable bounds never change. No kilometre-long regional railway geometry.
 const contextBounds={minX:85,maxX:255,minZ:160,maxZ:370};
 const heightAt=terrain.heightAt||terrain.rawHeightAt,tracks=ways.filter(w=>RAIL_IDS.includes(w.id)).flatMap(w=>segments(w,contextBounds));
 const platforms=ways.filter(w=>PLATFORM_IDS.includes(w.id)).flatMap(w=>segments(w,contextBounds));
 const roads=ways.filter(w=>w.tags?.highway&&!['footway','path','steps','pedestrian','cycleway','service','platform','corridor'].includes(w.tags.highway));
 const roadSegments=roads.flatMap(w=>w.points.slice(1).map((b,i)=>({a:w.points[i],b,width:Math.max(7,Number(w.tags.lanes||2)*3.1)})));
 const nearRoad=(x,z,extra=0)=>roadSegments.some(s=>segmentDistance(x,z,s.a,s.b)<s.width/2+3.5+extra);
 const walls=[],collisionPolys=[];
 for(const p of platforms){
  const dx=(p.b[0]-p.a[0])/p.length,dz=(p.b[1]-p.a[1])/p.length;
  const mid=lerp(p.a,p.b,.5),nearest=tracks.reduce((best,t)=>{const d=segmentDistance(...mid,t.a,t.b);return !best||d<best.d?{t,d}:best;},null);
  const nx=dz,nz=-dx,trackMid=nearest?lerp(nearest.t.a,nearest.t.b,.5):mid,sign=((mid[0]-trackMid[0])*nx+(mid[1]-trackMid[1])*nz)>=0?1:-1;
  p.outerA=[p.a[0]+nx*sign*1.5,p.a[1]+nz*sign*1.5];p.outerB=[p.b[0]+nx*sign*1.5,p.b[1]+nz*sign*1.5];
  const count=Math.ceil(p.length/2.2);
  for(let i=0;i<count;i++){
   const a=lerp(p.outerA,p.outerB,i/count),b=lerp(p.outerA,p.outerB,(i+1)/count),m=lerp(a,b,.5);
   // Open the complete source road envelope, not merely its centre point.
   if(nearRoad(...a,1)||nearRoad(...b,1)||nearRoad(...m,1))continue;
   const ground=Math.min(heightAt(...a),heightAt(...b))-.15;
   walls.push({a,b,ground,top:STATION_PLATFORM_Y-.18});
   if(m[0]>=bounds.minX&&m[0]<=bounds.maxX&&m[1]>=bounds.minZ&&m[1]<=bounds.maxZ)collisionPolys.push(rect(a,b,.6));
  }
 }
 // Block rail projection away from road portals, also excluding unsafe
 // map teleports into the low void beneath ballast.
 for(const t of tracks){const count=Math.ceil(t.length/3);for(let i=0;i<count;i++){
  const a=lerp(t.a,t.b,i/count),b=lerp(t.a,t.b,(i+1)/count),m=lerp(a,b,.5);
  if(nearRoad(...a,1)||nearRoad(...b,1)||nearRoad(...m,1))continue;
  if(m[0]>=bounds.minX&&m[0]<=bounds.maxX&&m[1]>=bounds.minZ&&m[1]<=bounds.maxZ)collisionPolys.push(rect(a,b,4.4));
 }}
 const shells=ways.filter(w=>STATION_IDS.includes(w.id)).map(b=>{
  const points=clean(b.points),center=points.reduce((s,p)=>[s[0]+p[0]/points.length,s[1]+p[1]/points.length],[0,0]);
  return {id:b.id,points,base:Math.min(heightAt(...center),STATION_PLATFORM_Y-4.4),platform:STATION_PLATFORM_Y,eave:b.id===277741597?STATION_PLATFORM_Y+3.4:STATION_PLATFORM_Y+3.1};
 });
 const exclude=(x,z,margin=0)=>tracks.some(t=>segmentDistance(x,z,t.a,t.b)<2.3+margin)||platforms.some(p=>segmentDistance(x,z,p.a,p.b)<2+margin);
 return {tracks,platforms,walls,collisionPolys,shells,exclude,nearRoad,heightAt,contextBounds,railY:STATION_RAIL_Y,platformY:STATION_PLATFORM_Y,accuracy:'Source XY; fixed interpreted rail/platform datum based on DEM embankment and photos. No measured bridge clearance or current construction geometry.',bounds};
}
// Absolute geometry avoids adding a DEM height twice to elevated structures.
function absoluteApi(api){const add=(g,c)=>{g.userData.grounded=true;api.add(g,c);};return {add,
 box(x,y,z,w,h,d,c,rot=0){const g=new THREE.BoxGeometry(w,h,d);g.rotateY(rot);g.translate(x,y,z);add(g,c);},
 polygon(points,y,h,c){const s=new THREE.Shape(points.map(p=>new THREE.Vector2(p[0],-p[1]))),g=h?new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}):new THREE.ShapeGeometry(s);g.rotateX(-Math.PI/2);g.translate(0,y,0);add(g,c);}};}
function along(api,a,b,y,width,height,color){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l>.01)api.box((a[0]+b[0])/2,y,(a[1]+b[1])/2,width,height,l,color,Math.atan2(dx,dz));}
export function addStationContext(plan,api){
 const out=absoluteApi(api),{railY,platformY}=plan;
 for(const t of plan.tracks){
  along(out,t.a,t.b,railY-.37,4.3,.6,'#777970');
  const dx=(t.b[0]-t.a[0])/t.length,dz=(t.b[1]-t.a[1])/t.length,nx=dz,nz=-dx;
  for(const s of[-1,1])along(out,[t.a[0]+nx*.718*s,t.a[1]+nz*.718*s],[t.b[0]+nx*.718*s,t.b[1]+nz*.718*s],railY,.085,.13,'#777f7a');
  for(let d=.8;d<t.length;d+=2.4){const p=lerp(t.a,t.b,d/t.length);out.box(p[0],railY-.13,p[1],2.45,.15,.25,'#5b5850',Math.atan2(dx,dz));}
 }
 for(const p of plan.platforms){
  along(out,p.a,p.b,platformY-.26,3,.52,'#b5b4a2');
  along(out,p.outerA,p.outerB,platformY+.95,.055,.055,'#51594f');
  const count=Math.ceil(p.length/3.6);for(let i=0;i<=count;i++){const q=lerp(p.outerA,p.outerB,i/count);out.box(q[0],platformY+.5,q[1],.07,1,.07,'#51594f');}
 }
 for(const w of plan.walls){const h=w.top-w.ground;if(h>.1)along(out,w.a,w.b,(w.top+w.ground)/2,.55,h,'@campusBrownstone');}
 // Sparse catenary portal frames are background silhouette, not an operational
 // electrical simulation. All source rails remain non-walkable geometry.
 const guide=plan.tracks.filter(t=>t.id===RAIL_IDS[0]);
 for(const t of guide)for(let d=6;d<t.length;d+=36){
  const q=lerp(t.a,t.b,d/t.length),nx=(t.b[1]-t.a[1])/t.length,nz=-(t.b[0]-t.a[0])/t.length;
  const a=[q[0]-nx*3.5,q[1]-nz*3.5],b=[q[0]+nx*16,q[1]+nz*16];
  for(const p of[a,b]){const bottom=plan.heightAt(...p)-.1,top=railY+9;out.box(p[0],(top+bottom)/2,p[1],.2,top-bottom,.22,'#625e51');}along(out,a,b,railY+8.7,.17,.18,'#625e51');
 }
 for(const t of plan.tracks)along(out,t.a,t.b,railY+6.3,.025,.025,'#555950');
 if(api.polys)api.polys.push(...plan.collisionPolys);
 return {tracks:plan.tracks.length,platforms:plan.platforms.length,barriers:plan.collisionPolys.length};
}
export function buildStationShell(b,api){
 if(!STATION_IDS.includes(b.id))return false;
 const out=absoluteApi(api),{box,polygon,add}=out,{edge}=createLandmarks(out),p=clean(b.points),main=b.id===277741597;
 const supplied=api.stationPlan?.shells.find(s=>s.id===b.id),base=supplied?.base??-2.3,eave=supplied?.eave??STATION_PLATFORM_Y+(main?3.4:3.1),roofRise=main?3.1:.75;
 // First two source edges of main shell are collinear; choose the full long
 // side by the long opposite edge. The narrow secondary shell remains narrow.
 const es=p.map((_,i)=>edge(p,i)),axis=es.reduce((a,b)=>a.length>b.length?a:b),a=axis.point(0),b1=axis.point(1),ux=b1[0]-a[0],uz=b1[1]-a[1],vx=-uz,vz=ux;
 const uv=p.map(q=>[q[0]*ux+q[1]*uz,q[0]*vx+q[1]*vz]),u0=Math.min(...uv.map(q=>q[0])),u1=Math.max(...uv.map(q=>q[0])),v0=Math.min(...uv.map(q=>q[1])),v1=Math.max(...uv.map(q=>q[1])),span=v1-v0;
 const height=q=>eave+roofRise*Math.max(0,Math.min((q[0]*ux+q[1]*uz-u0)/(span/2),(u1-q[0]*ux-q[1]*uz)/(span/2),(q[0]*vx+q[1]*vz-v0)/(span/2),(v1-q[0]*vx-q[1]*vz)/(span/2)));
 polygon(p,base-.25,eave-base+.25,'#b49a74');
 // Triangulated ridge fan stays exactly inside the source shell, including
 // small survey kinks. Hip ridges are photo-informed and not source heights.
 const xy=(u,v)=>[u*ux+v*vx,u*uz+v*vz],ra=xy(u0+span/2,(v0+v1)/2),rb=xy(u1-span/2,(v0+v1)/2),center=xy((u0+u1)/2,(v0+v1)/2);
 // Four hip planes clipped to the actual outline.
 const cut=(poly,fn)=>{const r=[];for(let i=0;i<poly.length;i++){const x=poly[i],y=poly[(i+1)%poly.length],dx=fn(x),dy=fn(y);if(dx>=-1e-7)r.push(x);if((dx>=0)!==(dy>=0))r.push(lerp(x,y,dx/(dx-dy)));}return r;};
 const planes=[q=>(q[0]*ux+q[1]*uz-u0)/(span/2),q=>(u1-q[0]*ux-q[1]*uz)/(span/2),q=>(q[0]*vx+q[1]*vz-v0)/(span/2),q=>(v1-q[0]*vx-q[1]*vz)/(span/2)];
 for(let i=0;i<4;i++){let part=p;for(let j=0;j<4;j++)if(i!==j)part=cut(part,q=>planes[j](q)-planes[i](q));if(part.length>=3)add(roofFacetGeometry({kind:'slope',points:part.map(q=>[q[0],height(q),q[1]])}),'@campusSlate');}
 for(const e of es){
  e.block(e.length/2,eave-.14,e.length,.25,.4,'#dedcc9',.15);if(e.length<5)continue;
  const count=Math.max(1,Math.round(e.length/4.5));for(let k=0;k<count;k++){const u=(k+.5)*e.length/count,y=STATION_PLATFORM_Y+1.45;e.block(u,y,1.1,1.9,.06,'@campusGlass',.14);for(const s of[-1,1]){e.block(u+s*.58,y,.07,2.03,.13,'#e2dfcc',.2);e.block(u,y+s*.96,1.22,.07,.13,'#e2dfcc',.2);}e.block(u,y,1.15,.05,.12,'#dedbc9',.23);}
 }
 if(main){
  const street=edge([p[0],p[2],p[3],p[4]],0),doorU=street.length/2;
  for(let k=0;k<7;k++){
   const u=(k+.5)*street.length/7;if(k===3)continue;
   street.block(u,base+1.65,1.1,1.85,.06,'@campusGlass',.14);
   for(const side of[-1,1]){street.block(u+side*.58,base+1.65,.07,1.97,.12,'#e1deca',.2);street.block(u,base+1.65+side*.96,1.23,.07,.13,'#e1deca',.2);}
  }
  street.block(doorU,base+1.35,1.85,2.7,.09,'#474c43',.2);
  for(const side of[-1,1]){street.block(doorU+side*.43,base+1.7,.66,1.25,.05,'@campusGlass',.27);street.block(doorU+side*1.02,base+1.4,.14,2.85,.2,'#dedcc9',.24);}
  street.block(doorU,base+2.9,3.25,.44,.16,'#334539',.23);
  // Dormers on both long roof slopes: three, with a wider central pair.
  for(const side of[-1,1])for(const f of[.24,.5,.76]){
   const u=u0+(u1-u0)*f,v=(v0+v1)/2+side*span*.32,q=xy(u,v),w=f===.5?3.25:2.0,y=height(q)+.53,rot=Math.atan2(vx*side,vz*side);
   box(q[0],y,q[1],w,1.55,1.35,'#dedac5',rot);box(q[0]+vx*side*.72,y,q[1]+vz*side*.72,w-.3,1.22,.05,'@campusGlass',rot);
   const faceCenter=[q[0]+vx*side*.76,q[1]+vz*side*.76],corners=[[-w/2,0],[w/2,0],[0,.88]],s=new THREE.Shape(corners.map(p=>new THREE.Vector2(...p))),g=new THREE.ShapeGeometry(s);g.rotateY(rot);g.translate(faceCenter[0],y+.8,faceCenter[1]);add(g,'#ddd8c1');
   for(const sign of[-1,1])box(q[0]+ux*sign*w*.22+vx*side*.77,y,q[1]+uz*sign*w*.22+vz*side*.77,.055,1.25,.08,'#e5e0cb',rot);
  }
  // Street canopy and platform canopy follow long-side orientation, open below.
  for(const side of[-1,1]){
   const va=side<0?v0-1.9:v1+1.9,start=xy(u0-.7,va),end=xy(u1+.7,va),cy=side<0?base+3.25:STATION_PLATFORM_Y+2.8;
   along(out,start,end,cy,4.0,.22,'#676f68');for(let u=u0+1;u<u1;u+=4.7){const q=xy(u,va+side*1.4),bottom=side<0?base:STATION_PLATFORM_Y;box(q[0],(cy+bottom)/2,q[1],.18,cy-bottom,.18,side<0?'#dddcca':'#5c584d');}
  }
  const chimney=xy(u0+2.6,(v0+v1)/2);box(chimney[0],eave+2.4,chimney[1],.9,4.3,.95,'#b49a74');
 }
 b.stationContextStudy={base,eave,roofRise,platformY:STATION_PLATFORM_Y,railY:STATION_RAIL_Y,sourceXY:true,accuracy:'Lightweight exterior shell from May2026 photos; dimensions and vertical datum interpreted, no current construction or interior.'};return true;
}
