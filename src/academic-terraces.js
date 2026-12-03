import * as THREE from 'three';

// Source footways fix position; the architect's passage photograph supports
// paired stair runs, planted terraces and café umbrellas. Treads/widths/retaining
// details below are interpreted, not surveyed construction dimensions.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const close=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-7;
function frame(points){
 const segments=[];let length=0;
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],run=Math.hypot(b[0]-a[0],b[1]-a[1]);if(run<1e-7)continue;const t=[(b[0]-a[0])/run,(b[1]-a[1])/run];segments.push({a,b,start:length,end:length+run,run,t,n:[-t[1],t[0]]});length+=run;}
 const at=(u,d=0)=>{const s=segments.find(s=>u<=s.end)||segments.at(-1),q=u-s.start;return[s.a[0]+s.t[0]*q+s.n[0]*d,s.a[1]+s.t[1]*q+s.n[1]*d];};
 return{segments,length,at};
}
function triangleSurface(points,heights,kind,extra={}){
 const[a,b,c]=points,det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const local=(x,z)=>{const u=((x-a[0])*(c[1]-a[1])-(z-a[1])*(c[0]-a[0]))/det,v=((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]))/det;return u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7?[u,v]:[Infinity,Infinity];};
 return{kind,u0:0,u1:1,d0:0,d1:1,local,at:(u,v)=>[a[0]+(b[0]-a[0])*u+(c[0]-a[0])*v,a[1]+(b[1]-a[1])*u+(c[1]-a[1])*v],height:(u,v)=>heights[0]+(heights[1]-heights[0])*u+(heights[2]-heights[0])*v,vertices:points.map((p,i)=>[p[0],heights[i],p[1]]),...extra};
}
const rectTriangles=(at,u0,u1,d0,d1,height,kind,extra={})=>{
 const q=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]],points=q.map(p=>at(...p)),heights=q.map(p=>height(...p));
 return[[0,1,2],[0,2,3]].map(ids=>triangleSurface(ids.map(i=>points[i]),ids.map(i=>heights[i]),kind,extra));
};
const contains=(s,x,z)=>{const[u,d]=s.local(x,z);return u>=s.u0-1e-7&&u<=s.u1+1e-7&&d>=s.d0-1e-7&&d<=s.d1+1e-7;};
export function planAcademicTerraces({ways,terrain}){
 const base=terrain.heightAt,raw=terrain.rawHeightAt||base,byId=new Map(ways.map(w=>[w.id,w])),surfaces=[],flights=[],terraces=[],retaining=[],plantings=[],cafes=[];
 function flight(id,width,options={}){
  const way=options.way||byId.get(id);if(!way?.points||way.points.length<2)return;
  let points=way.points.filter((p,i,a)=>!i||!close(p,a[i-1])).map(p=>[...p]);
  if(raw(...points.at(-1))<raw(...points[0]))points.reverse();
  const f=frame(points),low=options.low??base(...points[0]),high=options.high??base(...points.at(-1)),rise=high-low;if(rise<.4||!f.length)return;
  const count=Math.ceil(rise/.165),riser=rise/count,sampleCount=Math.ceil(f.length/.25),samples=[];let previous=low;
  for(let i=0;i<=sampleCount;i++){const u=f.length*i/sampleCount;previous=clamp(Math.max(previous,(options.profile?low+rise*options.profile(u/f.length):raw(...f.at(u)))),low,high);samples.push({u,h:previous});}
  const boundaries=[0];for(let k=1;k<count;k++){const h=low+k*riser,i=samples.findIndex(s=>s.h>=h),a=samples[Math.max(0,i-1)],b=samples[Math.max(0,i)];boundaries.push(i<0?f.length:b.h>a.h?a.u+(b.u-a.u)*(h-a.h)/(b.h-a.h):b.u);}
  boundaries.push(f.length);for(let k=boundaries.length-2;k>0;k--)boundaries[k]=Math.min(boundaries[k],boundaries[k+1]-.28);
  if(boundaries[1]<.28)throw new Error(`Academic stair ${id} lacks usable tread depth`);
  const stairHeight=u=>low+(Math.min(count-1,Math.max(0,boundaries.findIndex((b,i)=>i>0&&u<=b)-1))+1)*riser;
  for(let k=0;k<count;k++)for(const s of f.segments){const a=Math.max(boundaries[k],s.start),b=Math.min(boundaries[k+1],s.end);if(b-a<1e-6)continue;const at=(u,d)=>[s.a[0]+s.t[0]*(u-s.start)+s.n[0]*d,s.a[1]+s.t[1]*(u-s.start)+s.n[1]*d];surfaces.push(...rectTriangles(at,a,b,-width/2,width/2,()=>low+(k+1)*riser,'academic-step',{sourceId:id}));}
  // Small endpoint aprons blend lateral crossfall into a level stair mouth.
  for(const end of[0,f.length]){const inward=end===0?1:-1,start=end===0?-2:f.length,finish=end===0?0:f.length+2,target=end===0?low:high;
   for(let u=start;u<finish-1e-6;u+=.5)for(let d=-width/2;d<width/2-1e-6;d+=.5){const u1=Math.min(finish,u+.5),d1=Math.min(width/2,d+.5),h=(q,r)=>{const t=clamp(Math.abs(q-end)/2,0,1);return target*(1-t)+base(...f.at(q,r))*t;};surfaces.push(...rectTriangles(f.at,u,u1,d,d1,h,'academic-apron',{sourceId:id}));}
  }
  const record={id,points:way.points.map(p=>[...p]),frame:f,width,count,riser,low,high,boundaries,heightAtStation:stairHeight,cheekWalls:options.cheekWalls||false};flights.push(record);return record;
 }
 const west=flight(844107412,3.1),east=flight(844107413,3.1);flight(688541176,2.6);
 // The Seminary courtyard photographs show stair runs and a broad intermediate
 // landing along this mapped ascent. Raster heights set endpoints; flight/landing
 // subdivisions and brick cheek heights remain photo-informed estimates.
 const seminaryProfile=t=>t<.18?t/.18*.48:t<.66?.48:.48+(t-.66)/.34*.52;
 flight(372376850,2.7,{profile:seminaryProfile,cheekWalls:true});
 const sage=byId.get(88914214),sagePath=byId.get(442708200);
 if(sage&&sagePath){
  const last=sagePath.points.at(-1),prior=sagePath.points.at(-2),dx=last[0]-prior[0],dz=last[1]-prior[1],length=Math.hypot(dx,dz);
  const end=[last[0]-dx/length*.55,last[1]-dz/length*.55];
  const door=terrain.baseHeightForBuilding(sage)+1.55;
  const profile=t=>t<.29?t/.29*.32:t<.48?.32:.32+(t-.48)/.52*.68;
  flight('sage-entrance',3.8,{way:{points:[prior,end]},low:base(...prior),high:door,profile});
 }
 if(west&&east){
  // The lawns occupy the photographed central passage only. Transverse dark
  // edges step with three gently rising planted bands; slopes remain distinct
  // from the parallel stair corridors and do not fill their clear walking width.
  const between=(t,v)=>{const a=west.frame.at(t*west.frame.length),b=east.frame.at(t*east.frame.length),dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),inset=2.15,q=inset+(length-2*inset)*v;return[a[0]+dx/length*q,a[1]+dz/length*q];};
  for(const[a,b]of[[.18,.38],[.40,.59],[.61,.79]]){
   const p=[between(a,0),between(b,0),between(b,1),between(a,1)],h0=raw(...between(a,.5))+.34,h1=raw(...between(b,.5))-.08;
   const heights=[h0,h1,h1,h0];const own=[[0,1,2],[0,2,3]].map(ids=>triangleSurface(ids.map(i=>p[i]),ids.map(i=>heights[i]),'academic-lawn'));
   surfaces.push(...own);terraces.push({points:p,heights});retaining.push({a:p[0],b:p[3],y:h0,height:.40});
   for(const v of[.22,.76]){const t=a+.045,pos=between(t,v),surface=own.find(s=>contains(s,...pos)),uv=surface.local(...pos);plantings.push({x:pos[0],z:pos[1],y:surface.height(...uv),tree:v===.22});}
  }
  for(const [a,b] of [[.38,.40],[.59,.61],[.79,.82]]){
   const at=(t,v)=>{const wa=west.frame.at(t*west.frame.length,0),ea=east.frame.at(t*east.frame.length,0),dx=ea[0]-wa[0],dz=ea[1]-wa[1],l=Math.hypot(dx,dz),q=west.width/2+(l-(west.width+east.width)/2)*v;return[wa[0]+dx/l*q,wa[1]+dz/l*q];};
   // Fine longitudinal slices preserve each adjacent tread level; crossfall
   // joins the two walks without introducing a vertical lip at either side.
   const slices=Math.ceil((b-a)*west.frame.length/.18);
   for(let i=0;i<slices;i++){
    const t0=a+(b-a)*i/slices,t1=a+(b-a)*(i+1)/slices;
    const h=(t,v)=>west.heightAtStation(t*west.frame.length)*(1-v)+east.heightAtStation(t*east.frame.length)*v;
    surfaces.push(...rectTriangles(at,t0,t1,0,1,h,'academic-cross-landing'));
   }
  }
  for(const v of[.3,.73]){const p=between(.88,v);cafes.push({x:p[0],z:p[1],y:base(...p)});}
 }
 // This is the terrain cut/fill sampler, not another offset. The visible skins
 // and walking contract use absolute heights; the terrain stays just below.
 const cells=new Map(),cellSize=8,key=(x,z)=>`${x},${z}`;
 for(const s of surfaces){const xs=s.vertices.map(p=>p[0]),zs=s.vertices.map(p=>p[2]);s.bounds={minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};for(let x=Math.floor(s.bounds.minX/cellSize);x<=Math.floor(s.bounds.maxX/cellSize);x++)for(let z=Math.floor(s.bounds.minZ/cellSize);z<=Math.floor(s.bounds.maxZ/cellSize);z++){const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s);}}
 const topAt=(x,z)=>{let h=-Infinity;const local=cells.get(key(Math.floor(x/cellSize),Math.floor(z/cellSize)));if(!local)return h;for(const s of local)if(x>=s.bounds.minX-1e-7&&x<=s.bounds.maxX+1e-7&&z>=s.bounds.minZ-1e-7&&z<=s.bounds.maxZ+1e-7&&contains(s,x,z)){const[u,d]=s.local(x,z);h=Math.max(h,s.height(u,d));}return h;};
 const heightAt=(x,z)=>{
  const h=topAt(x,z);if(h!==-Infinity){const stair=flights.some(f=>f.frame.segments.some(s=>{const dx=x-s.a[0],dz=z-s.a[1],u=dx*s.t[0]+dz*s.t[1];return u>=0&&u<=s.run&&Math.abs(dx*s.n[0]+dz*s.n[1])<=f.width/2;}));return h-(stair?.42:.16);}
  let ground=base(x,z);
  // A narrow cut around stairs keeps the 2m terrain mesh from bridging across
  // tread edges. Walking still uses exact surface levels, never this underfill.
  for(const f of flights)for(const s of f.frame.segments){
   const dx=x-s.a[0],dz=z-s.a[1],u=dx*s.t[0]+dz*s.t[1],d=Math.abs(dx*s.n[0]+dz*s.n[1]);
   if(u<0||u>s.run||d>f.width/2+2)continue;
   const blend=clamp((f.width/2+2-d)/1.3,0,1),cut=f.heightAtStation(s.start+u)-.42;
   ground=Math.min(ground,ground+(Math.min(ground,cut)-ground)*blend);
  }
  return ground;
 };
 const exclude=(x,z,r=0)=>topAt(x,z)!==-Infinity||flights.some(f=>f.frame.segments.some(s=>{const dx=x-s.a[0],dz=z-s.a[1],u=clamp(dx*s.t[0]+dz*s.t[1],0,s.run);return Math.hypot(dx-s.t[0]*u,dz-s.t[1]*u)<f.width/2+r+.35;}));
 return{heightAt,surfaces,flights,terraces,retaining,plantings,cafes,exclude,modeledPathIds:flights.map(f=>f.id),stats:{stairways:flights.length,treads:flights.reduce((a,f)=>a+f.count,0),lawnTerraces:terraces.length,sourcePathIds:flights.map(f=>f.id),accuracy:'OSM path positions (Sage final approach shortened at facade); photo-informed Seminary and Sage stair subdivision; and DEM broad levels; photo-informed terrace arrangement and inferred widths/treads, not surveyed construction.'}};
}
export function addAcademicTerraces(plan,{add,box,circles=[]}){
 const surfaceMaterial=kind=>kind==='academic-lawn'?'@grass':'@campusLimestone';
 for(const s of plan.surfaces){let [a,b,c]=s.vertices.map(v=>[...v]);const cross=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);if(cross<0)[b,c]=[c,b];const p=[...a,...b,...c],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute([a[0],a[2],b[0],b[2],c[0],c[2]],2));g.computeVertexNormals();add(g,surfaceMaterial(s.kind));}
 const beam=(a,b,r,color)=>{const aa=new THREE.Vector3(...a),bb=new THREE.Vector3(...b),g=new THREE.CylinderGeometry(r,r,aa.distanceTo(bb),7);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),bb.clone().sub(aa).normalize()));g.translate(...aa.add(bb).multiplyScalar(.5).toArray());add(g,color);};
 // Explicit vertical risers make shallow terrain tessellation unable to erase
 // the tread silhouette. Their upper/lower heights match the walking surfaces.
 for(const f of plan.flights){for(let k=0;k<f.count;k++){const u=f.boundaries[k],a=f.frame.at(u,-f.width/2),b=f.frame.at(u,f.width/2),lo=f.low+k*f.riser,hi=lo+f.riser,p=[a[0],lo,a[1],b[0],lo,b[1],b[0],hi,b[1],a[0],lo,a[1],b[0],hi,b[1],a[0],hi,a[1]],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...p,...p.slice(0,3),...p.slice(6,9),...p.slice(3,6),...p.slice(9,12),...p.slice(15,18),...p.slice(12,15)],3));g.computeVertexNormals();add(g,'#8c9290');}
  if(f.cheekWalls)for(const side of[-1,1])for(let u=0;u<f.frame.length;u+=1.2){
   const v=Math.min(f.frame.length,u+1.2),a=f.frame.at(u,side*(f.width/2+.19)),b=f.frame.at(v,side*(f.width/2+.19)),h=f.heightAtStation((u+v)/2),length=Math.hypot(b[0]-a[0],b[1]-a[1]),angle=-Math.atan2(b[1]-a[1],b[0]-a[0]);
   box((a[0]+b[0])/2,h+.41,(a[1]+b[1])/2,length+.025,.82,.32,'@campusBrickWarm',angle);
   box((a[0]+b[0])/2,h+.86,(a[1]+b[1])/2,length+.045,.10,.41,'@campusLimestone',angle);
   for(let q=0;q<=1;q+=.25)circles.push({x:a[0]+(b[0]-a[0])*q,z:a[1]+(b[1]-a[1])*q,r:.21});
  }
  for(const side of[-1,1])for(const s of f.frame.segments){const n=Math.max(1,Math.ceil(s.run/2.1));for(let i=0;i<n;i++){const u=s.start+s.run*i/n,v=s.start+s.run*(i+1)/n;const inner=f.id===844107412&&side===1||f.id===844107413&&side===-1;if(inner&&[[.38,.40],[.59,.61],[.79,.82]].some(([a,b])=>u/f.frame.length<b+.006&&v/f.frame.length>a-.006))continue;const a=f.frame.at(u,side*(f.width/2-.12)),b=f.frame.at(v,side*(f.width/2-.12)),ha=f.heightAtStation(u)+.92,hb=f.heightAtStation(v)+.92;box(a[0],ha-.46,a[1],.045,.92,.045,'@campusMetal');beam([a[0],ha,a[1]],[b[0],hb,b[1]],.027,'@campusMetal');}}
 }
 for(const e of plan.retaining){const dx=e.b[0]-e.a[0],dz=e.b[1]-e.a[1],length=Math.hypot(dx,dz);box((e.a[0]+e.b[0])/2,e.y-e.height/2,(e.a[1]+e.b[1])/2,length,e.height,.30,'#727b72',-Math.atan2(dz,dx));box((e.a[0]+e.b[0])/2,e.y+.035,(e.a[1]+e.b[1])/2,length+.08,.10,.46,'#a2a494',-Math.atan2(dz,dx));}
 // Source-inspired planting ribbons stay low so the stair and terrace edges
 // remain legible. Mature/sapling trees use the shared foliage renderer upstream.
 const grassPositions=[],leafPositions=[],flowerPositions=[];
 const tri=(out,a,b,c)=>out.push(...a,...b,...c,...c,...b,...a);
 for(const e of plan.retaining){
  const dx=e.b[0]-e.a[0],dz=e.b[1]-e.a[1],length=Math.hypot(dx,dz),tx=dx/length,tz=dz/length;
  let nx=-tz,nz=tx;if(nz>0){nx=-nx;nz=-nz;}
  const steps=Math.max(4,Math.floor(length/.6));
  for(let i=0;i<steps;i++){
   const along=(i+.5)*length/steps,jitter=Math.sin(i*2.31)*.12,offset=.28+(i%3)*.11;
   const x=e.a[0]+tx*(along+jitter)+nx*offset,z=e.a[1]+tz*(along+jitter)+nz*offset,y=plan.heightAt(x,z)+.18;
   // A loose fan of narrow bent grass blades, with no opaque shrub core.
   for(let k=0;k<9;k++){const a=k*2.399+i*.7,r=.07+(k%3)*.04,bx=x+Math.cos(a)*r,bz=z+Math.sin(a)*r,h=.2+((i*7+k*3)%11)*.019,w=.014,lean=.06+((i+k)%4)*.02;
    const side=[Math.cos(a+Math.PI/2)*w,Math.sin(a+Math.PI/2)*w],mid=[bx+Math.cos(a)*lean*.3,y+h*.57,bz+Math.sin(a)*lean*.3],tip=[bx+Math.cos(a)*lean,y+h,bz+Math.sin(a)*lean];
    tri(grassPositions,[bx-side[0],y,bz-side[1]],[bx+side[0],y,bz+side[1]],mid);tri(grassPositions,[mid[0]-side[0]*.5,mid[1],mid[2]-side[1]*.5],[mid[0]+side[0]*.5,mid[1],mid[2]+side[1]*.5],tip);
   }
   // Sparse perennial leaves and tiny muted blossoms break up the rhythm.
   if(i%3===0)for(let k=0;k<5;k++){const a=k*Math.PI*2/5+i*.6,cx=x+Math.cos(a)*.09,cz=z+Math.sin(a)*.09,h=.15+k*.023,tip=[x+Math.cos(a)*.23,y+h, z+Math.sin(a)*.23],side=[Math.cos(a+Math.PI/2)*.055,Math.sin(a+Math.PI/2)*.055];tri(leafPositions,[x,y+.04,z],[cx+side[0],y+h*.7,cz+side[1]],tip);tri(leafPositions,[x,y+.04,z],tip,[cx-side[0],y+h*.7,cz-side[1]]);}
   if(i%7===2){const fy=y+.32;for(let k=0;k<5;k++){const a=k*Math.PI*2/5,r=.043;tri(flowerPositions,[x,fy,z],[x+Math.cos(a-.35)*r,fy+.012,z+Math.sin(a-.35)*r],[x+Math.cos(a+.35)*r,fy+.012,z+Math.sin(a+.35)*r]);}}
  }
 }
 for(const[positions,color]of[[grassPositions,'#9aab75'],[leafPositions,'#698568'],[flowerPositions,'#cba99a']])if(positions.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();add(g,color);}
 for(const p of plan.cafes){
  box(p.x,p.y+1.18,p.z,.05,2.36,.05,'@campusMetal');const canopy=new THREE.ConeGeometry(1.8,.5,10,1,true);canopy.translate(p.x,p.y+2.42,p.z);add(canopy,'#a63842');const table=new THREE.CylinderGeometry(.7,.7,.07,16);table.translate(p.x,p.y+.78,p.z);add(table,'#827966');circles.push({x:p.x,z:p.z,r:.75});
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.35,dx=Math.sin(a),dz=Math.cos(a),x=p.x+dx*1.04,z=p.z+dz*1.04,y=plan.heightAt(x,z);
   box(x,y+.46,z,.48,.06,.46,'#897f69',a);box(x+dx*.22,y+.78,z+dz*.22,.48,.56,.055,'#8a816e',a);
   for(const u of[-.18,.18])for(const v of[-.17,.17])box(x+Math.cos(a)*u+dx*v,y+.22,z-Math.sin(a)*u+dz*v,.035,.44,.035,'@campusMetal');
   circles.push({x,z,r:.29});
  }
 }
 return plan.stats;
}
