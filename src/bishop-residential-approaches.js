// Plan-informed courtyard routes and shared physical support for the open
// Pell–Hegeman arcade. Heights/widths are interpretive, original source XY stays.
import * as THREE from 'three';
import {bishopQuadAt as at,bishopQuadLocal as local} from './bishop-residential.js';
import {clipZimmerliSourcePath} from './zimmerli-terrace.js';
import {addPocketFurniture} from './campus-pocket-furniture.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export function planBishopResidentialApproaches({ways,terrain,sourcePathOverrides=new Map()}){
 const bridge=ways.find(w=>w.id===1450694089),raw=terrain.heightAt,surfaces=[],paths=[],guards=[];
 function rect(id,a,b,c,d,design,material='@paving'){
  const nu=Math.max(1,Math.ceil((b-a)/.8)),nv=Math.max(1,Math.ceil((d-c)/.8)),grid=Array.from({length:nv+1},(_,j)=>Array.from({length:nu+1},(_,i)=>design(a+(b-a)*i/nu,c+(d-c)*j/nv)));
  const height=(u,v)=>{const x=clamp((u-a)/(b-a)*nu,0,nu),z=clamp((v-c)/(d-c)*nv,0,nv),i=Math.min(nu-1,Math.floor(x)),j=Math.min(nv-1,Math.floor(z)),s=x-i,t=z-j,A=grid[j][i],B=grid[j][i+1],C=grid[j+1][i+1],D=grid[j+1][i];return s>=t?A+(B-A)*s+(C-B)*t:A+(C-D)*s+(D-A)*t;};
  const q={id,u0:a,u1:b,d0:c,d1:d,at,local,height,grid,nu,nv,material};q.vertices=[[a,c],[b,c],[b,d],[a,d]].map(([u,v])=>{const p=at(u,v);return[p[0],height(u,v),p[1]];});surfaces.push(q);return q;
 }
 let level=null;
 if(bridge){
  level=terrain.baseHeightForBuilding(bridge)+.08;
  rect('bishop-arcade-floor',53.45,61.65,-7.42,8.08,()=>level);
  rect('bishop-arcade-west-apron',50.7,53.45,-2.05,2.75,(u,v)=>{const t=smooth((u-50.7)/2.75);return (raw(...at(50.7,v))+.08)*(1-t)+level*t;});
  const low=raw(...at(64.8,.35))+.08,rise=Math.max(.05,level-low),count=Math.max(1,Math.ceil(rise/.17)),run=count*.38,end=61.65+run;
  for(let i=0;i<count;i++)rect('bishop-arcade-tread-'+i,61.65+i*.38,61.65+(i+1)*.38,-2.05,2.75,()=>level-rise*(i+1)/count,'@campusLimestone');
  rect('bishop-arcade-east-apron',end,end+3,-2.05,2.75,(u,v)=>{const t=smooth((u-end)/3);return low*(1-t)+(raw(...at(end+3,v))+.08)*t;});
  for(const [a,b]of[[-7.42,-2.05],[2.75,8.08]])guards.push({a:at(61.65,a),b:at(61.65,b),ha:level,hb:level});
  for(const v of[-2.05,2.75])guards.push({a:at(61.65,v),b:at(end,v),ha:level,hb:low});
 }
 // The official site plan shows the upper court's diagonal routes and center
 // circle. Do not transplant the separate Bishop Beach oval flowerbed here.
 const routes=[[[21.8,7.5],[49.9,28.5]],[[49.9,7.5],[21.8,28.5]],[[21.8,7.5],[21.8,28.5],[49.9,28.5],[49.9,7.5]],[[21.8,-29.5],[49.9,-7]],[[49.9,-29.5],[21.8,-7]]];
 for(let k=0;k<routes.length;k++)paths.push({id:'bishop-quad-plan-walk-'+k,tags:{highway:'footway',source:'Rutgers first-floor Bishop Quad site plan; width interpreted'},points:routes[k].map(q=>at(...q))});
 const ring=Array.from({length:41},(_,i)=>at(35.85+3.25*Math.cos(i*Math.PI/20),18+3.25*Math.sin(i*Math.PI/20)));
 paths.push({id:'bishop-quad-plan-circle',tags:{highway:'footway',source:'Rutgers Bishop Quad site plan; radius interpreted'},points:ring});
 const pathRenderOverrides=new Map();
 for(const w of ways){if(!w.points||!['footway','pedestrian','path','steps'].includes(w.tags?.highway)||w.tags.area==='yes')continue;const previous=sourcePathOverrides.get(w.id)??[w.points],segments=[];let changed=false;for(const points of previous){const c=clipZimmerliSourcePath(points,surfaces,local,2.4);changed||=c.changed;segments.push(...c.segments);}if(changed)pathRenderOverrides.set(w.id,segments);}
 const items=[[24,15,'bench',0],[47.4,15,'bench',Math.PI],[24,24,'bench',0],[47.4,24,'bench',Math.PI],[25,-22,'bench',0],[47,-22,'bench',Math.PI],[8,-3.8,'bike-rack',0]].map(([u,v,kind,turn])=>{const q=at(u,v);return{x:q[0],z:q[1],kind,angle:Math.atan2(-.616,.788)+turn};});
 const routeDistance=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);};
 const exclude=(x,z,r=0)=>{const[u,v]=local(x,z);return surfaces.some(s=>u>=s.u0-r&&u<=s.u1+r&&v>=s.d0-r&&v<=s.d1+r)||paths.some(p=>p.points.some((a,i)=>i&&routeDistance(x,z,p.points[i-1],a)<1.2+r))||items.some(i=>Math.hypot(x-i.x,z-i.z)<1.7+r);};
 // Two-metre terrain triangles span several .38 m treads. The old .10 m
 // undercut let their interpolated faces poke through the lower risers. Give
 // concealed stair soil more clearance, with a short edge blend; walking and
 // visible tread heights remain on the unchanged shared surfaces above it.
 const heightAt=(x,z)=>{
  const[u,v]=local(x,z),original=raw(x,z);let height=original;
  for(const s of surfaces){
   const uu=clamp(u,s.u0,s.u1),vv=clamp(v,s.d0,s.d1),distance=Math.hypot(u-uu,v-vv),tread=s.id.includes('tread'),margin=tread?1.05:.35;
   if(distance>margin)continue;
   const cut=Math.min(original,s.height(uu,vv)-(tread?.42:.10)),weight=distance===0?1:1-smooth(distance/margin);
   height=Math.min(height,original+(cut-original)*weight);
  }
  return height;
 };
 return{surfaces,paths,guards,items,level,heightAt,exclude,pathRenderOverrides,rawHeightAt:raw,stats:{surfaces:surfaces.length,newPlanRoutes:paths.length,accuracy:'Source-plan route relationships; authored paving widths and arcade stair dimensions.'}};
}
export function addBishopResidentialApproaches(plan,api){
 const{add,box,circles=[],withGroundFrame}=api;
 for(const s of plan.surfaces){
  const positions=[],uv=[],vertex=(i,j)=>{const u=s.u0+(s.u1-s.u0)*i/s.nu,v=s.d0+(s.d1-s.d0)*j/s.nv,p=s.at(u,v);return[p[0],s.grid[j][i],p[1]];};
  const tri=(a,b,c)=>{if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const q of[a,b,c]){positions.push(...q);uv.push(q[0],q[2]);}};
  for(let j=0;j<s.nv;j++)for(let i=0;i<s.nu;i++){const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1);tri(a,b,c);tri(a,c,d);}
  const perimeter=[];for(let i=0;i<s.nu;i++)perimeter.push(vertex(i,0));for(let j=0;j<s.nv;j++)perimeter.push(vertex(s.nu,j));for(let i=s.nu;i>0;i--)perimeter.push(vertex(i,s.nv));for(let j=s.nv;j>0;j--)perimeter.push(vertex(0,j));
  for(let i=0;i<perimeter.length;i++){const a=perimeter[i],b=perimeter[(i+1)%perimeter.length],aa=[a[0],Math.min(a[1]-.12,plan.heightAt(a[0],a[2])-.03),a[2]],bb=[b[0],Math.min(b[1]-.12,plan.heightAt(b[0],b[2])-.03),b[2]];for(const t of[[a,b,bb],[a,bb,aa],[bb,b,a],[aa,bb,a]])for(const q of t){positions.push(...q);uv.push(q[0],q[1]);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,s.material);
 }
 // Narrow plan-derived brick paths follow the same terrain sampler as walking.
 // These are a paving skin (as with existing campus paths), not raised platforms.
 for(const path of plan.paths){
  const pos=[],uv=[];for(let k=1;k<path.points.length;k++){
   const a=path.points[k-1],b=path.points[k],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.001)continue;
   const nx=-dz/len*1.05,nz=dx/len*1.05,n=Math.max(1,Math.ceil(len/.75));
   const v=(t,s)=>{const x=a[0]+dx*t+nx*s,z=a[1]+dz*t+nz*s;return[x,plan.rawHeightAt(x,z)+.085,z];};
   for(let i=0;i<n;i++){const A=v(i/n,-1),B=v((i+1)/n,-1),C=v((i+1)/n,1),D=v(i/n,1);for(let tri of[[A,B,C],[A,C,D]]){if((tri[1][2]-tri[0][2])*(tri[2][0]-tri[0][0])-(tri[1][0]-tri[0][0])*(tri[2][2]-tri[0][2])<0)tri=[tri[0],tri[2],tri[1]];for(const q of tri){pos.push(...q);uv.push(q[0],q[2]);}}}
  }const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,'@campusBrickWarm');
 }
 const beam=(a,b,r)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),g=new THREE.CylinderGeometry(r,r,d.length(),8);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());add(g,'#424e45');};
 for(const r of plan.guards){const len=Math.hypot(r.a[0]-r.b[0],r.a[1]-r.b[1]),point=(t,h)=>[r.a[0]+(r.b[0]-r.a[0])*t,r.ha+(r.hb-r.ha)*t+h,r.a[1]+(r.b[1]-r.a[1])*t];for(const h of[.5,1])beam(point(0,h),point(1,h),.027);const n=Math.ceil(len/.8);for(let i=0;i<=n;i++)beam(point(i/n,.02),point(i/n,1.02),.03);const c=Math.ceil(len/.35);for(let i=0;i<=c;i++){const q=point(i/c,0);circles.push({x:q[0],z:q[2],r:.05,kind:'bishop-arcade-rail'});}}
 // Standard original furniture uses one rigid ground anchor per object.
 if(withGroundFrame)for(const item of plan.items)withGroundFrame(plan.rawHeightAt(item.x,item.z),()=>addPocketFurniture([item],api));
 return plan.stats;
}
