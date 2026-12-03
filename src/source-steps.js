import * as THREE from 'three';

// Source path locations are retained; DEM-derived rises/counts are approximate.
// A bare-earth raster cannot certify individual treads or covered stair levels.
const DEFAULT_WIDTH=2.4,TARGET_RISER=.17,MIN_TREAD=.24,CLEARANCE=.025;
const finitePoint=p=>Array.isArray(p)&&p.length>=2&&p.every(Number.isFinite);
const inBounds=(p,b)=>!b||p[0]>=b.minX&&p[0]<=b.maxX&&p[1]>=b.minZ&&p[1]<=b.maxZ;
function skipReason(tags){
 if(tags.tunnel&&tags.tunnel!=='no'||tags.location==='underground')return 'underground';
 if(tags.bridge&&tags.bridge!=='no'||tags.location==='overground'||tags.location==='elevated')return 'elevated';
 if(tags.conveying&&tags.conveying!=='no'||tags.escalator&&tags.escalator!=='no')return 'escalator';
 if(tags.indoor&&tags.indoor!=='no')return 'indoor';
 if(['level','layer'].some(k=>tags[k]!==undefined&&(!/^[-+]?\d+(?:\.\d+)?$/.test(String(tags[k]))||Number(tags[k])!==0))||Number(tags.min_height)>0)return 'non-ground-or-unknown-level';
 return null;
}
function pathFrame(points){
 const segments=[],stations=[0];let length=0;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],run=Math.hypot(dx,dz);if(run<.00001)continue;
  const tangent=[dx/run,dz/run],normal=[-dz/run,dx/run];
  segments.push({a,b,start:length,end:length+run,run,tangent,normal});length+=run;stations.push(length);
 }
 const at=(distance,cross=0)=>{const s=segments.find(s=>distance<=s.end)||segments.at(-1),u=distance-s.start;return[s.a[0]+s.tangent[0]*u+s.normal[0]*cross,s.a[1]+s.tangent[1]*u+s.normal[1]*cross];};
 return{segments,length,at,stations};
}

export function planSourceSteps(ways,{heightAt,bounds}={}){
 if(typeof heightAt!=='function')throw new Error('Source stairs require a terrain height sampler');
 const surfaces=[],flights=[],modeledIds=[],skipped=[];
 for(const way of ways){
  if(way.tags?.highway!=='steps')continue;
  const tags=way.tags,skip=reason=>skipped.push({id:way.id,reason});let reason=skipReason(tags);if(reason){skip(reason);continue;}
  let points=way.points?.map(p=>[...p]);
  if(!points||points.length<2||points.some(p=>!finitePoint(p))){skip('invalid-points');continue;}
  points=points.filter((p,i)=>i===0||Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1])>.00001);
  if(points.length<2||points.some(p=>!inBounds(p,bounds))){skip('outside-playable-bounds');continue;}
  const endpoints=points.map(p=>heightAt(...p));if(endpoints.some(h=>!Number.isFinite(h))){skip('missing-height');continue;}
  const start=endpoints[0],finish=endpoints.at(-1),rise=Math.abs(finish-start);
  if(rise<.25){skip('near-flat-source-rise');continue;}
  // Orientation is derived from terrain, not an assumed OSM node direction.
  if(finish<start)points=points.slice().reverse();
  const low=Math.min(start,finish),high=Math.max(start,finish),frame=pathFrame(points),{segments,length,at}=frame;
  if(length<1||rise/length>.75){skip('too-short-or-steep');continue;}
  if(segments.some((s,i)=>i>0&&s.tangent[0]*segments[i-1].tangent[0]+s.tangent[1]*segments[i-1].tangent[1]<Math.cos(5*Math.PI/180))){skip('unresolved-turn-or-switchback');continue;}
  const widthTag=/^\d+(?:\.\d+)?\s*m?$/.test(tags.width||'')?parseFloat(tags.width):null;
  const taggedWidth=widthTag!==null&&widthTag>=.8&&widthTag<=5;
  const width=taggedWidth?widthTag:DEFAULT_WIDTH,half=width/2;
  if(segments.some(s=>[s.start,s.end].some(u=>[-half,half].some(d=>!inBounds(at(u,d),bounds))))){skip('corridor-outside-bounds');continue;}
  const tagged=tags.step_count!==undefined,count=tagged?Number(tags.step_count):Math.ceil(rise/TARGET_RISER);
  if(!Number.isInteger(count)||count<2||count>100||rise/count>.205||length/count<MIN_TREAD){skip(tagged?'unsupported-source-step-count':'too-short-for-risers');continue;}
  const riser=rise/count,sampleCount=Math.max(2,Math.ceil(length/.12)),samples=[];
  let maxGround=-Infinity,maxBacktrack=0;
  for(let i=0;i<=sampleCount;i++){
   const u=length*i/sampleCount,values=[-half,-half/2,0,half/2,half].map(d=>heightAt(...at(u,d))),ground=Math.max(...values);
   maxGround=Math.max(maxGround,ground);maxBacktrack=Math.max(maxBacktrack,maxGround-ground);samples.push({u,ground,envelope:maxGround,values});
  }
  if(samples.some(s=>s.values.some(h=>!Number.isFinite(h)))){skip('missing-height');continue;}
  if([samples[0],samples.at(-1)].some((s,i)=>s.values.some(h=>Math.abs(h-(i?high:low))>.16))){skip('unresolved-endpoint-crossfall');continue;}
  if(maxGround>high+CLEARANCE-.003||maxBacktrack>.35){skip('terrain-crest-or-reversal');continue;}
  const limits=[0];
  for(let k=1;k<count;k++){
   const target=low+k*riser,idx=samples.findIndex(s=>s.envelope>target);
   if(idx<0){limits.push(length);continue;}
   const b=samples[idx],a=samples[Math.max(0,idx-1)],span=b.envelope-a.envelope;
   limits.push(span>1e-8?a.u+(b.u-a.u)*(target-a.envelope)/span:a.u);
  }
  limits.push(length);
  // Move crowded boundaries earlier, never later into the underlying hillside.
  for(let i=limits.length-2;i>0;i--)limits[i]=Math.min(limits[i],limits[i+1]-MIN_TREAD);
  if(limits[1]<MIN_TREAD){skip('terrain-too-steep-for-treads');continue;}
  const outsideLow=heightAt(...at(-.16)),outsideHigh=heightAt(...at(length+.16));
  if(!Number.isFinite(outsideLow)||!Number.isFinite(outsideHigh)){skip('missing-height');continue;}
  if(Math.abs(low+riser+CLEARANCE-outsideLow)>.23||Math.abs(high+CLEARANCE-outsideHigh)>.23){skip('unresolved-endpoint-ledge');continue;}
  let maxFill=0;
  for(const s of samples){const k=Math.min(count-1,Math.max(0,limits.findIndex((u,i)=>i>0&&s.u<=u)-1));maxFill=Math.max(maxFill,low+(k+1)*riser+CLEARANCE-Math.min(...s.values));}
  if(maxFill>.65){skip('excessive-inferred-fill');continue;}
  const flightSurfaces=[];
  for(let k=0;k<count;k++)for(const segment of segments){
   const a=Math.max(limits[k],segment.start),b=Math.min(limits[k+1],segment.end);if(b-a<.00001)continue;
   const {tangent:t,normal:n}=segment,origin=segment.a,h=low+(k+1)*riser+CLEARANCE;
   const local=(x,z)=>[(x-origin[0])*t[0]+(z-origin[1])*t[1],(x-origin[0])*n[0]+(z-origin[1])*n[1]];
   const surfaceAt=(u,d)=>[origin[0]+t[0]*u+n[0]*d,origin[1]+t[1]*u+n[1]*d];
   // Tiny overlap closes a near-collinear OSM node join without straightening it.
   const join0=a===segment.start&&a>0?.015:0,join1=b===segment.end&&b<length?.015:0;
   flightSurfaces.push({kind:'source-step',sourceId:way.id,tread:k,u0:a-segment.start-join0,u1:b-segment.start+join1,d0:-half,d1:half,height:()=>h,local,at:surfaceAt});
  }
  surfaces.push(...flightSurfaces);modeledIds.push(way.id);
  flights.push({id:way.id,name:tags.name||null,points:way.points.map(p=>[...p]),surfaces:flightSurfaces,width,widthSource:taggedWidth?'OSM width':'estimated',count,countSource:tagged?'OSM step_count':'inferred from terrain rise',rise,riser,length,maxFill,low,high});
 }
 const reasons={};for(const s of skipped)reasons[s.reason]=(reasons[s.reason]||0)+1;
 return{surfaces,flights,modeledIds,heightAt,stats:{candidateWays:flights.length+skipped.length,modeledWays:flights.length,modeledWayIds:[...modeledIds],treads:flights.reduce((n,f)=>n+f.count,0),skipped,reasons,accuracy:'OSM path positions; DEM-inferred tread levels and counts, widths estimated unless tagged. Not surveyed stairs.'}};
}

export function addSourceSteps(plan,{add}){
 for(const s of plan.surfaces){
  const n=Math.max(1,Math.ceil((s.u1-s.u0)/.4)),across=Math.max(2,Math.ceil((s.d1-s.d0)/.4)),positions=[],uv=[];
  const point=(u,d,bottom=false)=>{const q=s.at(u,d),top=s.height(u,d);return[q[0],bottom?Math.min(top-.06,plan.heightAt(...q)-.035):top,q[1]];};
  const triangle=(a,b,c)=>{for(const p of[a,b,c]){positions.push(...p);uv.push(p[0],p[2]);}};
  const quad=(a,b,c,d,up=false)=>{if(up){const ab=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),ac=new THREE.Vector3(...c).sub(new THREE.Vector3(...a));if(ab.cross(ac).y<0){triangle(a,c,b);triangle(a,d,c);return;}}triangle(a,b,c);triangle(a,c,d);};
  for(let i=0;i<n;i++)for(let j=0;j<across;j++){
   const a=s.u0+(s.u1-s.u0)*i/n,b=s.u0+(s.u1-s.u0)*(i+1)/n,c=s.d0+(s.d1-s.d0)*j/across,d=s.d0+(s.d1-s.d0)*(j+1)/across;
   quad(point(a,c),point(b,c),point(b,d),point(a,d),true);
  }
  const perimeter=[];for(let i=0;i<n;i++)perimeter.push([s.u0+(s.u1-s.u0)*i/n,s.d0]);for(let j=0;j<across;j++)perimeter.push([s.u1,s.d0+(s.d1-s.d0)*j/across]);for(let i=n;i>0;i--)perimeter.push([s.u0+(s.u1-s.u0)*i/n,s.d1]);for(let j=across;j>0;j--)perimeter.push([s.u0,s.d0+(s.d1-s.d0)*j/across]);
  for(let i=0;i<perimeter.length;i++){const a=perimeter[i],b=perimeter[(i+1)%perimeter.length],aa=point(...a),bb=point(...b),ab=point(...a,true),ba=point(...b,true);quad(aa,ab,ba,bb);quad(bb,ba,ab,aa);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,'@campusLimestone');
 }
 return plan.stats;
}
