import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
import {segmentDistance} from './physics.js';
import {scottGroundLayout} from './scott.js';

// Scott's photographed entrances and covered route, tied to the preserved GIS
// walls and mapped footways. Widths and short forecourt grading are estimates.
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{const t=clamp(v);return t*t*(3-2*t);};
function triangle(points,heights,ground,kind,sourceId){
 const[a,b,c]=points,det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const local=(x,z)=>{const u=((x-a[0])*(c[1]-a[1])-(z-a[1])*(c[0]-a[0]))/det,v=((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]))/det;return u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7?[u,v]:[Infinity,Infinity];};
 const value=(h,u,v)=>h[0]+(h[1]-h[0])*u+(h[2]-h[0])*v;
 return {kind,sourceId,u0:0,u1:1,d0:0,d1:1,local,at:(u,v)=>[a[0]+(b[0]-a[0])*u+(c[0]-a[0])*v,a[1]+(b[1]-a[1])*u+(c[1]-a[1])*v],height:(u,v)=>value(heights,u,v),ground:(u,v)=>value(ground,u,v),vertices:points.map((p,i)=>[p[0],heights[i],p[1]])};
}
export function planScottApproaches({ways,terrain}){
 const byId=new Map(ways.map(w=>[w.id,w])),building=byId.get(251382286),base=terrain.heightAt,surfaces=[],paths=[],entries=[],modeledPathIds=[];
 if(!building?.points)return {heightAt:base,surfaces,paths,entries,modeledPathIds,exclude:()=>false,stats:{entrances:0}};
 const layout=scottGroundLayout(building.points),datum=terrain.baseHeightForBuilding(building),{edge}=createLandmarks({}),rear=edge(building.points,9),rearMid=rear.length/2;
 const origin=rear.point(0),unit=rear.point(1),out=rear.point(0,1);
 const rearLocal=(x,z)=>[(x-origin[0])*(unit[0]-origin[0])+(z-origin[1])*(unit[1]-origin[1]),(x-origin[0])*(out[0]-origin[0])+(z-origin[1])*(out[1]-origin[1])];
 const rearTop=datum+layout.rearDoorBase,half=5.45,shoulder=4,canopy=2.36,end=8.36;
 const rearGrade=(x,z)=>{
  const[u,d]=rearLocal(x,z);if(d<.12||d>end||Math.abs(u-rearMid)>half+shoulder)return base(x,z);
  const weight=(1-smooth((Math.abs(u-rearMid)-4.75)/(half+shoulder-4.75)))*(1-smooth((d-canopy)/(end-canopy)));
  return base(x,z)*(1-weight)+(rearTop-.1)*weight;
 };
 const quad=(points,heights,ground,kind,id)=>{for(const ids of[[0,1,2],[0,2,3]])surfaces.push(triangle(ids.map(i=>points[i]),ids.map(i=>heights[i]),ids.map(i=>ground[i]),kind,id));};
 // The small canopy floor blends down into existing terrain over several metres;
 // it does not flatten the rear wing or the surrounding Mall lawn.
 const uCuts=[rearMid-half-shoulder,rearMid-half,rearMid+half,rearMid+half+shoulder],dCuts=[.12,canopy,5.6,end];
 for(let zone=0;zone<3;zone++)for(let band=0;band<3;band++){
  const a=uCuts[zone],b=uCuts[zone+1],c=dCuts[band],d=dCuts[band+1],nu=Math.ceil((b-a)/.65),nd=Math.ceil((d-c)/.65),paved=zone===1&&band<2;
  for(let i=0;i<nu;i++)for(let j=0;j<nd;j++){
   const u0=a+(b-a)*i/nu,u1=a+(b-a)*(i+1)/nu,d0=c+(d-c)*j/nd,d1=c+(d-c)*(j+1)/nd,points=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(q=>rear.point(...q)),ground=points.map(q=>rearGrade(...q));
   quad(points,ground.map(h=>h+(paved?.1:.018)),ground,paved?'scott-entry-paving':'scott-entry-lawn','scott-rear-forecourt');
  }
 }
 entries.push({id:'scott-rear-forecourt',door:rear.point(rearMid,.2),top:rearTop,edge:rear,mid:rearMid,canopyDepth:canopy,width:half*2,groundBlendDepth:end});
 paths.push({id:'scott-rear-forecourt',tags:{highway:'footway',source:'Photo-informed short canopy forecourt; extent and grade are estimates'},points:[rear.point(rearMid,5.6),rear.point(rearMid,.2)]});
 function strip(points,width,id,height=rearGrade){
  for(let segment=1;segment<points.length;segment++){
   const a=points[segment-1],b=points[segment],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<.01)continue;
   const n=Math.ceil(length/.65),nx=-dz/length,nz=dx/length;
   for(let i=0;i<n;i++){
    const aa=[a[0]+dx*i/n,a[1]+dz*i/n],bb=[a[0]+dx*(i+1)/n,a[1]+dz*(i+1)/n];
    for(let band=0;band<4;band++){
     const d0=-width/2+width*band/4,d1=-width/2+width*(band+1)/4,corners=[[aa,d0],[bb,d0],[bb,d1],[aa,d1]].map(([q,d])=>[q[0]+nx*d,q[1]+nz*d]),ground=corners.map(q=>height(...q));
     quad(corners,ground.map(h=>h+.1),ground,'scott-entry-paving',id);
    }
   }
  }
 }
 const underpass=byId.get(844107399);
 if(underpass?.points?.length>1){
  // The exact source route clears the nearest modeled column by >2.3m. Keep
  // that alignment rather than redirecting visitors through the support row.
  strip(underpass.points,2.4,'scott-underpass');modeledPathIds.push(underpass.id);
  paths.push({id:'scott-underpass',tags:{...underpass.tags,source:'OSM way844107399; width estimated, existing graded terrain retained'},points:underpass.points.map(q=>[...q])});
 }
 const sideSource=byId.get(320743320),steps=byId.get(320743323);
 if(sideSource?.points?.length>1&&steps?.points?.length>1){
  const side=edge(building.points,27),door=side.point(3.3,.22),start=sideSource.points.at(-1),length=Math.hypot(door[0]-start[0],door[1]-start[1]),top=datum+.08;
  // End at the existing step-head node. The documented stair run continues
  // away from this node; it stays owned by source-steps and is not covered.
  if(length>1&&length<6){
   const dx=(door[0]-start[0])/length,dz=(door[1]-start[1])/length,width=2.1;
   const along=(x,z)=>clamp(((x-start[0])*dx+(z-start[1])*dz)/length);
   const grade=(x,z)=>{const t=along(x,z),weight=smooth(t);return rearGrade(x,z)*(1-weight)+(top-.1)*weight;};
   strip([start,door],width,'scott-side-entry',grade);
   paths.push({id:'scott-side-entry',tags:{highway:'footway',source:'Short doorway join to sourceway320743320; source stairs320743323 retained'},points:[start.map(v=>v),door]});
   entries.push({id:'scott-side-entry',door,top,start,width,sourceStepsId:320743323});
  }
 }
 const cells=new Map(),size=8,key=(x,z)=>`${x},${z}`;
 for(const s of surfaces){const xs=s.vertices.map(v=>v[0]),zs=s.vertices.map(v=>v[2]);for(let x=Math.floor(Math.min(...xs)/size);x<=Math.floor(Math.max(...xs)/size);x++)for(let z=Math.floor(Math.min(...zs)/size);z<=Math.floor(Math.max(...zs)/size);z++){const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s);}}
 const heightAt=(x,z)=>{let h=-Infinity;for(const s of cells.get(key(Math.floor(x/size),Math.floor(z/size)))||[]){const[u,v]=s.local(x,z);if(Number.isFinite(u))h=Math.max(h,s.ground(u,v));}return h===-Infinity?base(x,z):h;};
 const exclude=(x,z,r=0)=>paths.some(path=>path.points.slice(1).some((b,i)=>segmentDistance(x,z,path.points[i],b)<(path.id==='scott-rear-forecourt'?half:1.3)+r))||(()=>{const[u,d]=rearLocal(x,z);return Math.abs(u-rearMid)<=half+r&&d>=.12-r&&d<=5.6+r;})();
 return {heightAt,surfaces,paths,entries,modeledPathIds,exclude,stats:{entrances:entries.length,underpassSourceId:underpass?.id,underpassWidthM:2.4,rearCanopyThreshold:rearTop,preservedSourceStepId:320743323,accuracy:'Mapped route retained; local forecourt, width and entrance levels are photo-informed estimates. No whole-wing plateau.'}};
}
export function addScottApproaches(plan,{add}){
 for(const s of plan.surfaces){let[a,b,c]=s.vertices.map(v=>[...v]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([a[0],a[2],b[0],b[2],c[0],c[2]],2));g.computeVertexNormals();add(g,s.kind==='scott-entry-lawn'?'@grass':'@scottConcrete');}
 return plan.stats;
}
