import {inside,segmentDistance} from './physics.js';
import {isGroundBuilding} from './map-semantics.js';

const APRON=.35,BLEND=5,REACH=APRON+BLEND,CELL=32;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const median=values=>{const p=[...values].sort((a,b)=>a-b),m=Math.floor(p.length/2);return p.length%2?p[m]:(p[m-1]+p[m])/2;};
const boxOf=p=>({minX:Math.min(...p.map(q=>q[0])),maxX:Math.max(...p.map(q=>q[0])),minZ:Math.min(...p.map(q=>q[1])),maxZ:Math.max(...p.map(q=>q[1]))});
const near=(x,z,b,r)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
const distance=(x,z,p)=>Math.min(...p.map((a,i)=>segmentDistance(x,z,a,p[(i+1)%p.length])));
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function segmentGap(a,b,c,d){
 if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0;
 return Math.min(segmentDistance(...a,c,d),segmentDistance(...b,c,d),segmentDistance(...c,a,b),segmentDistance(...d,a,b));
}
function footprintGap(a,b){
 if(a.points.some(p=>inside(...p,b.points))||b.points.some(p=>inside(...p,a.points)))return 0;
 let best=Infinity;
 for(let i=0;i<a.points.length;i++)for(let j=0;j<b.points.length;j++){
  best=Math.min(best,segmentGap(a.points[i],a.points[(i+1)%a.points.length],b.points[j],b.points[(j+1)%b.points.length]));
  if(best<.001)return best;
 }return best;
}

/** Terrain Y is relative to data.datumM NAVD88. Building plateaus are explicit
 * modeling adjustments; rawHeightAt remains unmodified source-grid sampling. */
export function createTerrain(data,buildings=[]){
 const {bounds,columns,rows,stepX,stepZ,datumM}=data;
 if(!bounds||columns<2||rows<2||data.heights?.length!==columns*rows||!(stepX>0&&stepZ>0))throw new Error('Invalid terrain grid');
 const values=Float32Array.from(data.heights,v=>v*data.heightScale);
 if(!Number.isFinite(datumM)||values.some(v=>!Number.isFinite(v)))throw new Error('Non-finite terrain data');
 const context=data.context;
 const contextValues=context?Float32Array.from(context.heights,v=>v*context.heightScale):null;
 if(context&&(contextValues.length!==context.columns*context.rows||contextValues.some(v=>!Number.isFinite(v))))throw new Error('Invalid context terrain grid');
 function sample(grid,array,x,z){
  const u=clamp((x-grid.bounds.minX)/grid.stepX,0,grid.columns-1),v=clamp((z-grid.bounds.minZ)/grid.stepZ,0,grid.rows-1);
  const ix=Math.floor(u),iz=Math.floor(v),jx=Math.min(ix+1,grid.columns-1),jz=Math.min(iz+1,grid.rows-1),a=u-ix,b=v-iz;
  return (array[iz*grid.columns+ix]*(1-a)+array[iz*grid.columns+jx]*a)*(1-b)+(array[jz*grid.columns+ix]*(1-a)+array[jz*grid.columns+jx]*a)*b;
 }
 function rawHeightAt(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z))throw new Error('Terrain query coordinates must be finite');
  const inner=sample(data,values,x,z);if(!context)return inner;
  const edge=Math.min(x-bounds.minX,bounds.maxX-x,z-bounds.minZ,bounds.maxZ-z);
  if(edge>=12)return inner;
  const outer=sample(context,contextValues,x,z);if(edge<=0)return outer;
  // Join different source-grid resolutions across a 12m inward border band.
  // This explicit visualization blend avoids a height seam at the play edge.
  const a=edge/12,w=a*a*(3-2*a);return outer*(1-w)+inner*w;
 }
 // Local photo-reviewed lawns use a bounded low-pass treatment of the source
 // grid. This is authored grading, not an updated elevation survey. Preserve
 // broad slopes and rawHeightAt; never flatten the campus or alter other areas.
 const gradeZones=buildings.filter(b=>b.terrainGradeReview&&b.points?.length>=3).map(b=>boxOf(b.points));
 let reviewedValues=null;
 if(gradeZones.length){
  reviewedValues=values.slice();const kernel=[1,4,6,4,1];
  for(let iz=0;iz<rows;iz++)for(let ix=0;ix<columns;ix++){
   const x=bounds.minX+ix*stepX,z=bounds.minZ+iz*stepZ;
   let weight=0;
   for(const zone of gradeZones){const d=Math.hypot(Math.max(zone.minX-x,0,x-zone.maxX),Math.max(zone.minZ-z,0,z-zone.maxZ));const t=clamp((12-d)/8,0,1);weight=Math.max(weight,t*t*(3-2*t));}
   if(!weight)continue;
   let average=0;for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)average+=rawHeightAt(x+dx*2,z+dz*2)*kernel[dx+2]*kernel[dz+2]/256;
   const i=iz*columns+ix;reviewedValues[i]=values[i]+clamp(average-values[i],-.45,.45)*weight;
  }
 }
 const reviewedHeightAt=(x,z)=>{
  if(!reviewedValues||!gradeZones.some(b=>near(x,z,b,14)))return rawHeightAt(x,z);
  return rawHeightAt(x,z)+sample(data,reviewedValues,x,z)-sample(data,values,x,z);
 };
 function anchorFor(b){
  const override=b.terrainAnchorPoint;
  if(override){const x=Array.isArray(override)?override[0]:override.x,z=Array.isArray(override)?override[1]:override.z;return {height:rawHeightAt(x,z),override:true,samples:1};}
  const p=b.points,heights=[];
  for(let i=0;i<p.length;i++){
   const a=p[i],q=p[(i+1)%p.length],dx=q[0]-a[0],dz=q[1]-a[1],length=Math.hypot(dx,dz);if(length<.01)continue;
   let nx=dz/length,nz=-dx/length;
   if(inside((a[0]+q[0])/2+nx*.1,(a[1]+q[1])/2+nz*.1,p)){nx=-nx;nz=-nz;}
   const count=Math.max(1,Math.ceil(length/2.5));
   for(let j=0;j<count;j++){const t=(j+.5)/count;heights.push(rawHeightAt(a[0]+dx*t+nx*.65,a[1]+dz*t+nz*.65));}
  }
  return {height:heights.length?median(heights):rawHeightAt(...p[0]),override:false,samples:heights.length};
 }
 // Reviewed hillside buildings expose lower storeys instead of flattening an
 // entire long footprint. Their model datum is still stable (anchorFor), but
 // the surrounding source slope is retained for authored stairs and terraces.
 const foundations=buildings.filter(b=>isGroundBuilding(b)&&b.points?.length>=3&&b.terrainFoundationMode!=='natural').map(b=>{
  const points=b.points.length>1&&Math.hypot(b.points[0][0]-b.points.at(-1)[0],b.points[0][1]-b.points.at(-1)[1])<.01?b.points.slice(0,-1):b.points;
  return {b,points,bounds:boxOf(points),...anchorFor(b)};
 });
 const cells=new Map(),key=(x,z)=>`${x},${z}`;
 foundations.forEach((f,index)=>{for(let x=Math.floor((f.bounds.minX-REACH)/CELL);x<=Math.floor((f.bounds.maxX+REACH)/CELL);x++)for(let z=Math.floor((f.bounds.minZ-REACH)/CELL);z<=Math.floor((f.bounds.maxZ+REACH)/CELL);z++){const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(index);}});
 // Touching / nearly touching walls cannot sustain two different rigid ground
 // levels at the same XY. Join those foundations before blending; this also
 // keeps short hard aprons from overlapping with conflicting target heights.
 const parent=foundations.map((_,i)=>i),find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));
 for(let i=0;i<foundations.length;i++){
  const a=foundations[i],possible=new Set();
  for(let x=Math.floor(a.bounds.minX/CELL);x<=Math.floor(a.bounds.maxX/CELL);x++)for(let z=Math.floor(a.bounds.minZ/CELL);z<=Math.floor(a.bounds.maxZ/CELL);z++)for(const j of cells.get(key(x,z))||[])if(j>i)possible.add(j);
  for(const j of possible){const b=foundations[j];if(b.bounds.minX>a.bounds.maxX+.75||a.bounds.minX>b.bounds.maxX+.75||b.bounds.minZ>a.bounds.maxZ+.75||a.bounds.minZ>b.bounds.maxZ+.75)continue;
   if(footprintGap(a,b)<=.75)parent[find(j)]=find(i);
  }
 }
 const groups=new Map();foundations.forEach((f,i)=>{const g=find(i);if(!groups.has(g))groups.set(g,[]);groups.get(g).push(f);});
 for(const group of groups.values()){const specified=group.filter(f=>f.override),height=median((specified.length?specified:group).map(f=>f.height));for(const f of group)f.height=height;}
 const byObject=new Map(foundations.map(f=>[f.b,f])),byId=new Map(foundations.filter(f=>f.b.id!==undefined).map(f=>[f.b.id,f]));
 function baseHeightForBuilding(b){
  const known=byObject.get(b)||byId.get(b.id);return known?known.height:anchorFor(b).height;
 }
 function heightAt(x,z){
  const raw=reviewedHeightAt(x,z),indices=cells.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));if(!indices)return raw;
  let total=1,height=raw;
  for(const index of indices){const f=foundations[index];if(!near(x,z,f.bounds,REACH))continue;
   const d=inside(x,z,f.points)?0:distance(x,z,f.points);if(d>=REACH)continue;
   if(d<=APRON)return f.height; // all overlapping hard aprons share a group
   const t=clamp((REACH-d)/BLEND,0,1),influence=t*t*(3-2*t);
   // Partition-of-unity weights approach the rigid plateau continuously and
   // mix all overlapping falloffs. Never switch to whichever building is nearest.
   const weight=influence/Math.max(1e-12,1-influence);total+=weight;height+=f.height*weight;
  }
  return height/total;
 }
 let min=Infinity,max=-Infinity;for(const v of contextValues||values){min=Math.min(min,v);max=Math.max(max,v);}
 const stats={source:data.source?.title,datumM,gridColumns:columns,gridRows:rows,gridSpacingX:stepX,gridSpacingZ:stepZ,minimumRawY:min,maximumRawY:max,reviewedGradeZones:gradeZones.length,reviewedGradeMaxAdjustmentM:.45,foundationCount:foundations.length,foundationGroups:groups.size,joinedFoundationBuildings:[...groups.values()].filter(g=>g.length>1).reduce((s,g)=>s+g.length,0),entranceAnchorOverrides:foundations.filter(f=>f.override).length,apronM:APRON,blendM:BLEND,contextGrid:context?{columns:context.columns,rows:context.rows,spacingX:context.stepX,spacingZ:context.stepZ,sourceResolutionM:4,borderBlendM:12}:null,outsideBounds:'Clamped outside outermost available source grid; no surveyed extrapolation',foundationMethod:'Median exterior-edge samples; touching groups share anchor; optional terrainAnchorPoint overrides. Authored rigid plateaus and continuous 5m blends.'};
 return {rawHeightAt,heightAt,baseHeightForBuilding,datumM,stats,bounds:{...bounds},contextBounds:{...(context?.bounds||bounds)}};
}
