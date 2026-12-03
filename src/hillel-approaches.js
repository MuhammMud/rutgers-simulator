// Photo-informed Hillel front terrace / shallow steps; no assumed rear ramp.
import * as THREE from 'three';
import {planHillel,HILLEL_ID} from './hillel.js';
import {clipZimmerliSourcePath} from './zimmerli-terrace.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export function planHillelApproaches({ways,terrain,sourcePathOverrides=new Map()}){
 const b=ways.find(w=>w.id===HILLEL_ID),raw=terrain.heightAt;
 if(!b)return{surfaces:[],paths:[],pathRenderOverrides:new Map(),heightAt:raw,exclude:()=>false,rails:[],posts:[]};
 const model=planHillel(b),{at,local,width:w,entryU:c}=model,base=terrain.baseHeightForBuilding(b),top=base+model.threshold;
 const low=raw(...at(c,6.8))+.07,rise=Math.max(.1,top-low),count=Math.max(1,Math.ceil(rise/.18)),run=count*.4,end=3.0+run,surfaces=[],rails=[],posts=[];
 function patch(id,u0,u1,d0,d1,fn,material='@paving'){
  const nu=Math.max(1,Math.ceil((u1-u0)/.8)),nv=Math.max(1,Math.ceil((d1-d0)/.8)),grid=Array.from({length:nv+1},(_,j)=>Array.from({length:nu+1},(_,i)=>fn(u0+(u1-u0)*i/nu,d0+(d1-d0)*j/nv)));
  const height=(u,v)=>{const a=clamp((u-u0)/(u1-u0)*nu,0,nu),b=clamp((v-d0)/(d1-d0)*nv,0,nv),i=Math.min(nu-1,Math.floor(a)),j=Math.min(nv-1,Math.floor(b)),s=a-i,t=b-j,h0=grid[j][i],h1=grid[j][i+1],h2=grid[j+1][i+1],h3=grid[j+1][i];return s>=t?h0+(h1-h0)*s+(h2-h1)*t:h0+(h2-h3)*s+(h3-h0)*t;};
  const p={id,kind:'hillel-'+id,u0,u1,d0,d1,nu,nv,grid,at,local,height,material};p.vertices=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(q=>{const x=at(...q);return[x[0],height(...q),x[1]];});surfaces.push(p);return p;
 }
 patch('entry-landing',c-5.1,c+5.1,0,3,()=>top,'@campusLimestone');
 for(let i=0;i<count;i++)patch('tread-'+i,c-5.1,c+5.1,3+i*.4,3+(i+1)*.4,()=>top-rise*i/count,'@campusLimestone');
 patch('front-apron',c-5.1,c+5.1,end,9,(u,d)=>{const t=smooth((d-end)/(9-end));return low+(raw(...at(u,9))+.065-low)*t;});
 for(const[a,z]of[[.1,c-5.1],[c+5.1,w-.1]]){
  patch('patio-'+a,a,z,0,5,()=>top);
  rails.push({a:[a,5],b:[z,5],ha:top,hb:top,solid:true});
  // The timber trellis post positions match the architectural module.
 }
 for(const[a,z]of[[.4,c-6.4],[c+6.4,w-.4]])for(const u of[a,z])for(const d of[.6,4.7])posts.push({point:at(u,d),radius:.13});
 for(const s of[-1,1])posts.push({point:at(c+s*5.65,3.15),radius:.57});
 for(const u of[c-5.05,c,c+5.05])rails.push({a:[u,3],b:[u,end],ha:top,hb:low,solid:false});
 const heightAt=(x,z)=>{
  const original=raw(x,z),[u,d]=local(x,z);let cut=Infinity;
  for(const s of surfaces)if(u>=s.u0&&u<=s.u1&&d>=s.d0&&d<=s.d1)cut=Math.min(cut,s.height(u,d)-.12);
  return Math.min(original,cut);
 };
 const pathRenderOverrides=new Map();
 for(const way of ways){if(!way.points||!['footway','path','pedestrian','steps'].includes(way.tags?.highway)||way.tags.area==='yes')continue;
  const previous=sourcePathOverrides.get(way.id)??[way.points],parts=[];let changed=false;
  for(const points of previous){const r=clipZimmerliSourcePath(points,surfaces,local,way.tags.highway==='pedestrian'?4:2.4);changed||=r.changed;parts.push(...r.segments);}if(changed)pathRenderOverrides.set(way.id,parts);
 }
 const exclude=(x,z,r=0)=>{const[u,d]=local(x,z);return surfaces.some(s=>u>=s.u0-r&&u<=s.u1+r&&d>=s.d0-r&&d<=s.d1+r);};
 return{model,base,top,low,count,rise,surfaces,rails,posts,paths:[],pathRenderOverrides,heightAt,exclude,stats:{building:HILLEL_ID,stairCount:count,rise,accuracy:'Shallow front stair and patio inferred from architect/Rutgers photos; elevations estimated. No source XY changes or invented rear stairs.'}};
}
export function addHillelApproaches(plan,{add,circles=[]}){
 for(const s of plan.surfaces){
  const pos=[],uv=[],v=(i,j)=>{const a=s.u0+(s.u1-s.u0)*i/s.nu,d=s.d0+(s.d1-s.d0)*j/s.nv,p=s.at(a,d);return[p[0],s.grid[j][i],p[1]];};
  const tri=(a,b,c)=>{if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const p of[a,b,c]){pos.push(...p);uv.push(p[0],p[2]);}};
  for(let j=0;j<s.nv;j++)for(let i=0;i<s.nu;i++){const a=v(i,j),b=v(i+1,j),c=v(i+1,j+1),d=v(i,j+1);tri(a,b,c);tri(a,c,d);}
  const perimeter=[];for(let i=0;i<s.nu;i++)perimeter.push(v(i,0));for(let j=0;j<s.nv;j++)perimeter.push(v(s.nu,j));for(let i=s.nu;i>0;i--)perimeter.push(v(i,s.nv));for(let j=s.nv;j>0;j--)perimeter.push(v(0,j));
  for(let i=0;i<perimeter.length;i++){const a=perimeter[i],b=perimeter[(i+1)%perimeter.length],aa=[a[0],Math.min(a[1]-.12,plan.heightAt(a[0],a[2])-.03),a[2]],bb=[b[0],Math.min(b[1]-.12,plan.heightAt(b[0],b[2])-.03),b[2]];for(const t of[[a,b,bb],[a,bb,aa],[bb,b,a],[aa,bb,a]])for(const p of t){pos.push(...p);uv.push(p[0],p[2]);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,s.material);
 }
 const beam=(A,B,r=.028)=>{const a=new THREE.Vector3(...A),b=new THREE.Vector3(...B),d=b.clone().sub(a),g=new THREE.CylinderGeometry(r,r,d.length(),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(...a.add(b).multiplyScalar(.5).toArray());add(g,'#484d44');};
 for(const r of plan.rails){const a=plan.model.at(...r.a),b=plan.model.at(...r.b),len=Math.hypot(b[0]-a[0],b[1]-a[1]),p=(t,y)=>[a[0]+(b[0]-a[0])*t,r.ha+(r.hb-r.ha)*t+y,a[1]+(b[1]-a[1])*t];
  for(const y of[.5,.95])beam(p(0,y),p(1,y));const n=Math.ceil(len/.95);for(let i=0;i<=n;i++)beam(p(i/n,0),p(i/n,.98),.035);
  const count=Math.ceil(len/.35);for(let i=0;i<=count;i++){const q=p(i/count,0);circles.push({x:q[0],z:q[2],r:.055,kind:'hillel-front-rail'});}
 }
 for(const post of plan.posts)circles.push({x:post.point[0],z:post.point[1],r:post.radius,kind:'hillel-patio-post'});
 return plan.stats;
}
