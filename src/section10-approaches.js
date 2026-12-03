// Alexander's main door is at the end of the northwest colonnade, not in the
// middle of its College Avenue facade. Source path 288856250 already follows
// that corridor. Local grades and paving widths are photo-informed estimates.
import * as THREE from 'three';
import {planAlexander} from './alexander-refinement.js';
import {clipZimmerliSourcePath as clipSourceStrip} from './zimmerli-terrace.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

export function planSection10Approaches({ways,terrain,sourcePathOverrides=new Map()}){
 const b=ways.find(w=>w.id===251381216),raw=terrain.heightAt;
 if(!b)return{heightAt:raw,surfaces:[],paths:[],pathRenderOverrides:new Map(),exclude:()=>false,stats:{surfaces:0}};
 const model=planAlexander(b),{at,local}=model,base=terrain.baseHeightForBuilding(b),top=base+model.entry.threshold;
 // Pavement fills the whole colonnade bay, wall to outer column bases. The
 // clear walking axis is narrower than the slab; do not leave grass strips
 // beneath the overhead structure merely to match the navigation corridor.
 const surfaces=[],patches=[],u0=32.65,u1=38.55,v0=-1.2,v1=32.8;
 const front=raw(...at(36,v0))+.065;
 // The source ground rises about one metre over the long corridor. Retain a
 // gentle continuous climb, easing into the level doorway instead of forcing
 // either a tall front platform or an invented entrance stair.
 const corridor=(u,v)=>front+(top-front)*smooth((v-v0)/(30-v0));
 function patch(id,a,c,d,f,height,material='@campusLimestone'){
  const nu=Math.max(1,Math.ceil((c-a)/.8)),nv=Math.max(1,Math.ceil((f-d)/.8));
  const grid=Array.from({length:nv+1},(_,j)=>Array.from({length:nu+1},(_,i)=>height(a+(c-a)*i/nu,d+(f-d)*j/nv)));
  const sample=(u,v)=>{const x=clamp((u-a)/(c-a)*nu,0,nu),z=clamp((v-d)/(f-d)*nv,0,nv),i=Math.min(nu-1,Math.floor(x)),j=Math.min(nv-1,Math.floor(z)),s=x-i,t=z-j;
   const h00=grid[j][i],h10=grid[j][i+1],h11=grid[j+1][i+1],h01=grid[j+1][i];return s>=t?h00+(h10-h00)*s+(h11-h10)*t:h00+(h11-h01)*s+(h01-h00)*t;
  };
  const p={id,kind:'alexander-'+id,u0:a,u1:c,d0:d,d1:f,at,local,height:sample,material,grid,nu,nv};
  p.vertices=[[a,d],[c,d],[c,f],[a,f]].map(([u,v])=>{const q=at(u,v);return[q[0],sample(u,v),q[1]];});surfaces.push(p);patches.push(p);return p;
 }
 patch('colonnade',u0,u1,v0,v1,corridor);
 patch('entrance',32.9,39.1,v1,35.65,()=>top);
 patch('avenue-join',u0,u1,-6,v0,(u,v)=>{
  const t=smooth((v+6)/(v0+6)),h=raw(...at(u,-6))+.065;return h+(front-h)*t;
 });
 // Preserve the source courtyard cross-link through the gap between the last
 // two columns. Its far end joins existing mapped paving without a new flight.
 patch('courtyard-join',u1,42,30.18,32.8,(u,v)=>top+(raw(...at(42,v))+.065-top)*smooth((u-u1)/(42-u1)));
 const inside=(s,u,v)=>u>=s.u0-1e-7&&u<=s.u1+1e-7&&v>=s.d0-1e-7&&v<=s.d1+1e-7;
 const bounds={u0:u0-5,u1:47,d0:-11,d1:40.65};
 const heightAt=(x,z)=>{
  const original=raw(x,z),[u,v]=local(x,z);if(u<bounds.u0||u>bounds.u1||v<bounds.d0||v>bounds.d1)return original;
  let best=0,target=original,cut=Infinity;
  for(const s of patches){const uu=clamp(u,s.u0,s.u1),vv=clamp(v,s.d0,s.d1),distance=Math.hypot(u-uu,v-vv),h=s.height(uu,vv);
   if(inside(s,u,v))cut=Math.min(cut,h-.12);
   if(distance<5){const weight=1-smooth(distance/5);if(weight>best){best=weight;target=h-.12;}}
  }
  const h=original+(target-original)*best;return Number.isFinite(cut)?Math.min(h,cut):h;
 };
 const exclude=(x,z,r=0)=>{const[u,v]=local(x,z);return surfaces.some(s=>u>=s.u0-r&&u<=s.u1+r&&v>=s.d0-r&&v<=s.d1+r);};
 const pathRenderOverrides=new Map();
 for(const w of ways){if(!w.points||!['footway','path','pedestrian','steps'].includes(w.tags?.highway))continue;
  const parts=sourcePathOverrides.get(w.id)??[w.points],result=[];let changed=false;
  for(const points of parts){const clipped=clipSourceStrip(points,surfaces,local,w.tags.highway==='pedestrian'?4:2.4);changed||=clipped.changed;result.push(...clipped.segments);}
  if(changed)pathRenderOverrides.set(w.id,result);
 }
 const paths=[{id:'alexander-main-entry',tags:{highway:'footway',source:'OSM 288856250 alignment and reference-informed doorway extension; grades estimated'},points:[at(36,-6),at(36,v0),at(36,31.56),at(36,35.5)]}];
 return{model,base,top,surfaces,paths,patches,heightAt,pathRenderOverrides,exclude,stats:{surfaces:surfaces.length,mainEntranceSteps:0,estimatedCorridorRiseM:top-front,sourcePath:288856250,accuracy:'Source XY preserved; entrance and colonnade orientation photo/plan supported, local grades and dimensions interpreted.'}};
}

export function addSection10Approaches(plan,{add}){
 for(const s of plan.surfaces){
  const positions=[],uv=[],vertex=(i,j)=>{const u=s.u0+(s.u1-s.u0)*i/s.nu,v=s.d0+(s.d1-s.d0)*j/s.nv,q=s.at(u,v);return[q[0],s.grid[j][i],q[1]];};
  function tri(a,b,c){if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const p of[a,b,c]){positions.push(...p);uv.push(p[0],p[2]);}}
  for(let j=0;j<s.nv;j++)for(let i=0;i<s.nu;i++){const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1);tri(a,b,c);tri(a,c,d);}
  // A shallow concrete edge closes the skin above its concealed soil cut.
  const perimeter=[];for(let i=0;i<s.nu;i++)perimeter.push(vertex(i,0));for(let j=0;j<s.nv;j++)perimeter.push(vertex(s.nu,j));for(let i=s.nu;i>0;i--)perimeter.push(vertex(i,s.nv));for(let j=s.nv;j>0;j--)perimeter.push(vertex(0,j));
  for(let i=0;i<perimeter.length;i++){const a=perimeter[i],b=perimeter[(i+1)%perimeter.length],aa=[a[0],a[1]-.16,a[2]],bb=[b[0],b[1]-.16,b[2]];for(const t of[[a,b,bb],[a,bb,aa],[bb,b,a],[aa,bb,a]])for(const p of t){positions.push(...p);uv.push(p[0],p[2]);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,s.material);
 }
 return plan.stats;
}
