// Section09. Source XY retained. Bishop garden/door flights and Hurtado
// thresholds use photo-informed local dimensions, not surveyed construction.
import * as THREE from 'three';
import {inside} from './physics.js';
import {createLandmarks} from './landmarks.js';
import {clipZimmerliSourcePath as clipSourceStrip} from './zimmerli-terrace.js';
import {planBishopHouse} from './bishop-house.js';
import {planHurtado} from './hurtado-landmark.js';
import {addHamiltonApproaches} from './hamilton-approaches.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function frame(points,index,u){
 const edge=typeof index==='object'?index:createLandmarks({}).edge(points,index),o=edge.point(u),a=edge.point(u+1),b=edge.point(u,1),ux=a[0]-o[0],uz=a[1]-o[1],dx=b[0]-o[0],dz=b[1]-o[1];
 return{edge,at:(u,d)=>[o[0]+u*ux+d*dx,o[1]+u*uz+d*dz],local:(x,z)=>[(x-o[0])*ux+(z-o[1])*uz,(x-o[0])*dx+(z-o[1])*dz]};
}
function routeFrame(a,b){
 const length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length,ux=dz,uz=-dx;
 return{length,edge:{angle:Math.atan2(dx,dz)-Math.PI/2},at:(u,d)=>[a[0]+u*ux+d*dx,a[1]+u*uz+d*dz],local:(x,z)=>[(x-a[0])*ux+(z-a[1])*uz,(x-a[0])*dx+(z-a[1])*dz]};
}
export function planBishopPlaceApproaches({ways,terrain,protectedSurfaces=[],sourcePathOverrides=new Map()}){
 const protectedAt=(x,z)=>protectedSurfaces.some(s=>{const[u,d]=s.local(x,z);return u>=s.u0-1e-7&&u<=s.u1+1e-7&&d>=s.d0-1e-7&&d<=s.d1+1e-7;});
 const raw=terrain.heightAt,byId=new Map(ways.map(w=>[w.id,w])),surfaces=[],entries=[],paths=[],rails=[],zones=[],clipFrames=[],gateways=[],modeledPathIds=new Set();
 function rect(f,id,u0,u1,d0,d1,height,material='@campusLimestone',cut=.15){
  const h=typeof height==='function'?height:()=>height,s={...f,id,kind:'bishop-place-'+id,u0,u1,d0,d1,height:h,material,cut};
  s.vertices=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(([u,d])=>{const q=f.at(u,d);return[q[0],h(u,d),q[1]];});surfaces.push(s);return s;
 }
 function entrance({id,b,f,top,width=3.4,door=.35,landing=1.1,count=0,rise=.17,run=.34,apron=4,apronWidth=width,centerRail=false,sideCheeks=false}){
  const bottom=top-count*rise,end=landing+count*run,ss=[];
  ss.push(rect(f,id+'-landing',-width/2,width/2,door,landing,top,'@campusLimestone',count?.36:.14));
  for(let k=0;k<count;k++)ss.push(rect(f,id+'-tread-'+k,-width/2,width/2,landing+k*run,landing+(k+1)*run,top-k*rise,'@campusLimestone',.36));
  const target=(u,d)=>bottom+(raw(...f.at(u,end+apron))+.07-bottom)*smooth((d-end)/apron);
  for(let k=0,n=Math.ceil(apron/.35);k<n;k++)ss.push(rect(f,id+'-apron-'+k,-apronWidth/2,apronWidth/2,end+k*apron/n,end+(k+1)*apron/n,target,'@paving',.14));
  zones.push({...f,id,width:Math.max(width,apronWidth),d0:door,d1:end+apron,shoulder:4.5,height:(u,d)=>d<=end?top-.12-(top-bottom)*smooth((d-landing)/Math.max(.01,end-landing)):target(u,d)-.08});
  const en={id,buildingId:b?.id,...f,top,bottom,width,door,landing,count,rise,run,end,apron,surfaces:ss};entries.push(en);
  paths.push({id,tags:{highway:'footway',source:'Photo-informed local entrance; interpreted dimensions'},points:[f.at(0,end+apron),f.at(0,end),f.at(0,landing),f.at(0,door)]});
  clipFrames.push({local:f.local,surfaces:ss.filter(s=>!s.id.includes('apron'))});
  if(centerRail)rails.push({id:id+'-center-rail',a:f.at(0,landing-.3),b:f.at(0,end+.3),ha:top,hb:bottom});
  if(sideCheeks)for(const sign of[-1,1]){
   rails.push({id:id+'-landing-cheek',a:f.at(sign*(width/2+.15),door),b:f.at(sign*(width/2+.15),landing),ha:top,hb:top,stone:true});
   rails.push({id:id+'-stair-cheek',a:f.at(sign*(width/2+.15),landing),b:f.at(sign*(width/2+.15),end),ha:top,hb:bottom,stone:true});
  }
  return en;
 }
 const pockets=[];
 const bishop=byId.get(251381304);
 if(bishop){
  const m=planBishopHouse(bishop),e=m.entry,f=frame(bishop.points,e.edge,e.u),base=terrain.baseHeightForBuilding(bishop);
  const main=entrance({id:'bishop-door',b:bishop,f,top:base+e.threshold,width:2.65,door:e.doorOffset,landing:-.95,count:3,rise:.18,run:.4,apron:2.6});
  // Models draw these two open porch slabs. Supply the exact same walk
  // support without redrawing a coplanar floor or inventing an access ramp.
  for(const porch of m.porches){if(porch.points.length<3)continue;
   const poly=porch.points,xx=poly.map(p=>p[0]),zz=poly.map(p=>p[1]),h=base+porch.floor;
   surfaces.push({id:'bishop-'+porch.id,kind:'bishop-porch-support',u0:Math.min(...xx),u1:Math.max(...xx),d0:Math.min(...zz),d1:Math.max(...zz),at:(u,d)=>[u,d],local:(x,z)=>inside(x,z,poly)?[x,z]:[Infinity,Infinity],height:()=>h,vertices:poly.map(p=>[p[0],h,p[1]]),material:'@campusBrownstone',cut:.15,render:false});
  }
  const stairWay=byId.get(320747254),approach=byId.get(320747253);
  if(stairWay&&approach){
   const sf=routeFrame(stairWay.points[0],stairWay.points.at(-1)),bottom=raw(...stairWay.points.at(-1))+.075,top=bottom+.98;
   const outer=entrance({id:'bishop-garden',f:sf,top,width:4.8,door:-.35,landing:0,count:7,rise:.14,run:(sf.length-.35)/7,apron:.35});
   modeledPathIds.add(stairWay.id);
   for(const side of[-1,1]){
    rails.push({id:'bishop-garden-rail',a:sf.at(side*2.43,-.3),b:sf.at(side*2.43,outer.end+.15),ha:top,hb:bottom});
    pockets.push({id:'bishop-lower-planter',point:sf.at(side*3.15,outer.end+.15),radius:.44,kind:'planter'});
   }
   // Retain the mapped axial route. The outer source steps are nearly flat in
   // the coarse DEM, but current-published imagery shows a separate real flight.
   // Gently lift only its connected garden path/shoulder, not the entire lawn.
   const points=[sf.at(0,-.35),...approach.points.slice(1,-1).reverse(),f.at(0,main.end+main.apron)],lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1])),total=lengths.reduce((a,b)=>a+b,0),lastHeight=main.surfaces.at(-1).height(0,main.end+main.apron);
   let walked=0;
   for(let i=0;i<lengths.length;i++){
    const rf=routeFrame(points[i],points[i+1]),offset=walked,h=(u,d)=>top+(lastHeight-top)*(offset+d)/total,n=Math.ceil(rf.length/.45),ss=[];
    for(let k=0;k<n;k++)ss.push(rect(rf,'bishop-upper-walk-'+i+'-'+k,-2.4,2.4,rf.length*k/n,rf.length*(k+1)/n,h,'@paving',.14));
    zones.push({...rf,id:'bishop-garden-grade-'+i,width:4.8,d0:-4,d1:rf.length+4,shoulder:6,height:(u,d)=>h(u,clamp(d,0,rf.length))-.08,fullEndBlend:true,runLength:rf.length});
    clipFrames.push({local:rf.local,surfaces:ss});walked+=rf.length;
   }
   paths.push({id:'bishop-garden-connector',tags:{highway:'footway',source:'OSM320747253 route with photo-informed supported garden grade'},points});
  }
  for(const side of[-1,1])for(const d of[3.9,6.7])pockets.push({id:'bishop-front-planting',point:f.at(side*(3.7+(d>5?.25:0)),d),radius:.72,kind:'planting'});
  // Side porch and rear stair exact positions remain unresolved in the
  // historical views. Do not manufacture an accessible route to an unknown door.
 }
 const hurtado=byId.get(251381915);
 if(hurtado){
  const m=planHurtado(hurtado),base=terrain.baseHeightForBuilding(hurtado),front=m.entries.front,ff=frame(hurtado.points,front.frame,front.u);
  const mainEntry=entrance({id:'hurtado-main',b:hurtado,f:ff,top:base+front.threshold,width:front.width,door:front.doorOffset,landing:.8,count:0,apron:1.6});
  // The source's curved projection is a paved, open drop-off court beneath
  // the canopy, not lawn. Drape a source-contained asphalt mesh over the same
  // grade used for walking; retain the separate concrete entrance/curb apron.
  const outline=m.canopy.points,indices=THREE.ShapeUtils.triangulateShape(outline.map(p=>new THREE.Vector2(...p)),[]);
  const doorstepMasks=[[[-mainEntry.width/2,mainEntry.door],[mainEntry.width/2,mainEntry.door],[mainEntry.width/2,mainEntry.end+mainEntry.apron],[-mainEntry.width/2,mainEntry.end+mainEntry.apron]].map(p=>mainEntry.at(...p))];
  let courtIndex=0;
  function courtTriangle(points){
   const [a,b,c]=points,det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(det)<1e-8)return;
   const heights=points.map(p=>raw(...p)+.065),at=(u,d)=>[a[0]+(b[0]-a[0])*u+(c[0]-a[0])*d,a[1]+(b[1]-a[1])*u+(c[1]-a[1])*d];
   const local=(x,z)=>{const u=((x-a[0])*(c[1]-a[1])-(z-a[1])*(c[0]-a[0]))/det,d=((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]))/det;return u>=-1e-7&&d>=-1e-7&&u+d<=1+1e-7?[u,d]:[Infinity,Infinity];};
   surfaces.push({id:'hurtado-canopy-court-'+courtIndex++,kind:'hurtado-canopy-paving',u0:0,u1:1,d0:0,d1:1,at,local,height:(u,d)=>heights[0]+(heights[1]-heights[0])*u+(heights[2]-heights[0])*d,vertices:points.map((p,i)=>[p[0],heights[i],p[1]]),material:'@asphalt',cut:.15});
  }
  function subdivide(points){
   const lengths=points.map((p,i)=>Math.hypot(p[0]-points[(i+1)%3][0],p[1]-points[(i+1)%3][1])),longest=Math.max(...lengths);
   if(longest>2.5){const i=lengths.indexOf(longest),a=points[i],b=points[(i+1)%3],c=points[(i+2)%3],mid=a.map((v,k)=>(v+b[k])/2);subdivide([a,mid,c]);subdivide([mid,b,c]);return;}
   let pieces=[points];for(const mask of doorstepMasks)pieces=pieces.flatMap(poly=>subtract(poly,mask));
   for(const poly of pieces)for(let k=1;k<poly.length-1;k++)courtTriangle([poly[0],poly[k],poly[k+1]]);
  }
  for(const ids of indices)subdivide(ids.map(i=>outline[i]));
  const rear=m.entries.rear,rf=frame(hurtado.points,rear.frame,rear.u),floor=base+rear.threshold,bottom=raw(...rf.at(0,4.8))+.075,rise=(floor-bottom)/8;
  if(rise>.07&&rise<.23){
   const en=entrance({id:'hurtado-rear',b:hurtado,f:rf,top:floor,width:2.25,door:rear.doorOffset,landing:1.05,count:8,rise,run:.34,apron:2.5});
   for(const side of[-1,1])rails.push({id:'hurtado-rear-rail',a:rf.at(side*1.18,rear.doorOffset),b:rf.at(side*1.18,en.end+.2),ha:floor,hb:bottom});
  }
 }
 // Preserve accepted nearby access surfaces if supplied. Subtract their
 // rectangles rather than stacking conflicting walking levels.
 function subtract(poly,clip){
  const signed=clip.reduce((v,p,i)=>{const q=clip[(i+1)%clip.length];return v+p[0]*q[1]-q[0]*p[1];},0),sign=Math.sign(signed),outside=[];
  let current=poly;
  for(let k=0;k<clip.length&&current.length>=3;k++){
   const a=clip[k],b=clip[(k+1)%clip.length],cross=p=>sign*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])),ins=[],outs=[];
   for(let i=0;i<current.length;i++){const p=current[i],q=current[(i+1)%current.length],dp=cross(p),dq=cross(q);(dp>=0?ins:outs).push(p);if((dp>=0)!==(dq>=0)){const t=dp/(dp-dq),v=p.map((x,j)=>x+(q[j]-x)*t);ins.push(v);outs.push(v);}}
   if(outs.length>=3)outside.push(outs);current=ins;
  }
  return outside;
 }
 if(protectedSurfaces.length){const clipped=[];
  for(const s of surfaces){let pieces=[s.vertices.map(v=>[v[0],v[2]])],changed=false;
   for(const guard of protectedSurfaces){const clip=guard.vertices?.map(v=>[v[0],v[2]]);if(!clip?.length)continue;const xs=clip.map(p=>p[0]),zs=clip.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);const next=[];
    for(const poly of pieces){const px=poly.map(p=>p[0]),pz=poly.map(p=>p[1]);if(Math.max(...px)<minX||Math.min(...px)>maxX||Math.max(...pz)<minZ||Math.min(...pz)>maxZ){next.push(poly);continue;}next.push(...subtract(poly,clip));changed=true;}pieces=next;
   }
   if(!changed){clipped.push(s);continue;}
   for(const[part,poly]of pieces.entries()){const area=Math.abs(poly.reduce((v,p,i)=>{const q=poly[(i+1)%poly.length];return v+p[0]*q[1]-q[0]*p[1];},0));if(area<.001)continue;
    const local=(x,z)=>inside(x,z,poly)?s.local(x,z):[Infinity,Infinity];
    clipped.push({...s,id:s.id+'-trim-'+part,local,vertices:poly.map(p=>{const[u,d]=s.local(...p);return[p[0],s.height(u,d),p[1]];})});
   }
  }
  surfaces.splice(0,surfaces.length,...clipped);
 }
 const inSurface=(s,u,d)=>Number.isFinite(u)&&u>=s.u0-1e-8&&u<=s.u1+1e-8&&d>=s.d0-1e-8&&d<=s.d1+1e-8;
 const cellSize=8,cells=new Map(),key=(x,z)=>`${x},${z}`;
 for(const s of surfaces){const xs=s.vertices.map(v=>v[0]),zs=s.vertices.map(v=>v[2]);for(let x=Math.floor((Math.min(...xs)-1)/cellSize);x<=Math.floor((Math.max(...xs)+1)/cellSize);x++)for(let z=Math.floor((Math.min(...zs)-1)/cellSize);z<=Math.floor((Math.max(...zs)+1)/cellSize);z++){const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s);}}
 // These local approaches must not scan protected campus surfaces during
 // unrelated terrain queries. Both rotated grade shoulders and every support
 // polygon fit inside this conservative world-space bound.
 const affectedBounds={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity};
 const include=(x,z)=>{affectedBounds.minX=Math.min(affectedBounds.minX,x-1e-6);affectedBounds.maxX=Math.max(affectedBounds.maxX,x+1e-6);affectedBounds.minZ=Math.min(affectedBounds.minZ,z-1e-6);affectedBounds.maxZ=Math.max(affectedBounds.maxZ,z+1e-6);};
 for(const s of surfaces)for(const p of s.vertices)include(p[0],p[2]);
 for(const p of pockets)for(const dx of[-p.radius-.12,p.radius+.12])for(const dz of[-p.radius-.12,p.radius+.12])include(p.point[0]+dx,p.point[1]+dz);
 for(const f of zones)for(const u of[-f.width/2-f.shoulder,f.width/2+f.shoulder])for(const d of[f.d0,f.d1])include(...f.at(u,d));
 const heightAt=(x,z)=>{
  const original=raw(x,z);if(x<affectedBounds.minX||x>affectedBounds.maxX||z<affectedBounds.minZ||z>affectedBounds.maxZ)return original;if(protectedAt(x,z))return original;let h=original,best=0;
  for(const f of zones){const[u,d]=f.local(x,z);if(d<f.d0||d>f.d1)continue;const w=(1-smooth((Math.abs(u)-f.width/2)/f.shoulder))*(f.fullEndBlend?smooth((d+4)/4)*smooth((f.runLength+4-d)/4):smooth((d-f.d0)/1.2));if(w>best){best=w;h=original+(f.height(u,d)-original)*w;}}
  let cut=Infinity;
  for(const s of cells.get(key(Math.floor(x/cellSize),Math.floor(z/cellSize)))||[]){const[u,d]=s.local(x,z);if(inSurface(s,u,d))cut=Math.min(cut,s.height(u,d)-s.cut);}
  return Number.isFinite(cut)?Math.min(h,cut):h;
 };
 const exclude=(x,z,r=0)=>{if(x<affectedBounds.minX-r||x>affectedBounds.maxX+r||z<affectedBounds.minZ-r||z>affectedBounds.maxZ+r)return false;return surfaces.some(s=>{const[u,d]=s.local(x,z);return Number.isFinite(u)&&u>=s.u0-r&&u<=s.u1+r&&d>=s.d0-r&&d<=s.d1+r;})||pockets.some(p=>Math.hypot(x-p.point[0],z-p.point[1])<p.radius+r+.12)||gateways.some(g=>{const[u,d]=g.local(x,z);return Math.abs(Math.abs(u)-2.5)<.65+r&&Math.abs(d-g.d)<.65+r;});};
 const pathRenderOverrides=new Map(),roadRenderOverrides=new Map();
 for(const w of ways){const kind=w.tags?.highway;if(!w.points||!['footway','path','steps','pedestrian','service'].includes(kind))continue;let parts=kind==='service'?[w.points]:(sourcePathOverrides.get(w.id)??[w.points]),changed=false;
  for(const f of clipFrames){const next=[];for(const p of parts){const out=clipSourceStrip(p,f.surfaces,f.local,kind==='service'?4:2.4);next.push(...out.segments);changed||=out.changed;}parts=next;}
  if(changed)(kind==='service'?roadRenderOverrides:pathRenderOverrides).set(w.id,parts);
 }
 return{heightAt,affectedBounds,surfaces,paths,entries,rails,zones,gateways,pockets,exclude,pathRenderOverrides,roadRenderOverrides,modeledPathIds,stats:{entrances:entries.length,surfaces:surfaces.length,bishopGardenModeled:modeledPathIds.has(320747254),accuracy:'Source XY retained; shallow local stairs, thresholds, ramps and grades interpreted from inspected Rutgers references.'}};
}
export function addBishopPlaceApproaches(plan,api){
 const stats=addHamiltonApproaches({...plan,surfaces:plan.surfaces.filter(s=>s.render!==false)},api),{add,box,circles=[]}=api;
 for(const [index,p]of plan.pockets.entries()){
  const[x,z]=p.point,ground=plan.heightAt(x,z),planter=p.kind==='planter';
  if(planter){
   const pot=new THREE.CylinderGeometry(.43,.29,.62,16);pot.translate(x,ground+.31,z);add(pot,'#a9a58e');
   const rim=new THREE.TorusGeometry(.415,.045,7,20);rim.rotateX(Math.PI/2);rim.translate(x,ground+.6,z);add(rim,'@campusLimestone');
   circles.push({x,z,r:.44,kind:'bishop-planter'});
  }else{
   const bed=new THREE.CircleGeometry(.78,18);bed.rotateX(-Math.PI/2);const vertices=bed.getAttribute('position');for(let i=0;i<vertices.count;i++)vertices.setY(i,plan.heightAt(x+vertices.getX(i),z+vertices.getZ(i))+.018);bed.translate(x,0,z);bed.computeVertexNormals();add(bed,'#6b6050');
  }
  const base=ground+(planter?.62:0);
  for(let k=0;k<7;k++){
   const a=k*2.399,indexShift=(index%3)*.13,r=planter?.25:.43,dx=Math.cos(a)*r,dz=Math.sin(a)*r;
   const leaf=new THREE.SphereGeometry(1,8,6);leaf.scale(planter?.21:.35,planter?.16:.31,planter?.18:.3);leaf.rotateY(a+indexShift);leaf.translate(x+dx,base+(planter?.11:.25)+(k%2)*.04,z+dz);add(leaf,['#547449','#657f50','#41643f'][(index+k)%3]);
   if(planter||k%2===0)for(let flower=0;flower<3;flower++){
    const bloom=new THREE.SphereGeometry(.045,6,5);bloom.scale(1,.6,1);bloom.translate(x+dx+Math.cos(flower*2.1)*.065,base+(planter?.28:.49),z+dz+Math.sin(flower*2.1)*.065);add(bloom,['#c85b56','#e7c980','#e2dfc8'][(index+k)%3]);
   }
  }
 }
 return{...stats,plantingPockets:plan.pockets.length,plantingAccuracy:'Small photo-informed groups with interpreted positions; not a surveyed planting inventory.'};
}
