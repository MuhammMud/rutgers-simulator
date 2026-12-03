import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';

// Rutgers FCA and EDA exterior photos establish a raised front entrance, central
// stairs and a ramp approaching from the Student Center side. All dimensions
// here are a photo-informed study, NOT measured grades or accessibility advice.
export const GYM_ENTRANCE_RISE=.8;
export function planGymApproach(points,{terrain=()=>0,baseHeight=0}={}){
 const edge=createLandmarks({}).edge(points,14),origin=edge.point(0),end=edge.point(edge.length),outside=edge.point(0,1);
 const tangent=[(end[0]-origin[0])/edge.length,(end[1]-origin[1])/edge.length],normal=[outside[0]-origin[0],outside[1]-origin[1]];
 const local=(x,z)=>[(x-origin[0])*tangent[0]+(z-origin[1])*tangent[1],(x-origin[0])*normal[0]+(z-origin[1])*normal[1]];
 const at=(u,d)=>edge.point(u,d),center=edge.length*.5,base=baseHeight+.1,top=base+GYM_ENTRANCE_RISE;
 const ground=(u,d)=>terrain(...at(u,d)),smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 // The shared triangulated grid is used for BOTH the mesh and support sampling,
 // so curved apron blends do not put the camera below their rendered surface.
 const make=(kind,u0,u1,d0,d1,height,subdivide=false)=>{
  const nu=subdivide?Math.max(1,Math.ceil((u1-u0)/.8)):1,nd=subdivide?Math.max(1,Math.ceil((d1-d0)/.8)):1;
  const grid=Array.from({length:nd+1},(_,j)=>Array.from({length:nu+1},(_,i)=>height(u0+(u1-u0)*i/nu,d0+(d1-d0)*j/nd)));
  const sampled=(u,d)=>{
   const a=Math.max(0,Math.min(nu,(u-u0)/(u1-u0)*nu)),b=Math.max(0,Math.min(nd,(d-d0)/(d1-d0)*nd));
   const i=Math.min(nu-1,Math.floor(a)),j=Math.min(nd-1,Math.floor(b)),x=a-i,z=b-j;
   const h00=grid[j][i],h10=grid[j][i+1],h11=grid[j+1][i+1],h01=grid[j+1][i];
   return x>=z?h00+(h10-h00)*x+(h11-h10)*z:h00+(h11-h01)*x+(h01-h00)*z;
  };
  return {kind,u0,u1,d0,d1,height:sampled,local,at,grid,nu,nd};
 };
 const landing=make('landing',center-6.6,center+6.6,.16,2.5,()=>top),surfaces=[landing];
 // Seven shallow risers and the full three-door flight read in FCA42; metres
 // remain interpreted. Keep the shared .8m threshold instead of steepening it.
 const count=7,tread=.36,stairHalf=5.75,stairEnd=2.5+count*tread;
 for(let i=0;i<count;i++){const h=top-i*GYM_ENTRANCE_RISE/count;surfaces.push(make('step',center-stairHalf,center+stairHalf,2.5+i*tread,2.5+(i+1)*tread,()=>h));}
 const rampStart=landing.u1,rampEnd=Math.min(edge.length-2,rampStart+11.2);
 surfaces.push(make('ramp',rampStart,rampEnd,.55,2.5,u=>top-GYM_ENTRANCE_RISE*(u-rampStart)/(rampEnd-rampStart)));
 // Aprons blend the local building datum back to actual terrain. Their extents
 // remain interpreted, but their distant and lateral edges have no rigid seam.
 // Photo-visible central paved approach connects the steps to the existing
 // College Avenue sidewalk (road center is about d32, pavement edge about d26).
 // Width/endpoints are interpreted; this is not an OSM-mapped path.
 const apron0=center-stairHalf-.35,apron1=center+stairHalf+.35;
 const apronHeight=(u,d)=>{const t=smooth((d-stairEnd)/(25.3-stairEnd));return base*(1-t)+ground(u,d)*t;};
 const apron=make('apron',apron0,apron1,stairEnd,25.3,apronHeight,true);surfaces.push(apron);
 for(const side of [-1,1]){
  const inner=side<0?apron0:apron1,outer=inner+side*1.5;
  surfaces.push(make('feather',Math.min(inner,outer),Math.max(inner,outer),stairEnd,25.3,(u,d)=>{
   const t=smooth(Math.abs(u-inner)/1.5);return apron.height(inner,d)*(1-t)+ground(u,d)*t;
  },true));
 }
 const rampTailEnd=Math.min(edge.length-.25,rampEnd+4.5);
 const tail=make('apron',rampEnd,rampTailEnd,.55,2.5,(u,d)=>{const t=smooth((u-rampEnd)/(rampTailEnd-rampEnd));return base*(1-t)+ground(u,d)*t;},true);surfaces.push(tail);
 for(const side of [-1,1]){
  const inner=side<0?.55:2.5,outer=inner+side*.8;
  surfaces.push(make('feather',rampEnd,rampTailEnd,Math.min(inner,outer),Math.max(inner,outer),(u,d)=>{
   const t=smooth(Math.abs(d-inner)/.8);return tail.height(u,inner)*(1-t)+ground(u,d)*t;
  },true));
 }
 // A local ground envelope follows the approach instead of flattening the
 // whole historic building. Lower ground beneath treads; ease grass shoulders
 // back into the source grade over three metres without a hard terrace edge.
 const terrainHeightAt=(x,z)=>{
  const [u,d]=local(x,z),raw=terrain(x,z);if(u<center-11||u>rampTailEnd+3||d< -3||d>28.3)return raw;
  let best=Infinity,target=raw;
  for(const s of surfaces){const cu=Math.max(s.u0,Math.min(s.u1,u)),cd=Math.max(s.d0,Math.min(s.d1,d)),distance=Math.hypot(u-cu,d-cd),h=s.height(cu,cd)-(s.kind==='step'?.15:.045);
   if(distance<best-1e-7){best=distance;target=h;}else if(Math.abs(distance-best)<1e-7)target=Math.min(target,h);
  }
  const weight=1-smooth(best/3);return raw+(target-raw)*weight;
 };
 return {edge,center,base,baseHeight,top,terrain,terrainHeightAt,surfaces,landing,rampStart,rampEnd,rampTailEnd,local,at,stairHalf,count,tread,stairEnd};
}
export function addGymApproach(plan,{box,add,polys}){
 const {at,surfaces,top,base,terrain,landing,center,stairHalf,rampStart,rampEnd}=plan,stone='@campusLimestone',metal='#35443f';
 for(const s of surfaces){
  // Grass shoulder meshes share the support sampler, not limestone slabs.
  const positions=[],vertex=(i,j)=>{const u=s.u0+(s.u1-s.u0)*i/s.nu,d=s.d0+(s.d1-s.d0)*j/s.nd,q=at(u,d);return[q[0],s.grid[j][i],q[1]];};
  const face=(a,b,c)=>positions.push(...a,...b,...c);
  // Top winding is made explicit; side faces are double sided geometry.
  for(let j=0;j<s.nd;j++)for(let i=0;i<s.nu;i++){
   const vertices=[vertex(i,j),vertex(i+1,j),vertex(i+1,j+1),vertex(i,j+1)];
   for(const ids of [[0,1,2],[0,2,3]]){let [a,b,c]=ids.map(i=>vertices[i]);const n=new THREE.Vector3().crossVectors(new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),new THREE.Vector3(...c).sub(new THREE.Vector3(...a)));if(n.y<0)[b,c]=[c,b];face(a,b,c);}
  }
  const perimeter=[];for(let i=0;i<s.nu;i++)perimeter.push(vertex(i,0));for(let j=0;j<s.nd;j++)perimeter.push(vertex(s.nu,j));for(let i=s.nu;i>0;i--)perimeter.push(vertex(i,s.nd));for(let j=s.nd;j>0;j--)perimeter.push(vertex(0,j));
  for(let i=0;i<perimeter.length;i++){const a=perimeter[i],b=perimeter[(i+1)%perimeter.length],aa=[a[0],Math.min(a[1]-.06,plan.terrainHeightAt(a[0],a[2])-.12),a[2]],bb=[b[0],Math.min(b[1]-.06,plan.terrainHeightAt(b[0],b[2])-.12),b[2]];face(a,aa,bb);face(a,bb,b);face(bb,aa,a);face(b,bb,a);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(positions.flatMap((_,i)=>i%3===0?[positions[i],positions[i+2]]:[]),2));g.computeVertexNormals();add(g,s.kind==='feather'?'@grass':stone);
 }
 const rail=(u0,d0,h0,u1,d1,h1)=>{
  const a=at(u0,d0),b=at(u1,d1),length=Math.hypot(u1-u0,d1-d0),n=Math.max(1,Math.ceil(length/1.45));
  for(let i=0;i<=n;i++){const t=i/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,y=h0+(h1-h0)*t;box(x,y+.49,z,.045,.98,.045,metal);}
  for(const rise of [.5,1]){const aa=new THREE.Vector3(a[0],h0+rise,a[1]),bb=new THREE.Vector3(b[0],h1+rise,b[1]),g=new THREE.CylinderGeometry(.025,.025,aa.distanceTo(bb),7);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),bb.clone().sub(aa).normalize()));g.translate(...aa.add(bb).multiplyScalar(.5).toArray());add(g,metal);}
  // Thin full rail barriers keep movement/teleport out of guard rails; they
  // don't turn the traversable landing or ramp into solid footprint collision.
  const dx=u1-u0,dd=d1-d0,w=.055,nu=-dd/length*w,nd=dx/length*w;
  polys.push([at(u0+nu,d0+nd),at(u1+nu,d1+nd),at(u1-nu,d1-nd),at(u0-nu,d0-nd)]);
 };
 rail(landing.u0,2.5,top,center-stairHalf-.12,2.5,top);
 rail(center+stairHalf+.12,2.5,top,landing.u1,2.5,top);
 rail(landing.u0,.45,top,landing.u0,2.5,top);
 for(const u of [center-stairHalf-.12,center+stairHalf+.12])rail(u,2.55,top,u,plan.stairEnd,base+GYM_ENTRANCE_RISE/plan.count);
 for(const d of [.55,2.5])rail(rampStart,d,top,rampEnd,d,base);
 return {buildingId:251381434,steps:plan.count,riseM:GYM_ENTRANCE_RISE,baseHeightM:plan.baseHeight,rampRunM:rampEnd-rampStart,accuracy:'Photo-supported arrangement and terrain-connected approaches; entrance dimensions estimated.'};
}
