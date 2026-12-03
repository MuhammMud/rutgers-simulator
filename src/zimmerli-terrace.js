// Hamilton terrace/ramp layout is an original interpretation of official
// photographs (including August 2024) and current accessibility guidance.
// Stair counts, widths and ramp runs are estimates, not an accessibility survey.
import * as THREE from 'three';
import {inside,segmentDistance} from './physics.js';
import {planZimmerli,ZIMMERLI_ID} from './zimmerli-landmark.js';
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
// Clip only the rendered source strip where authored paving already exists.
// Source coordinates, routing and attribution stay unchanged. Expand masks in
// the strip's perpendicular direction so its full width clears the treads.
export function clipZimmerliSourcePath(points,surfaces,local,width=2.4){
 const segments=[];let current=[],changed=false;
 const append=q=>{if(!current.length||Math.hypot(q[0]-current.at(-1)[0],q[1]-current.at(-1)[1])>1e-7)current.push(q);};
 const flush=()=>{if(current.length>1)segments.push(current);current=[];};
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],la=local(...a),lb=local(...b),du=lb[0]-la[0],dd=lb[1]-la[1],length=Math.hypot(du,dd);
  if(length<1e-8)continue;
  const marginU=Math.abs(dd/length)*width/2+.015,marginD=Math.abs(du/length)*width/2+.015,intervals=[];
  for(const s of surfaces){
   let lo=0,hi=1;
   for(const [start,delta,min,max] of [[la[0],du,s.u0-marginU,s.u1+marginU],[la[1],dd,s.d0-marginD,s.d1+marginD]]){
    if(Math.abs(delta)<1e-10){if(start<min||start>max){lo=1;hi=0;break;}}
    else{const t0=(min-start)/delta,t1=(max-start)/delta;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));}
   }
   if(hi>lo+1e-9)intervals.push([lo,hi]);
  }
  intervals.sort((a,b)=>a[0]-b[0]);const merged=[];
  for(const span of intervals){const last=merged.at(-1);if(last&&span[0]<=last[1]+1e-8)last[1]=Math.max(last[1],span[1]);else merged.push([...span]);}
  const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];let cursor=0;
  for(const [lo,hi] of merged){changed=true;if(lo>cursor+1e-9){append(at(cursor));append(at(lo));}flush();cursor=hi;}
  if(cursor<1-1e-9){append(at(cursor));append(at(1));}else flush();
 }
 flush();
 // A sub-metre remnant between adjacent authored pieces is just a sliver of
 // the old strip, not a useful sidewalk connection. Preserve both route ends.
 const kept=segments.filter(part=>Math.hypot(part[0][0]-points[0][0],part[0][1]-points[0][1])<1e-7||Math.hypot(part.at(-1)[0]-points.at(-1)[0],part.at(-1)[1]-points.at(-1)[1])<1e-7||part.reduce((sum,q,i)=>sum+(i?Math.hypot(q[0]-part[i-1][0],q[1]-part[i-1][1]):0),0)>.75);
 return {changed,segments:kept};
}
export function planZimmerliTerrace({ways,terrain}){
 const b=ways.find(b=>b.id===ZIMMERLI_ID);if(!b)return {heightAt:terrain.heightAt,surfaces:[],paths:[],pathRenderOverrides:new Map(),exclude:()=>false,stats:{surfaces:0}};
 const model=planZimmerli(b),raw=terrain.heightAt,base=terrain.baseHeightForBuilding(b),top=base+model.threshold,at=model.at;
 const local=(x,z)=>{const q=model.local([x,z]);return[q.u,-q.v];},surfaces=[],walls=[],rails=[];
 const rect=(id,u0,u1,d0,d1,height,material='@paving')=>{
  const h=typeof height==='function'?height:()=>height;
  const s={id,kind:'zimmerli-'+id,u0,u1,d0,d1,at,local,height:h,material};
  s.vertices=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(([u,d])=>{const q=at(u,d);return[q[0],h(u,d),q[1]]});surfaces.push(s);return s;
 };
 // An uninterrupted floor through the carved canopy pocket joins the landing.
 rect('entry-pocket',-2.8,2.65,-3.45,0,top,'@campusLimestone');
 rect('upper-landing',-3.6,4,0,2.35,top,'@paving');
 rect('terrace',4,21,0,4.2,top,'@paving');
 for(let k=0;k<6;k++)rect('lower-tread-'+k,-3.6,3.6,7.8-(k+1)*.45,7.8-k*.45,base+(k+1)*.15,'@campusLimestone');
 rect('middle-landing',-3.6,3.6,3.7,5.1,base+.9,'@paving');
 for(let k=0;k<3;k++)rect('upper-tread-'+k,-3.6,3.6,3.7-(k+1)*.45,3.7-k*.45,base+.9+(k+1)*.15,'@campusLimestone');
 // Two long runs beside the left terrace keep the rise gradual. A level turn
 // and top landing explicitly connect both runs; they are not decorative ramps.
 rect('ramp-lower',5.6,20,6,7.6,(u)=>base+.675*(20-u)/14.4,'@paving');
 rect('ramp-turn',4,5.6,4.3,7.6,base+.675,'@paving');
 rect('ramp-upper',5.6,20,4.3,5.9,(u)=>base+.675+.675*(u-5.6)/14.4,'@paving');
 rect('ramp-top',20,21,4.1,5.9,top,'@paving');
 rect('ramp-start',20,22,6,7.6,base,'@paving');
 // Blend the apron ends into the real sidewalk over a short gentle run. This
 // captures existing terrain before world wiring wraps heightAt with this plan.
 rect('stair-apron',-3.6,3.6,7.8,10.2,(u,d)=>base+(raw(...at(u,10.2))+.08-base)*smooth((d-7.8)/2.4),'@paving');
 rect('ramp-apron',22,24,6,7.6,(u,d)=>base+(raw(...at(24,d))+.08-base)*smooth((u-22)/2),'@paving');
 const rail=(a,c,ha,hc,mesh=false,id=null)=>rails.push({a,c,ha,hc,mesh,id});
 // Open ends align with the actual stairs/ramp/terrace connections.
 rail([5.6,7.67],[20,7.67],base+.675,base,true);
 rail([5.6,5.95],[20,5.95],base+.675,top,false);
 rail([3.92,4.3],[3.92,7.6],base+.675,base+.675,true);
 rail([4,4.22],[19.8,4.22],top,top,true);
 rail([21.08,-.07],[21.08,5.97],top,top,true,'terrace-outer-guard');
 rail([21.08,5.97],[20,5.97],top,top,true,'ramp-top-end-guard');
 rail([3.92,7.67],[5.6,7.67],base+.675,base+.675,true,'ramp-turn-end-guard');
 for(const u of[-3.67,3.67]){
  rail([u,7.8],[u,5.1],base+.15,base+.9);rail([u,5.1],[u,3.7],base+.9,base+.9);rail([u,3.7],[u,2.35],base+1.05,top);
 }
 // Continue the stair-side barrier along the exposed upper landing and
 // return it into the canopy-side masonry. Reference photos establish guarded
 // raised edges; this precise continuation is interpreted for our authored
 // landing, not claimed as a measured reproduction of the 2024 guard layout.
 rail([-3.67,2.35],[-3.67,0],top,top,true,'upper-landing-guard');
 rail([-3.67,0],[-2.85,0],top,top,true,'upper-landing-return');
 // The canopy-side grass pocket is outside the raised walking surface too.
 // Continue from the recessed doorway wall around the pocket and all the way
 // to the terrace end; a stair-side return alone leaves this long edge open.
 rail([2.72,-3.65],[2.72,-.07],top,top,true,'entry-pocket-garden-guard');
 rail([2.72,-.07],[21.08,-.07],top,top,true,'terrace-garden-guard');
 // Model local retaining edges as architecture, not sudden grassy cliffs.
 for(const [a,c,ha,hc] of [[[4,4.2],[20,4.2],top,top],[[21,0],[21,4.2],top,top],[[-3.6,0],[-3.6,2.35],top,top],[[2.65,-3.45],[2.65,0],top,top],[[2.65,0],[21,0],top,top]])walls.push({a,c,ha,hc});
 const inSurface=(s,u,d)=>u>=s.u0-1e-7&&u<=s.u1+1e-7&&d>=s.d0-1e-7&&d<=s.d1+1e-7;
 // The coarse terrain mesh needs room beneath discrete treads. Exact walking
 // and visible elevations stay on surfaces; only the concealed soil is lowered.
 const underfill=s=>s.id.includes('tread')||['middle-landing','upper-landing','entry-pocket'].includes(s.id)?.42:.13;
 const heightAt=(x,z)=>{
  const [u,d]=local(x,z),original=raw(x,z);let insideHeight=Infinity,marginHeight=original;
  for(const s of surfaces){
   const uu=Math.max(s.u0,Math.min(s.u1,u)),dd=Math.max(s.d0,Math.min(s.d1,d)),cut=s.height(uu,dd)-underfill(s);
   if(inSurface(s,u,d)){insideHeight=Math.min(insideHeight,cut);continue;}
   const distance=Math.hypot(u-uu,d-dd),margin=underfill(s)>.2?1.05:.45;
   if(distance<margin){const weight=1-smooth(distance/margin);marginHeight=Math.min(marginHeight,original+(Math.min(original,cut)-original)*weight);}
  }
  return insideHeight<Infinity?Math.min(insideHeight,marginHeight<original-1e-7?marginHeight:Infinity):marginHeight;
 };
 const exclude=(x,z,r=0)=>{const[u,d]=local(x,z);return surfaces.some(s=>u>=s.u0-r&&u<=s.u1+r&&d>=s.d0-r&&d<=s.d1+r);};
 const paths=[{id:'zimmerli-main-entry',tags:{highway:'footway',source:'Photo-informed steps/landings; estimated dimensions'},points:[at(0,10.2),at(0,7.8),at(0,5.1),at(0,3.7),at(0,0),model.doorPoint]},
 {id:'zimmerli-left-ramp',tags:{highway:'footway',source:'Official accessibility confirms left ramp; run geometry is interpreted'},points:[at(24,6.8),at(20,6.8),at(4.8,6.8),at(4.8,5.1),at(20.5,5.1),at(20.5,3.45),at(4.6,3.45),at(4.6,1.5),at(0,1.5),model.doorPoint]}];
 const pathRenderOverrides=new Map();
 for(const way of ways){
  if(!['footway','path','pedestrian','steps'].includes(way.tags?.highway)||!way.points)continue;
  const clipped=clipZimmerliSourcePath(way.points,surfaces,local,way.tags.highway==='pedestrian'?4:2.4);
  if(clipped.changed)pathRenderOverrides.set(way.id,clipped.segments);
 }
 return {model,base,top,raw,at,local,surfaces,walls,rails,heightAt,paths,pathRenderOverrides,exclude,entranceAnchorPoint:model.entranceAnchorPoint,stats:{surfaces:surfaces.length,stairs:9,rampRise:model.threshold,rampRun:28.8,accuracy:'Photo-informed original terrace geometry; 2024 furniture/mesh railing, current left-access-ramp arrangement, estimated dimensions and heights; continuous garden-pocket, landing and ramp-end guards are interpreted to match the authored exposed edges.'}};
}
export function addZimmerliTerrace(plan,api){
 if(!plan.model)return;const{box,add,circles=[]}=api,{at,top}=plan;
 const face=(points,mat)=>{
  const g=new THREE.BufferGeometry(),pos=[],uv=[];
  for(const indices of [[0,1,2],[0,2,3]]){
   const ids=[...indices],a=points[ids[0]],b=points[ids[1]],c=points[ids[2]],ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
   if(ny<0)[ids[1],ids[2]]=[ids[2],ids[1]];
   const faces=Math.abs(ny)<1e-8?[ids,[...ids].reverse()]:[ids];
   for(const triangle of faces)for(const i of triangle){pos.push(...points[i]);uv.push(points[i][0],points[i][2]);}
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,mat);
 };
 for(const s of plan.surfaces){
  // Four corners are planar for ramps; a few longitudinal samples preserve
  // the smooth apron transition in both rendering and the support function.
  const slicesU=s.id==='ramp-apron'?8:1,slicesD=s.id==='stair-apron'?8:1;
  for(let i=0;i<slicesU;i++)for(let j=0;j<slicesD;j++){
   const a=s.u0+(s.u1-s.u0)*i/slicesU,c=s.u0+(s.u1-s.u0)*(i+1)/slicesU,d=s.d0+(s.d1-s.d0)*j/slicesD,f=s.d0+(s.d1-s.d0)*(j+1)/slicesD;
   face([[a,d],[c,d],[c,f],[a,f]].map(([u,d])=>{const q=at(u,d);return[q[0],s.height(u,d),q[1]]}),s.material);
  }
  // Visible riser faces follow the exact tread support elevations.
  if(s.id.includes('tread')){const q0=at(s.u0,s.d1),q1=at(s.u1,s.d1),h=s.height(0,0);face([[q0[0],h-.15,q0[1]],[q1[0],h-.15,q1[1]],[q1[0],h,q1[1]],[q0[0],h,q0[1]]],'@campusLimestone');}
 }
 for(const w of plan.walls){const a=at(...w.a),b=at(...w.c),lowA=Math.min(plan.raw(...a)-.15,w.ha-.2),lowB=Math.min(plan.raw(...b)-.15,w.hc-.2);face([[a[0],lowA,a[1]],[b[0],lowB,b[1]],[b[0],w.hc,b[1]],[a[0],w.ha,a[1]]],'@campusRedstone');}
 const beam=(a,b,r,material)=>{const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av),g=new THREE.CylinderGeometry(r,r,delta.length(),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));g.translate(...av.add(bv).multiplyScalar(.5).toArray());add(g,material);};
 for(const rail of plan.rails){
  const a=at(...rail.a),b=at(...rail.c),length=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(length/1.7),point=(t,y)=>[a[0]+(b[0]-a[0])*t,rail.ha+(rail.hc-rail.ha)*t+y,a[1]+(b[1]-a[1])*t];
  for(let k=0;k<=n;k++){const p=point(k/n,0);beam(p,point(k/n,1.02),.027,'#aeb7ad');}
  // Horizontal rails/infill are continuous barriers, not just isolated posts.
  // Sample their visible centreline closely enough to prevent walking between
  // posts, keeping the narrow tube-sized radius and the open route ends.
  const collisionCount=Math.ceil(length/.24);
  for(let k=0;k<=collisionCount;k++){const p=point(k/collisionCount,0);circles.push({x:p[0],z:p[2],r:.035});}
  for(const h of[.18,.62,1.02])beam(point(0,h),point(1,h),.024,'#b6c0b5');
  if(rail.mesh){for(let h=.3;h<.95;h+=.16)beam(point(0,h),point(1,h),.009,'#909b90');for(let u=.25;u<length;u+=.25)beam(point(u/length,.19),point(u/length,.94),.008,'#909b90');}
 }
 const localBox=(u,d,y,w,h,depth,mat)=>{const q=at(u,d);box(q[0],y,q[1],w,h,depth,mat,plan.model.frontNormal);};
 // Small black patio furniture and pots are supported by the level terrace;
 // none lies in the entry, ramp or turning landings.
 for(const u of[8.3,15.8]){
  const q=at(u,1.7),g=new THREE.CylinderGeometry(.9,.9,.09,24);g.translate(q[0],top+.76,q[1]);add(g,'#34413b');
  localBox(u,1.7,top+.38,.12,.76,.12,'#37463e');
  for(const side of[-1,1]){localBox(u+side*1.18,1.7,top+.47,.56,.08,.64,'#3c4840');localBox(u+side*1.45,1.7,top+.76,.06,.58,.64,'#3c4840');for(const d of[-.23,.23])localBox(u+side*1.18,1.7+d,top+.23,.04,.46,.04,'#37463e');}
  const pole=new THREE.CylinderGeometry(.025,.025,2.38,8);pole.translate(q[0],top+1.19,q[1]);add(pole,'#38473e');const umbrella=new THREE.ConeGeometry(1.48,.42,10);umbrella.translate(q[0],top+2.52,q[1]);add(umbrella,'#34453b');circles.push({x:q[0],z:q[1],r:.95});
 }
 for(const [u,d] of[[6,.8],[19.3,1]]){
  const q=at(u,d),pot=new THREE.CylinderGeometry(.48,.36,.67,12);pot.translate(q[0],top+.335,q[1]);add(pot,'#b9bda9');const soil=new THREE.CylinderGeometry(.43,.43,.025,12);soil.translate(q[0],top+.68,q[1]);add(soil,'#65573e');
  for(let k=0;k<9;k++){const a=k*2.4,r=.13+.17*(k%3)/2,g=new THREE.IcosahedronGeometry(.16,1);g.scale(1,.7,1);g.translate(q[0]+Math.cos(a)*r,top+.76+(k%2)*.08,q[1]+Math.sin(a)*r);add(g,k%4===0?'#b95755':'#688254');}circles.push({x:q[0],z:q[1],r:.5});
 }
}
