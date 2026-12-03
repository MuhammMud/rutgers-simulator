// Section08. Source XY retained; local thresholds, stair dimensions, gateway
// details and lawn blends are photo-informed interpretations, not a survey.
import * as THREE from 'three';
import {inside} from './physics.js';
import {createLandmarks} from './landmarks.js';
import {clipZimmerliSourcePath as clipSourceStrip} from './zimmerli-terrace.js';
import {planNewJersey} from './new-jersey-refinement.js';
import {planVoorhees} from './voorhees-refinement.js';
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
export function planHamiltonApproaches({ways,terrain,protectedSurfaces=[],sourcePathOverrides=new Map()}){
 const protectedAt=(x,z)=>protectedSurfaces.some(s=>{const[u,d]=s.local(x,z);return u>=s.u0-1e-7&&u<=s.u1+1e-7&&d>=s.d0-1e-7&&d<=s.d1+1e-7;});
 const raw=terrain.heightAt,byId=new Map(ways.map(w=>[w.id,w])),surfaces=[],entries=[],paths=[],rails=[],zones=[],clipFrames=[],gateways=[],modeledPathIds=new Set();
 function rect(f,id,u0,u1,d0,d1,height,material='@campusLimestone',cut=.15){
  const h=typeof height==='function'?height:()=>height,s={...f,id,kind:'hamilton-'+id,u0,u1,d0,d1,height:h,material,cut};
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
 const nj=byId.get(251382162);
 if(nj){const m=planNewJersey(nj);for(const e of m.entries){
  const north=e.id==='north',f=frame(nj.points,e.edge,e.u);
  entrance({id:'new-jersey-'+e.id,b:nj,f,top:terrain.baseHeightForBuilding(nj)+e.threshold,width:north?4.15:2.5,door:e.doorOffset,landing:north?1.25:.8,count:north?8:0,rise:.17,apron:north?4.5:3,centerRail:north,sideCheeks:north});
 }}
 const vh=byId.get(251382382);
 if(vh){const m=planVoorhees(vh),e=m.entry,f=frame(vh.points,e.edge,e.u),en=entrance({id:'voorhees-front',b:vh,f,top:terrain.baseHeightForBuilding(vh)+e.threshold,width:e.width,door:e.doorOffset,landing:1.35,count:5,rise:.16,run:.38,apron:3.6,sideCheeks:true});
  for(const u of[-1.66,1.66])rails.push({id:'voorhees-internal-rail',a:f.at(u,1.0),b:f.at(u,en.end+.25),ha:en.top,hb:en.bottom});
 }
 // Will's Way is south of Hamilton. The source way describes the entire
 // connection, not a 17m uninterrupted staircase. Keep a short central flight
 // between an upper walk and lower gateway court, matching 2020/2024 photos.
 const wills=byId.get(320418415);
 if(wills){const f=routeFrame(wills.points.at(-1),wills.points[0]),top=raw(...wills.points.at(-1))+.075,bottom=raw(...wills.points[0])+.075,count=10,rise=(top-bottom)/count,landing=3.0,run=.38;
  if(rise>.07&&rise<.23){
   const en=entrance({id:'wills-way',f,top,width:3.3,door:0,landing,count,rise,run,apron:3.2,apronWidth:5.2,sideCheeks:false});
   modeledPathIds.add(wills.id);
   for(const side of[-1,1]){
    rails.push({id:'wills-way-stair-rail',a:f.at(side*1.5,landing-.25),b:f.at(side*1.5,en.end),ha:top,hb:bottom});
    rails.push({id:'wills-way-flared-rail',a:f.at(side*1.5,en.end),b:f.at(side*1.9,en.end+.9),ha:bottom,hb:bottom});
    // Low flared stone benches/retaining cheeks flank the lower court.
    const pts=[[side*1.93,en.end+.2],[side*2.05,en.end+.75],[side*2.35,en.end+1.25],[side*2.5,en.end+1.7]];
    for(let k=0;k<pts.length-1;k++)rails.push({id:'wills-way-bench-wall',a:f.at(...pts[k]),b:f.at(...pts[k+1]),ha:bottom,hb:bottom,stone:true});
   }
   // The OSM route endpoint is snapped to Hamilton's centreline. It is
   // not the gate location. Keep the short court/complete piers landward of
   // the rendered10m carriageway +2m sidewalk on each side. The source axis
   // is unchanged; only the interpreted flight/court partition is corrected.
   const gateD=en.end+1.7,courtHeight=bottom+(raw(...f.at(0,en.end+en.apron))+.07-bottom)*smooth((gateD-en.end)/en.apron);
   gateways.push({id:'class-of-1902',...f,d:gateD,base:courtHeight});
   // Entire source stair skin is replaced, including the lower paved court.
   clipFrames.push({local:f.local,surfaces:en.surfaces});
  }
 }
 // The accepted Zimmerli terrace reaches the eastern corner of this court.
 // Subtract its supported rectangles from new paving instead of stacking two
 // incompatible walking levels. Each remaining convex piece has exact support.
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
 const heightAt=(x,z)=>{
  const original=raw(x,z);if(protectedAt(x,z))return original;let h=original,best=0;
  for(const f of zones){const[u,d]=f.local(x,z);if(d<f.d0||d>f.d1)continue;const w=(1-smooth((Math.abs(u)-f.width/2)/f.shoulder))*smooth((d-f.d0)/1.2);if(w>best){best=w;h=original+(f.height(u,d)-original)*w;}}
  let cut=Infinity;
  for(const s of cells.get(key(Math.floor(x/cellSize),Math.floor(z/cellSize)))||[]){const[u,d]=s.local(x,z);if(inSurface(s,u,d))cut=Math.min(cut,s.height(u,d)-s.cut);}
  return Number.isFinite(cut)?Math.min(h,cut):h;
 };
 const exclude=(x,z,r=0)=>surfaces.some(s=>{const[u,d]=s.local(x,z);return Number.isFinite(u)&&u>=s.u0-r&&u<=s.u1+r&&d>=s.d0-r&&d<=s.d1+r;})||gateways.some(g=>{const[u,d]=g.local(x,z);return Math.abs(Math.abs(u)-2.5)<.65+r&&Math.abs(d-g.d)<.65+r;});
 const pathRenderOverrides=new Map(),roadRenderOverrides=new Map();
 for(const w of ways){const kind=w.tags?.highway;if(!w.points||!['footway','path','steps','pedestrian','service'].includes(kind))continue;let parts=kind==='service'?[w.points]:(sourcePathOverrides.get(w.id)??[w.points]),changed=false;
  for(const f of clipFrames){const next=[];for(const p of parts){const out=clipSourceStrip(p,f.surfaces,f.local,kind==='service'?4:2.4);next.push(...out.segments);changed||=out.changed;}parts=next;}
  if(changed)(kind==='service'?roadRenderOverrides:pathRenderOverrides).set(w.id,parts);
 }
 return{heightAt,surfaces,paths,entries,rails,zones,gateways,exclude,pathRenderOverrides,roadRenderOverrides,modeledPathIds,stats:{entrances:entries.length,surfaces:surfaces.length,willsWayModeled:modeledPathIds.has(320418415),accuracy:'Source XY retained; shallow local stairs, thresholds, ramps and grades interpreted from inspected Rutgers references.'}};
}
export function addHamiltonApproaches(plan,{add,box,circles=[]}){
 for(const s of plan.surfaces){const data=[],uv=[],triangles=THREE.ShapeUtils.triangulateShape(s.vertices.map(v=>new THREE.Vector2(v[0],v[2])),[]);for(const ids of triangles){let[a,b,c]=ids.map(i=>s.vertices[i]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const p of[a,b,c]){data.push(...p);uv.push(p[0],p[2]);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(data,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,s.material);
 }
 for(const en of plan.entries.filter(e=>e.count)){
  for(let k=0;k<en.count;k++){const q=en.at(0,en.landing+(k+.5)*en.run),top=en.top-k*en.rise,h=top-en.bottom+.12;box(q[0],top-h/2-.013,q[1],en.run,h-.026,en.width,'@campusBrownstone',en.edge.angle);}
  const q=en.at(0,(en.door+en.landing)/2),h=en.top-en.bottom+.12;
  box(q[0],en.top-h/2-.013,q[1],en.landing-en.door,h-.026,en.width,'@campusBrownstone',en.edge.angle);
 }
 function tube(a,b,r=.026,mat='@campusMetal'){
  const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),g=new THREE.CylinderGeometry(r,r,A.distanceTo(B),7);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());add(g,mat);
 }
 for(const r of plan.rails){const length=Math.hypot(r.b[0]-r.a[0],r.b[1]-r.a[1]),n=Math.max(1,Math.ceil(length/.22)),angle=Math.atan2(r.b[0]-r.a[0],r.b[1]-r.a[1]);
  for(let i=0;i<=n;i++){const t=i/n;circles.push({x:r.a[0]+(r.b[0]-r.a[0])*t,z:r.a[1]+(r.b[1]-r.a[1])*t,r:r.stone?.14:.035,kind:'hamilton-guard'});}
  if(r.stone){for(let i=0,count=Math.ceil(length/.36);i<count;i++){const t=(i+.5)/count,x=r.a[0]+(r.b[0]-r.a[0])*t,z=r.a[1]+(r.b[1]-r.a[1])*t,h=r.ha+(r.hb-r.ha)*t;box(x,h+.20,z,.30,.50,length/count+.02,'@campusBrownstone',angle);box(x,h+.47,z,.37,.075,length/count+.025,'@campusLimestone',angle);}continue;}
  for(let i=0,count=Math.max(1,Math.ceil(length/1.2));i<=count;i++){const t=i/count,x=r.a[0]+(r.b[0]-r.a[0])*t,z=r.a[1]+(r.b[1]-r.a[1])*t,h=r.ha+(r.hb-r.ha)*t;box(x,h+.46,z,.055,.92,.055,'@campusMetal');}
  for(const h of[.46,.92])tube([r.a[0],r.ha+h,r.a[1]],[r.b[0],r.hb+h,r.b[1]]);
 }
 for(const g of plan.gateways){
  for(const side of[-1,1]){const q=g.at(side*2.5,g.d);box(q[0],g.base+1.48,q[1],.8,2.96,.8,'@campusBrownstone');box(q[0],g.base+3.0,q[1],1.02,.18,1.02,'@campusLimestone');const ball=new THREE.SphereGeometry(.32,12,8);ball.translate(q[0],g.base+3.36,q[1]);add(ball,'@campusBrownstone');circles.push({x:q[0],z:q[1],r:.55,kind:'1902-gate-pier'});}
  // Original open ironwork study: curved bands and small ring infill carry
  // the gate's silhouette without copying the university seal artwork.
  const plane=(u,y,d=g.d)=>{const q=g.at(u,d);return[q[0],g.base+y,q[1]];};
  const archY=u=>3.18+.65*Math.cos(u/2.5*Math.PI/2);
  for(const offset of[0,.34])for(let i=0;i<32;i++){const a=-2.5+i*5/32,b=-2.5+(i+1)*5/32;tube(plane(a,archY(a)+offset),plane(b,archY(b)+offset),.035);}
  for(let u=-2.3;u<=2.31;u+=.29){
   const center=archY(u)+.17;
   for(let i=0;i<12;i++){const a=i*Math.PI/6,b=(i+1)*Math.PI/6;tube(plane(u+Math.cos(a)*.11,center+Math.sin(a)*.11),plane(u+Math.cos(b)*.11,center+Math.sin(b)*.11),.015);}
  }
  // A restrained original radial medallion stands in for the detailed seal;
  // no university emblem image or traced lettering is redistributed.
  for(const face of[-1,1]){
   const q=g.at(0,g.d+face*.045),out=g.at(0,g.d+1),origin=g.at(0,g.d),yaw=Math.atan2(out[0]-origin[0],out[1]-origin[1])+(face<0?Math.PI:0),disc=new THREE.CircleGeometry(.24,24);disc.rotateY(yaw);disc.translate(q[0],g.base+4.05,q[1]);add(disc,'#a8956d');
   for(let i=0;i<16;i++){const a=i*Math.PI/8;tube(plane(Math.cos(a)*.07,4.05+Math.sin(a)*.07,g.d+face*.052),plane(Math.cos(a)*.18,4.05+Math.sin(a)*.18,g.d+face*.052),.009,'#635e48');}
   for(let i=0;i<24;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12;tube(plane(Math.cos(a)*.218,4.05+Math.sin(a)*.218,g.d+face*.054),plane(Math.cos(b)*.218,4.05+Math.sin(b)*.218,g.d+face*.054),.012,'#635e48');}
  }
  const q=g.at(0,g.d);tube(plane(0,3.82),plane(0,3.47),.035);box(q[0],g.base+3.17,q[1],.48,.55,.38,'#a4a993',Math.atan2(g.at(0,g.d+1)[0]-q[0],g.at(0,g.d+1)[1]-q[1]));box(q[0],g.base+3.47,q[1],.57,.09,.48,'@campusMetal');box(q[0],g.base+2.87,q[1],.53,.07,.44,'@campusMetal');
  // Source photograph shows 1902 on the lantern glass. Small original stroke
  // numerals provide that identifier; overhead decoration adds no collision.
  const oval=Array.from({length:17},(_,i)=>[.5+.43*Math.cos(i*Math.PI/8),.5+.5*Math.sin(i*Math.PI/8)]);
  const glyphs={'1':[[[.15,.8],[.5,1],[.5,0]],[[.15,0],[.85,0]]],'9':[oval.map(([x,y])=>[x,y*.6+.4]),[[.93,.7],[.93,.2],[.6,0],[.15,0]]],'0':[oval],'2':[[[.08,.85],[.25,1],[.7,1],[.92,.82],[.88,.65],[.08,0],[.95,0]]]};
  for(const face of[-1,1])for(const[i,digit]of[...'1902'].entries())for(const line of glyphs[digit])for(let k=0;k<line.length-1;k++){
   const a=line[k],b=line[k+1],at=v=>plane(face*(-.175+i*.09+v[0]*.065),3.08+v[1]*.14,g.d+face*.205);tube(at(a),at(b),.0055,'#ede8d6');
  }

 }
 return plan.stats;
}
