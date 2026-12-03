// Section 04: source footprints and routes, photo-informed local entrance work.
// Local risers, ramp runs and grade blends are interpreted, not surveyed.
import * as THREE from 'three';
import {addVanNestPlazaDetails} from './vannest-plaza-details.js';
import {createLandmarks} from './landmarks.js';
import {queensContextAccess} from './queens-context-access.js';
import {planOldQueens,OLD_QUEENS_ID} from './old-queens.js';
import {planKirkpatrick} from './kirkpatrick.js';
import {clipZimmerliSourcePath as clipSourceStrip} from './zimmerli-terrace.js';
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const clean=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p;
function frame(points,index,u){
 const e=createLandmarks({}).edge(points,index),o=e.point(u),a=e.point(u+1),b=e.point(u,1),ux=a[0]-o[0],uz=a[1]-o[1],dx=b[0]-o[0],dz=b[1]-o[1];
 return {edge:e,at:(u,d)=>[o[0]+u*ux+d*dx,o[1]+u*uz+d*dz],local:(x,z)=>[(x-o[0])*ux+(z-o[1])*uz,(x-o[0])*dx+(z-o[1])*dz]};
}
export function planQueensApproaches({ways,terrain}){
 const raw=terrain.heightAt,byId=new Map(ways.map(w=>[w.id,w])),surfaces=[],entries=[],paths=[],rails=[],zones=[],circles=[],clipFrames=[];
 function rect(f,id,u0,u1,d0,d1,height,material='@campusLimestone',cut=.12){
  const h=typeof height==='function'?height:()=>height;
  const s={...f,id,kind:'queens-'+id,u0,u1,d0,d1,height:h,material,cut};
  s.vertices=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(([u,d])=>{const q=f.at(u,d);return[q[0],h(u,d),q[1]];});surfaces.push(s);return s;
 }
 function entry({id,b,edge,u,threshold,width=2.4,landing=.85,door=.08,count=0,rise=.16,run=.33,apron=4,rail=false,points=clean(b.points)}){
  const f=frame(points,edge,u),top=terrain.baseHeightForBuilding(b)+threshold,bottom=top-count*rise,end=landing+count*run,ss=[];
  ss.push(rect(f,id+'-landing',-width/2,width/2,door,landing,top,'@campusLimestone',count?.42:.13));
  for(let k=0;k<count;k++)ss.push(rect(f,id+'-tread-'+k,-width/2,width/2,landing+k*run,landing+(k+1)*run,top-k*rise,'@campusLimestone',.42));
  // Level landing outside the lowest riser, then an eased connection back to
  // source grade. The lateral lawn blend never becomes a building-wide pad.
  const target=(a,d)=>bottom+(raw(...f.at(a,end+apron))+.07-bottom)*smooth((d-end)/apron);
  const slices=Math.ceil(apron/.4);
  for(let k=0;k<slices;k++)ss.push(rect(f,id+'-apron-'+k,-width/2,width/2,end+apron*k/slices,end+apron*(k+1)/slices,target,'@paving',.13));
  zones.push({...f,id,width,d0:door,d1:end+apron,shoulder:5,height:(a,d)=>d<=end?top-.07-(top-bottom)*smooth((d-door)/(end-door)):target(a,d)-.07});
  if(rail&&count>0)for(const sign of[-1,1]){
   const side=sign*(width/2+.045),ha=top,hb=bottom;
   rails.push({id:id+'-landing-rail',a:f.at(side,door),b:f.at(side,landing),ha,hb:ha});
   rails.push({id:id+'-stair-rail',a:f.at(side,landing),b:f.at(side,end),ha,hb});
  }
  const p={id,buildingId:b.id,...f,top,bottom,width,count,rise,landing,door,end,apron,surfaces:ss};entries.push(p);
  paths.push({id,tags:{highway:'footway',source:'Photo-informed local entrance; dimensions interpreted'},points:[f.at(0,end+apron),f.at(0,end),f.at(0,landing),f.at(0,door)]});
  // Only raised architecture needs source-strip masking; apron connections can
  // follow the source roadway grade without deleting a stretch of driveway.
  clipFrames.push({local:f.local,surfaces:ss.filter(s=>s.id.includes('tread')||s.id.endsWith('landing'))});return p;
 }
 const old=byId.get(OLD_QUEENS_ID);
 if(old){const m=planOldQueens(old);for(const e of m.entries){
  const east=e.key==='east';entry({id:'old-queens-'+e.key,b:old,edge:e.edge,u:e.u,threshold:e.threshold,width:east?2.8:e.width,landing:east?1.45:.45,count:east?2:0,rise:.1,run:.28,apron:east?3.6:2.2});
 }}
 const chapel=byId.get(251381943);
 if(chapel){const m=planKirkpatrick(chapel),floor=terrain.baseHeightForBuilding(chapel)+m.floor;
  entry({id:'kirkpatrick-front',b:chapel,edge:8,u:m.front.length/2,threshold:m.floor,width:m.front.length-.62,door:-m.porchDepth+.04,landing:.28,count:3,rise:.17,run:.32,apron:2.4});
  entry({id:'kirkpatrick-east',b:chapel,edge:5,u:m.entries.east.u,threshold:m.floor,width:2.45,landing:1.1,count:10,rise:.15,run:.34,apron:8,rail:true});
  entry({id:'kirkpatrick-north',b:chapel,edge:4,u:m.entries.north.u,threshold:m.floor,width:2.25,landing:.6,count:4,rise:.15,run:.32,apron:4,rail:true});
  // Historical FCA shows a returning northwest ramp bounded by low stone
  // cheeks. Its two runs and dimensions are interpreted inside this local court.
  const f=frame(m.points,3,m.entries.northwest.u),half=floor-.21,bottom=floor-.42,ss=[];
  ss.push(rect(f,'kirkpatrick-ramp-door',-.75,.75,.06,1.65,floor));
  ss.push(rect(f,'kirkpatrick-ramp-upper',0,5,.15,1.65,u=>floor-.21*u/5,'@paving'));
  ss.push(rect(f,'kirkpatrick-ramp-turn',5,6.5,.15,3.3,half,'@paving'));
  ss.push(rect(f,'kirkpatrick-ramp-lower',0,5,1.8,3.3,u=>bottom+.21*u/5,'@paving'));
  const apron=(u,d)=>bottom+(raw(...f.at(-4,d))+.07-bottom)*smooth(-u/4);
  for(let i=0;i<10;i++)ss.push(rect(f,'kirkpatrick-ramp-apron-'+i,-(i+1)*.4,-i*.4,1.8,3.3,apron,'@paving'));
  zones.push({...f,id:'kirkpatrick-ramp-grade',width:15,d0:.06,d1:7.3,shoulder:3,height:(u,d)=>{const t=1-smooth((d-3.3)/4);return raw(...f.at(u,d))*(1-t)+(bottom-.07)*t;}});
  for(const [a,b,ha,hb]of [[[0,3.36],[5,3.36],bottom,half],[[5,3.36],[6.56,3.36],half,half],[[6.56,.15],[6.56,3.36],half,half],[[0,1.72],[5,1.72],floor,half]])rails.push({id:'kirkpatrick-ramp-guard',a:f.at(...a),b:f.at(...b),ha,hb,stone:true});
  paths.push({id:'kirkpatrick-northwest-ramp',tags:{highway:'footway',source:'Rutgers FCA 2013 return-ramp arrangement; unmeasured dimensions'},points:[f.at(-4,2.55),f.at(0,2.55),f.at(5.75,2.55),f.at(5.75,.9),f.at(0,.9),f.at(0,.08)]});
  clipFrames.push({local:f.local,surfaces:ss.filter(s=>!s.id.includes('apron'))});
 }
 // Section07: local thresholds connect to the same natural-grade field used
 // for movement. Source outlines stay unchanged; no whole-building platforms.
 for(const id of[251381757,251382376,251382275]){
  const b=byId.get(id);if(!b)continue;const m=queensContextAccess(b),kind=m.model.kind;
  if(kind==='geology'){
   entry({id:'geology-front',b,points:m.points,edge:m.edge,u:m.u,threshold:1.55,width:3.35,door:.23,landing:2.35,count:8,rise:.18,run:.34,apron:3,rail:true});
   const e=createLandmarks({}).edge(m.points,2);
   entry({id:'geology-side',b,points:m.points,edge:2,u:e.length/2,threshold:1.55,width:2.5,door:.23,landing:1.15,count:8,rise:.18,run:.31,apron:2.5,rail:true});
  }else if(kind==='vanNest'){
   const en=entry({id:'van-nest-front',b,points:m.points,edge:m.edge,u:m.u,threshold:.32,width:4.45,door:.12,landing:2.65,count:4,rise:.15,run:.38,apron:8,rail:false});
   // Side ramp joins the same upper landing and the mapped lateral path. The
   // straight central staircase remains open between capped stone cheeks.
   const f=en,top=en.top,bottom=en.bottom,ss=[],rampEnd=9;
   ss.push(rect(f,'van-nest-ramp-top',-3.15,-1.8,.12,2.6,top,'@paving'));
   for(let k=0;k<18;k++){const a=-3.15-(rampEnd-3.15)*k/18,c=-3.15-(rampEnd-3.15)*(k+1)/18;
    ss.push(rect(f,'van-nest-ramp-'+k,c,a,.55,2.3,(u,d)=>top-.6*smooth((-u-3.15)/(rampEnd-3.15)),'@paving'));
   }
   for(let k=0;k<10;k++){const a=-rampEnd-k*.3,c=a-.3;
    ss.push(rect(f,'van-nest-ramp-join-'+k,c,a,.55,2.3,(u,d)=>bottom+(raw(...f.at(-12,d))+.07-bottom)*smooth((-u-rampEnd)/3),'@paving'));
   }
   zones.push({...f,id:'van-nest-ramp-grade',width:26,d0:.12,d1:6,shoulder:3,height:(u,d)=>{
    const target=u> -3.15?top:u>=-rampEnd?top-.6*smooth((-u-3.15)/(rampEnd-3.15)):bottom;
    return target-.10+(raw(...f.at(u,d))-(target-.10))*smooth((d-2.3)/3.7);
   }});
   clipFrames.push({local:f.local,surfaces:ss});
   paths.push({id:'van-nest-side-ramp',tags:{highway:'footway',source:'Photo-informed Class of1957 plaza ramp; interpreted dimensions'},points:[f.at(-12,1.4),f.at(-9,1.4),f.at(-3.15,1.4),f.at(0,1.4)]});
   // Guard tops and collision follow every exposed edge, including the stair
   // returns. Preserve the ramp opening and central stair route.
   rails.push({id:'van-nest-left-landing',a:f.at(2.38,.15),b:f.at(2.38,2.65),ha:top,hb:top,stone:true});
   for(const side of[-1,1])rails.push({id:'van-nest-stair-cheek',a:f.at(side*2.38,2.65),b:f.at(side*2.38,en.end),ha:top,hb:bottom,stone:true});
   for(const d of[.43,2.43])rails.push({id:'van-nest-ramp-cheek',a:f.at(-3.15,d),b:f.at(-9,d),ha:top,hb:bottom,stone:true});
  }else{
   entry({id:'schanck-portico',b,points:m.points,edge:m.edge,u:m.u,threshold:.24,width:2.25,door:.14,landing:1.65,count:3,rise:.10,run:.32,apron:4.5,rail:false});
  }
 }
 // The official Fall2026 plan and May2026 photograph agree on this circular
 // clearing at the mapped axial path end. Radius/material joints are estimates.
 const axial=byId.get(320418406);
 if(axial){const q=axial.points.at(-1),radius=3.0;circles.push({id:'old-queens-flagstone-circle',point:q,radius});
  const f={at:(u,d)=>[q[0]+u,q[1]+d],local:(x,z)=>[x-q[0],z-q[1]]};
  for(let i=0;i<48;i++){
   const a=i*Math.PI/24,b=(i+1)*Math.PI/24,points=[[0,0],[Math.sin(a)*radius,Math.cos(a)*radius],[Math.sin(b)*radius,Math.cos(b)*radius]],vertices=points.map(p=>{const w=f.at(...p);return[w[0],raw(...w)+.075,w[1]];});
   // Triangle support is barycentric; no invisible square surrounds the circle.
   const A=vertices[0],B=vertices[1],C=vertices[2],det=(B[0]-A[0])*(C[2]-A[2])-(B[2]-A[2])*(C[0]-A[0]);
   const local=(x,z)=>{const u=((x-A[0])*(C[2]-A[2])-(z-A[2])*(C[0]-A[0]))/det,d=((B[0]-A[0])*(z-A[2])-(B[2]-A[2])*(x-A[0]))/det;return u>=-1e-8&&d>=-1e-8&&u+d<=1+1e-8?[u,d]:[Infinity,Infinity];};
   surfaces.push({id:'flagstone-circle-'+i,kind:'queens-circle',u0:0,u1:1,d0:0,d1:1,local,at:(u,d)=>[A[0]+u*(B[0]-A[0])+d*(C[0]-A[0]),A[2]+u*(B[2]-A[2])+d*(C[2]-A[2])],height:(u,d)=>A[1]+u*(B[1]-A[1])+d*(C[1]-A[1]),vertices,material:i%3===0?'#848982':'#90958c',cut:.12});
  }
 }
 const cellSize=8,cells=new Map(),cellKey=(x,z)=>`${x},${z}`;
 for(const s of surfaces){const xs=s.vertices.map(v=>v[0]),zs=s.vertices.map(v=>v[2]);for(let x=Math.floor((Math.min(...xs)-1)/cellSize);x<=Math.floor((Math.max(...xs)+1)/cellSize);x++)for(let z=Math.floor((Math.min(...zs)-1)/cellSize);z<=Math.floor((Math.max(...zs)+1)/cellSize);z++){const key=cellKey(x,z);if(!cells.has(key))cells.set(key,[]);cells.get(key).push(s);}}
 const nearby=(x,z)=>cells.get(cellKey(Math.floor(x/cellSize),Math.floor(z/cellSize)))||[];
 const inSurface=(s,u,d)=>Number.isFinite(u)&&u>=s.u0-1e-8&&u<=s.u1+1e-8&&d>=s.d0-1e-8&&d<=s.d1+1e-8;
 const graded=(x,z)=>{
  const original=raw(x,z);let delta=0,weight=0;
  for(const f of zones){const[u,d]=f.local(x,z);if(d<f.d0||d>f.d1)continue;const w=(1-smooth((Math.abs(u)-f.width/2)/f.shoulder))*smooth((d-f.d0)/1.25);if(w>weight){weight=w;delta=(f.height(u,d)-original)*w;}}
  return original+delta;
 };
 const heightAt=(x,z)=>{
  let h=graded(x,z),cut=Infinity;
  for(const s of nearby(x,z)){const[u,d]=s.local(x,z);if(inSurface(s,u,d))cut=Math.min(cut,s.height(u,d)-s.cut);
   else if(s.cut>.4&&Number.isFinite(u)){const gap=Math.hypot(Math.max(s.u0-u,0,u-s.u1),Math.max(s.d0-d,0,d-s.d1));if(gap<.85){const top=s.height(clamp(u,s.u0,s.u1),clamp(d,s.d0,s.d1))-.42;h=Math.min(h,h+(top-h)*(1-smooth(gap/.85)));}}
  }
  return Number.isFinite(cut)?Math.min(h,cut):h;
 };
 const plaza=entries.find(e=>e.id==='van-nest-front');
 const plazaPocket=(x,z,r=0)=>{if(!plaza)return false;const[u,d]=plaza.local(x,z);return Math.abs(u)>=2.7-r&&Math.abs(u)<=5+r&&d>=5-r&&d<=11.6+r;};
 const exclude=(x,z,r=0)=>plazaPocket(x,z,r)||surfaces.some(s=>{const[u,d]=s.local(x,z);return Number.isFinite(u)&&u>=s.u0-r&&u<=s.u1+r&&d>=s.d0-r&&d<=s.d1+r;});
 const pathRenderOverrides=new Map(),roadRenderOverrides=new Map();
 for(const way of ways){const kind=way.tags?.highway;if(!way.points||!['footway','path','steps','pedestrian','service'].includes(kind))continue;let parts=[way.points],changed=false;
  for(const f of clipFrames){const next=[];for(const p of parts){const out=clipSourceStrip(p,f.surfaces,f.local,kind==='service'?4:kind==='pedestrian'?4:2.4);next.push(...out.segments);changed||=out.changed;}parts=next;}
  if(changed)(kind==='service'?roadRenderOverrides:pathRenderOverrides).set(way.id,parts);
 }
 return{heightAt,surfaces,paths,entries,rails,circles,zones,exclude,pathRenderOverrides,roadRenderOverrides,modeledPathIds:new Set(),stats:{entrances:entries.length,surfaces:surfaces.length,accuracy:'OSM routes retained; localized thresholds, risers, ramp dimensions and grades interpreted from Rutgers photos, not a survey.'}};
}
export function addQueensApproaches(plan,{add,box,circles=[]}){
 for(const s of plan.surfaces){const vertices=s.vertices,indices=vertices.length===3?[[0,1,2]]:[[0,1,2],[0,2,3]],data=[],uv=[];
  for(const t of indices){let[a,b,c]=t.map(i=>vertices[i]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const p of[a,b,c]){data.push(...p);uv.push(p[0],p[2]);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(data,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,s.material);
 }
 // Stair risers and cheeks are structural geometry, not a soil cliff. Side
 // guard collision follows its full visible line, not just isolated posts.
 for(const e of plan.entries.filter(e=>e.count)){
  const run=(e.end-e.landing)/e.count;
  for(let k=0;k<e.count;k++){
   const q=e.at(0,e.landing+(k+.5)*run),top=e.top-k*e.rise,h=top-e.bottom+.12;
   box(q[0],top-h/2-.0125,q[1],run,h-.025,e.width,'@campusBrownstone',e.edge.angle);
  }
  const q=e.at(0,(e.door+e.landing)/2),h=e.top-e.bottom+.12;
  box(q[0],e.top-h/2-.0125,q[1],e.landing-e.door,h-.025,e.width,'@campusBrownstone',e.edge.angle);
 }
 for(const r of plan.rails){const length=Math.hypot(r.b[0]-r.a[0],r.b[1]-r.a[1]),n=Math.max(1,Math.ceil(length/.22));
  for(let i=0;i<=n;i++){const t=i/n;circles.push({x:r.a[0]+(r.b[0]-r.a[0])*t,z:r.a[1]+(r.b[1]-r.a[1])*t,r:r.stone?.12:.035,kind:'queens-guard'});}
  if(r.stone){const count=Math.ceil(length/.4);for(let i=0;i<count;i++){const t=(i+.5)/count,x=r.a[0]+(r.b[0]-r.a[0])*t,z=r.a[1]+(r.b[1]-r.a[1])*t,h=r.ha+(r.hb-r.ha)*t;box(x,h+.22,z,.26,.55,length/count+.02,'@campusBrownstone',Math.atan2(r.b[0]-r.a[0],r.b[1]-r.a[1]));box(x,h+.51,z,.32,.09,length/count+.025,'@campusBrownstone',Math.atan2(r.b[0]-r.a[0],r.b[1]-r.a[1]));}continue;}
  const posts=Math.max(1,Math.ceil(length/1.25));for(let i=0;i<=posts;i++){const t=i/posts,q=[r.a[0]+(r.b[0]-r.a[0])*t,r.a[1]+(r.b[1]-r.a[1])*t],h=r.ha+(r.hb-r.ha)*t;box(q[0],h+.46,q[1],.055,.92,.055,'@campusMetal');}
  for(const rise of[.46,.92]){const a=new THREE.Vector3(r.a[0],r.ha+rise,r.a[1]),b=new THREE.Vector3(r.b[0],r.hb+rise,r.b[1]),g=new THREE.CylinderGeometry(.026,.026,a.distanceTo(b),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize()));g.translate(...a.add(b).multiplyScalar(.5).toArray());add(g,'@campusMetal');}
 }
 const plazaDetails=addVanNestPlazaDetails(plan,{add,box,circles});
 return {...plan.stats,plazaDetails};
}
