// Brower's service court is separate from its Stonier-facing public plaza.
// Keep source lots/roads and the broad hillside; this small hardstanding and
// its feathered edges are photo/plan-informed estimates, not surveyed paving.
import * as THREE from 'three';
import {planBrower} from './brower.js';
import {clipZimmerliSourcePath} from './zimmerli-terrace.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};

export function planBrowerApproaches({ways,terrain,sourcePathOverrides=new Map()}){
 const b=ways.find(w=>w.id===251381326),raw=terrain.heightAt;
 if(!b)return{heightAt:raw,surfaces:[],paths:[],modeledPathIds:new Set(),suppressedAreaIds:new Set(),pathRenderOverrides:new Map(),exclude:()=>false,stats:{surfaces:0}};
 const model=planBrower(b),{at,local}=model,base=terrain.baseHeightForBuilding(b);
 // This is the open concavity between the College Avenue loading projection
 // and the narrower northwest service branch. Never fill the source building
 // outline or extend this apron through the rear wing into Lots 23/24.
 const u0=10.4,u1=31.65,d0=model.split+.02,d1=74;
 const sampleAt=(u,v)=>raw(...at(u,v));
 // Corner-supported gradual crossfall avoids the DEM's small central crest.
 // Paving meets the surrounding ground at its outer edge with a shallow skin.
 const h00=sampleAt(u0,d0)+.065,h10=sampleAt(u1,d0)+.065;
 const h01=sampleAt(u0,d1)+.065,h11=sampleAt(u1,d1)+.065;
 const design=(u,v)=>{const a=clamp((u-u0)/(u1-u0),0,1),t=clamp((v-d0)/(d1-d0),0,1);return (h00+(h10-h00)*a)*(1-t)+(h01+(h11-h01)*a)*t;};
 const surfaces=[];
 function patch(id,u0,u1,d0,d1,design,material='@campusLimestone',closeSides=false){
 const nu=Math.max(1,Math.ceil((u1-u0)/.7)),nv=Math.max(1,Math.ceil((d1-d0)/.7));
 const grid=Array.from({length:nv+1},(_,j)=>Array.from({length:nu+1},(_,i)=>design(u0+(u1-u0)*i/nu,d0+(d1-d0)*j/nv)));
 const height=(u,v)=>{
  const a=clamp((u-u0)/(u1-u0)*nu,0,nu),b=clamp((v-d0)/(d1-d0)*nv,0,nv),i=Math.min(nu-1,Math.floor(a)),j=Math.min(nv-1,Math.floor(b)),s=a-i,t=b-j;
  const h0=grid[j][i],h1=grid[j][i+1],h2=grid[j+1][i+1],h3=grid[j+1][i];
  return s>=t?h0+(h1-h0)*s+(h2-h1)*t:h0+(h2-h3)*s+(h3-h0)*t;
 };
 const surface={id,kind:id,u0,u1,d0,d1,at,local,height,grid,nu,nv,material,closeSides};
 surface.vertices=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(([u,v])=>{const p=at(u,v);return[p[0],height(u,v),p[1]];});
 surfaces.push(surface);return surface;
 }
 const rear=patch('brower-service-hardstanding',u0,u1,d0,d1,design,'@asphalt');
 const frontSurfaces=[],pavingCutouts=[],flights=[],rails=[],guards=[],walls=[];
 // The photographed corner entrances have short flights under the canopies.
 // Match the existing sill's physical top (.63 centre + .075 half thickness),
 // rather than leaving that slab hanging above the new natural ground datum.
 const top=base+model.frontThreshold+.075;
 for(const [id,a,c] of [[1390124098,0,8.15],[1390124099,42.35,model.coreWidth]]){
  const center=(a+c)/2,landingEnd=-1.2,low=id===1390124099?top-.16:sampleAt(center,-3.2)+.092;
  const rise=Math.max(.05,top-low),count=Math.max(1,Math.ceil(rise/.18)),run=count*.42,start=landingEnd-run;
  const from=surfaces.length;
  patch('brower-front-landing-'+id,a,c,landingEnd,.10,()=>top,'@campusLimestone',true);
  for(let k=0;k<count;k++)patch('brower-front-tread-'+id+'-'+k,a,c,start+k*.42,start+(k+1)*.42,()=>low+rise*(k+1)/count,'@campusLimestone',true);
  patch('brower-front-apron-'+id,a,c,-5.5,start,(u,v)=>{
   const near=id===1390124099?low:sampleAt(u,-5.5)+.092,t=smooth((v+5.5)/(start+5.5));return near+(low-near)*t;
  },'@paving',true);
  frontSurfaces.push(...surfaces.slice(from));
  pavingCutouts.push({roofId:id,local,d0:-5.5,skipFloor:id===1390124099});
  flights.push({roofId:id,count,rise,start,top,low,u0:a,u1:c});
  for(const u of[a-.025,c+.025]){
   const gap=Math.max(...[0,-.6,landingEnd].map(v=>top-sampleAt(u,v)));
   if(gap<=.35||id===1390124099)continue;
   const floor=v=>v>=landingEnd?top:low+rise*clamp((v-start)/(landingEnd-start),0,1);
   rails.push({u,start,end:.03,landingEnd,floor});
  }
 }
 // User-supplied wide photograph resolves the OUTER eastern canopy terrace:
 // a broad lower stair reaches a middle landing, then two flights branch to
 // the building-end platforms. It is not a terrain-draped ramp or grassy dip.
 // Source 506/507 are separate INNER courtyard connections, retained below.
 const terraceStart=surfaces.length,upper=top-.16,ground=sampleAt(67,-18)+.065,middle=ground+(upper-ground)*.45;
 const outerFloor=patch('brower-outer-plaza',50.7,75.75,-35.5,-.1,(u,v)=>{
  const t=smooth((u-66)/9.75);return ground+(sampleAt(75.75,v)+.065-ground)*t;
 },'@paving');
 // Split the continuous upper deck around the two short inner flights.
 for(const[a,c]of[[-34.55,-26.9],[-23.8,-11.5],[-8.6,-5.5]])patch('brower-upper-deck-'+a,42.3,55.5,a,c,()=>upper,'@paving',true);
 const ownedSteps=new Set([320747506,320747507]);
 for(const[id,a,c,axis]of[[320747506,-11.5,-8.6,-10.07],[320747507,-26.9,-23.8,-25.4]]){
  const low=sampleAt(41.5,axis)+.065,rise=upper-low,count=Math.max(1,Math.ceil(Math.abs(rise)/.17));
  patch('brower-inner-apron-'+id,39.9,42.3,a,c,(u,v)=>{const t=smooth((u-39.9)/2.4);return (sampleAt(39.9,v)+.065)*(1-t)+low*t;},'@paving',true);
  for(let k=0;k<count;k++)patch('brower-inner-step-'+id+'-'+k,42.3+k*1.2/count,42.3+(k+1)*1.2/count,a,c,()=>low+rise*(k+1)/count,'@campusLimestone',true);
  patch('brower-inner-upper-'+id,43.5,55.5,a,c,()=>upper,'@paving',true);
 }
 patch('brower-right-platform',50.7,60,-5.5,-.1,()=>upper,'@paving',true);
 patch('brower-left-platform',50.7,60,-34.55,-30,()=>upper,'@paving',true);
 patch('brower-middle-landing',55.5,61,-22.2,-13.8,()=>middle,'@paving',true);
 function flight(id,a,c,d,f,low,high,axis,reverse=false){
  const count=Math.max(1,Math.ceil((high-low)/.17));
  for(let k=0;k<count;k++){
   const s=reverse?count-1-k:k,t0=s/count,t1=(s+1)/count;
   patch(id+'-'+k,axis==='u'?a+(c-a)*t0:a,axis==='u'?a+(c-a)*t1:c,axis==='v'?d+(f-d)*t0:d,axis==='v'?d+(f-d)*t1:f,()=>low+(high-low)*(k+1)/count,'@campusLimestone',true);
  }
  flights.push({id,count,rise:high-low});
 }
 flight('brower-lower-flight',61,66,-22.2,-13.8,ground,middle,'u',true);
 flight('brower-right-flight',55.5,60,-13.8,-5.5,middle,upper,'v');
 flight('brower-left-flight',55.5,60,-30,-22.2,middle,upper,'v',true);
 const guard=(a,b,ha,hb=ha)=>guards.push({a,b,ha,hb});
 // Main upper-edge rail and both exterior stair branches. Their upper ends
 // stay open to the two platforms; there is no fence across a walking route.
 guard([55.5,-30],[55.5,-5.5],upper);
 guard([60,-34.55],[60,-30],upper);guard([60,-5.5],[60,-.1],upper);
 guard([60,-30],[60,-22.2],upper,middle);guard([60,-13.8],[60,-5.5],middle,upper);
 guard([61,-22.2],[66,-22.2],middle,ground);guard([61,-13.8],[66,-13.8],middle,ground);
 // Middle handrail belongs on the broad lower flight, leaving two clear lanes.
 guard([61,-18],[66,-18],middle,ground);
 guard([50.7,-34.55],[60,-34.55],upper);guard([50.7,-.1],[60,-.1],upper);
 // The inner courtyard is lower too; keep its two mapped stair mouths open
 // while guarding the level terrace segments between those connections.
 for(const[a,b]of[[-34.55,-26.9],[-23.8,-11.5],[-8.6,-5.5]])guard([42.3,a],[42.3,b],upper);
 walls.push({u:55.5,v0:-30,v1:-5.5,top:upper,low:ground,vents:[[-21.4,-14.6]]},
  {u:60,v0:-34.55,v1:-30,top:upper,low:ground,vents:[[-34,-30.5]]},
  {u:60,v0:-5.5,v1:-.1,top:upper,low:ground,vents:[[-4.9,-.7]]});
 frontSurfaces.push(...surfaces.slice(terraceStart));
 const pathRenderOverrides=new Map();
 for(const w of ways){if(!w.points||!['footway','path','pedestrian','steps'].includes(w.tags?.highway)||w.tags.area==='yes')continue;
  const parts=sourcePathOverrides.get(w.id)??[w.points],segments=[];let changed=false;
  for(const points of parts){const c=clipZimmerliSourcePath(points,surfaces.slice(terraceStart),local,w.tags.highway==='pedestrian'?4:2.4);changed||=c.changed;segments.push(...c.segments);}
  if(changed)pathRenderOverrides.set(w.id,segments);
 }
 const heightAt=(x,z)=>{
  const original=raw(x,z),[u,v]=local(x,z);
  for(const s of frontSurfaces)if(u>=s.u0&&u<=s.u1&&v>=s.d0&&v<=s.d1)return Math.min(original,s.height(u,v)-.12);
  const uu=clamp(u,u0,u1),vv=clamp(v,d0,d1),dist=Math.hypot(u-uu,v-vv);
  if(dist>=5)return original;
  const target=rear.height(uu,vv)-.08,weight=1-smooth(dist/5);
  return original+(target-original)*weight;
 };
 const exclude=(x,z,r=0)=>{const[u,v]=local(x,z);return surfaces.some(s=>u>=s.u0-r&&u<=s.u1+r&&v>=s.d0-r&&v<=s.d1+r);};
 return{model,base,surfaces,paths:[],pathRenderOverrides,heightAt,exclude,pavingCutouts,flights,rails,guards,walls,rawHeightAt:raw,modeledPathIds:ownedSteps,suppressedAreaIds:new Set([320747500]),terrace:{upper,middle,ground},
  stats:{surfaces:surfaces.length,sourceBuilding:251381326,addedStairs:flights.length,frontTreads:flights.reduce((n,f)=>n+f.count,0),changedSourceRoutes:0,
   accuracy:'User-photo-informed eastern raised terrace, split outer stairs and inner courtyard connections; exact dimensions/counts estimated. Original source XY, Lots 23/24 and service road retained; precise basement access deferred.'}};
}

export function addBrowerApproaches(plan,{add,circles=[]}){
 for(const s of plan.surfaces){
  const pos=[],uv=[],vertex=(i,j)=>{const u=s.u0+(s.u1-s.u0)*i/s.nu,v=s.d0+(s.d1-s.d0)*j/s.nv,p=s.at(u,v);return[p[0],s.grid[j][i],p[1]];};
  const tri=(a,b,c)=>{if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const p of[a,b,c]){pos.push(...p);uv.push(p[0],p[2]);}};
  for(let j=0;j<s.nv;j++)for(let i=0;i<s.nu;i++){const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1);tri(a,b,c);tri(a,c,d);}
  if(s.closeSides){
   const perimeter=[];for(let i=0;i<s.nu;i++)perimeter.push(vertex(i,0));for(let j=0;j<s.nv;j++)perimeter.push(vertex(s.nu,j));for(let i=s.nu;i>0;i--)perimeter.push(vertex(i,s.nv));for(let j=s.nv;j>0;j--)perimeter.push(vertex(0,j));
   for(let i=0;i<perimeter.length;i++){
    const a=perimeter[i],b=perimeter[(i+1)%perimeter.length],aa=[a[0],Math.min(a[1]-.12,plan.heightAt(a[0],a[2])-.03),a[2]],bb=[b[0],Math.min(b[1]-.12,plan.heightAt(b[0],b[2])-.03),b[2]];
    for(const t of[[a,b,bb],[a,bb,aa],[bb,b,a],[aa,bb,a]])for(const p of t){pos.push(...p);uv.push(p[0],p[2]);}
   }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,s.material);
 }
 const bar=(a,b,r=.028)=>{
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start),g=new THREE.CylinderGeometry(r,r,delta.length(),8);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));g.translate(...start.add(end).multiplyScalar(.5).toArray());add(g,'#414942');
 };
 for(const rail of plan.rails||[]){
  const point=(v,up)=>{const q=plan.model.at(rail.u,v);return[q[0],rail.floor(v)+up,q[1]];};
  for(const up of[.5,1]){bar(point(rail.start,up),point(rail.landingEnd,up));bar(point(rail.landingEnd,up),point(rail.end,up));}
  const count=Math.ceil((rail.end-rail.start)/1.15);
  for(let i=0;i<=count;i++){const v=rail.start+(rail.end-rail.start)*i/count;bar(point(v,.02),point(v,1.02),.035);}
  // Closely spaced collision samples match the visible continuous side rails;
  // the open stair bottom and doorway remain free.
  const samples=Math.ceil((rail.end-rail.start)/.35);
  for(let i=0;i<=samples;i++){const q=plan.model.at(rail.u,rail.start+(rail.end-rail.start)*i/samples);circles.push({x:q[0],z:q[1],r:.055,kind:'brower-front-rail'});}
 }
 for(const r of plan.guards||[]){
  const a=plan.model.at(...r.a),b=plan.model.at(...r.b),length=Math.hypot(b[0]-a[0],b[1]-a[1]),p=(t,up)=>[a[0]+(b[0]-a[0])*t,r.ha+(r.hb-r.ha)*t+up,a[1]+(b[1]-a[1])*t];
  for(const up of[.48,1.02])bar(p(0,up),p(1,up));
  const n=Math.max(1,Math.ceil(length/.95));for(let i=0;i<=n;i++)bar(p(i/n,.03),p(i/n,1.04),.032);
  // Closely spaced slender pickets give the same dark guard rhythm as the
  // supplied reference, and collision matches its full continuous extent.
  const m=Math.max(1,Math.ceil(length/.16));for(let i=1;i<m;i++)bar(p(i/m,.08),p(i/m,1),.014);
  const c=Math.max(1,Math.ceil(length/.35));for(let i=0;i<=c;i++){const q=p(i/c,0);circles.push({x:q[0],z:q[2],r:.055,kind:'brower-terrace-guard'});}
 }
 const block=(u,v,y,w,h,d,color)=>{
  const p=plan.model.at(u,v),g=new THREE.BoxGeometry(w,h,d);g.rotateY(Math.atan2(-plan.model.u[1],plan.model.u[0]));g.translate(p[0],y,p[1]);add(g,color);
 };
 for(const wall of plan.walls||[]){
  const mid=(wall.v0+wall.v1)/2,length=wall.v1-wall.v0,height=wall.top-wall.low;
  block(wall.u,mid,(wall.top+wall.low)/2,.35,height,length,'@campusBrickWarm');
  block(wall.u+.015,mid,wall.top-.055,.49,.18,length+.08,'@campusLimestone');
  block(wall.u+.02,mid,wall.low+.22,.40,.44,length,'@campusLimestone');
  for(const[a,b]of wall.vents){const v=(a+b)/2,span=b-a,h=Math.max(.3,height-.65);
   block(wall.u+.19,v,wall.low+.4+h/2,.05,h,span,'#4a5450');
   for(let z=a+.10;z<b;z+=.32)block(wall.u+.25,z,wall.low+.4+h/2,.14,h,.13,'#b9c0b2');
  }
 }
 return plan.stats;
}
