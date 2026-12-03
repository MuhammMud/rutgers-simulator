import * as THREE from 'three';
import {buildGeology} from './geology-refinement.js';
import {buildVanNest} from './vannest-refinement.js';
import {buildSchanck} from './schanck-refinement.js';

// Rutgers IP&O May-2024 gallery photographs inform these original exterior
// studies. The OSM source polygons remain untouched. All elevations, roof
// pitches and facade dimensions are authored estimates (QUEENS_REFERENCES.md).
const IDS={251381757:'geology',251382376:'vanNest',251382275:'schanck'};
export const QUEENS_CONTEXT_IDS=Object.keys(IDS).map(Number);
const ring=p=>p.length>1&&Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1).map(q=>[...q]):p.map(q=>[...q]);
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

function hip(points,eave,rise){
 const [a,b,c,d]=points,l=Math.hypot(b[0]-a[0],b[1]-a[1]),w=Math.hypot(d[0]-a[0],d[1]-a[1]),inset=Math.min(l*.28,w*.48),axis=[(b[0]-a[0])/l,(b[1]-a[1])/l];
 const start=mix(a,d,.5),end=mix(b,c,.5),ra=[start[0]+axis[0]*inset,eave+rise,start[1]+axis[1]*inset],rb=[end[0]-axis[0]*inset,eave+rise,end[1]-axis[1]*inset];
 const [aa,bb,cc,dd]=points.map(q=>[q[0],eave,q[1]]);
 return [[aa,bb,rb,ra],[bb,cc,rb],[cc,dd,ra,rb],[dd,aa,ra]];
}

// Source porch joins are not exactly collinear (up to six centimetres here).
// Clip each roof plane to the actual main-wall polygon instead of silently
// replacing those small source offsets with a rectangular bounding box.
function clipRoof(facets,boundary){
 const triangles=THREE.ShapeUtils.triangulateShape(boundary.map(p=>new THREE.Vector2(...p)),[]),result=[];
 const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 for(const f of facets){
  const a=new THREE.Vector3(...f[0]),n=new THREE.Vector3().crossVectors(new THREE.Vector3(...f[1]).sub(a),new THREE.Vector3(...f[2]).sub(a));
  for(const tri of triangles){
   const clip=tri.map(i=>boundary[i]),direction=Math.sign(cross(clip[0],clip[1],clip[2]));let part=f.map(p=>[p[0],p[2]]);
   for(let j=0;j<3;j++){
    const c=clip[j],d=clip[(j+1)%3],out=[];
    for(let k=0;k<part.length;k++){const p=part[k],q=part[(k+1)%part.length],dp=cross(c,d,p)*direction,dq=cross(c,d,q)*direction;if(dp>=-1e-7)out.push(p);if((dp>=0)!==(dq>=0)){const t=dp/(dp-dq);out.push(mix(p,q,t));}}
    part=out;if(part.length<3)break;
   }
   if(part.length>=3){const area=Math.abs(part.reduce((sum,p,i)=>{const q=part[(i+1)%part.length];return sum+p[0]*q[1]-q[0]*p[1];},0));if(area>.00001)result.push(part.map(p=>[p[0],a.y-(n.x*(p[0]-a.x)+n.z*(p[1]-a.z))/n.y,p[1]]));}
  }
 }
 return result;
}

export function planQueensContext(b){
 const kind=IDS[b.id];if(!kind)return null;const p=ring(b.points);
 if(kind==='geology'||kind==='vanNest'){
  const frame=(kind==='geology'?[2,3,4,5]:[0,1,2,3]).map(i=>p[i]),body=(kind==='geology'?[2,3,4,5,6,1]:[0,1,2,3,4,8]).map(i=>p[i]);
  const height=kind==='geology'?13.9:12.8;
  return {kind,sourceOutline:p,frame,volumes:[{name:'main-body',points:body,height}],roofFacets:clipRoof(hip(frame,height+.06,kind==='geology'?.85:.8),body),frontIndex:3};
 }
 // OSM records one coarse elongated, chamfered envelope. The visible tower,
 // lower octagonal workroom and connecting neck are photo-informed subdivisions
 // INSIDE that envelope; they are not a newly surveyed building outline.
 const dx=p[0][0]-p[1][0],dz=p[0][1]-p[1][1],length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,vx=-uz,vz=ux;
 const us=p.map(q=>q[0]*ux+q[1]*uz),vs=p.map(q=>q[0]*vx+q[1]*vz),u0=Math.min(...us),u1=Math.max(...us),v0=Math.min(...vs),v1=Math.max(...vs),width=v1-v0;
 const xy=(u,v)=>[u*ux+v*vx,u*uz+v*vz];
 const octagon=(a,b,c,d)=>{const cut=Math.min(b-a,d-c)*.24;return [[a+cut,c],[b-cut,c],[b,c+cut],[b,d-cut],[b-cut,d],[a+cut,d],[a,d-cut],[a,c+cut]].map(q=>xy(...q));};
 const tower=octagon(u1-width+.08,u1-.06,v0+.06,v1-.06),rear=octagon(u0+.08,u0+width*.92,v0+.16,v1-.16),vm=(v0+v1)/2;
 const neck=[[u0+width*.88,vm-1.02],[u1-width+.2,vm-1.02],[u1-width+.2,vm+1.02],[u0+width*.88,vm+1.02]].map(q=>xy(...q));
 const volumes=[{name:'octagonal-tower',points:tower,height:8.35},{name:'rear-workroom',points:rear,height:4.7},{name:'connecting-neck',points:neck,height:2.9}];
 const roofFacets=volumes.flatMap(v=>{const center=v.points.reduce((s,q)=>[s[0]+q[0]/v.points.length,s[1]+q[1]/v.points.length],[0,0]),peak=[center[0],v.height+.26,center[1]];return v.points.map((q,i)=>[[q[0],v.height+.04,q[1]],[v.points[(i+1)%v.points.length][0],v.height+.04,v.points[(i+1)%v.points.length][1]],peak]);});
 return {kind,sourceOutline:p,volumes,roofFacets,frontIndex:2};
}

export function createQueensContext(api){
 return {build(b){const plan=planQueensContext(b);if(!plan)return false;
  if(plan.kind==='geology')buildGeology(b,plan,api);
  else if(plan.kind==='vanNest')buildVanNest(b,plan,api);
  else buildSchanck(b,plan,api);
  return true;
 }};
}
