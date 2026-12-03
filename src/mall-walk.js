import * as THREE from 'three';
import {inside,segmentDistance} from './physics.js';

// A local art study, not a new surveyed hardscape plan. Mapped centrelines,
// existing interpreted path widths and landmark spacing remain unchanged;
// detail stays in this stretch. The 4m/2.4m widths are not surveyed dimensions.
export const inMallPilot=(x,z)=>x>=-48&&x<=90&&z>=-175&&z<=30;
const point=(x,z,u,v,angle)=>[x+u*Math.cos(angle)+v*Math.sin(angle),z-u*Math.sin(angle)+v*Math.cos(angle)];
const boundsOf=points=>{
 const b={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity};
 for(const [x,z]of points){b.minX=Math.min(b.minX,x);b.maxX=Math.max(b.maxX,x);b.minZ=Math.min(b.minZ,z);b.maxZ=Math.max(b.maxZ,z);}
 return b;
};
const nearBounds=(x,z,b,pad=0)=>x>=b.minX-pad&&x<=b.maxX+pad&&z>=b.minZ-pad&&z<=b.maxZ+pad;
// Candidate filtering only: every accepted/rejected point still uses the same
// exact polygon and segment tests below. Keep path identity and duplicate
// segments, because coincident ways still count as different intersections.
function spatialCandidates(items,padding){
 const cells=new Map(),size=32,key=(x,z)=>`${x},${z}`;
 for(const item of items){const b=item.bounds;
  for(let x=Math.floor((b.minX-padding)/size);x<=Math.floor((b.maxX+padding)/size);x++)for(let z=Math.floor((b.minZ-padding)/size);z<=Math.floor((b.maxZ+padding)/size);z++){
   const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(item);
  }
 }
 return (x,z)=>cells.get(key(Math.floor(x/size),Math.floor(z/size)))||[];
}
export function planMallWalk({landscape,paths,buildings,exclude=()=>false,include=inMallPilot}){
 const nearbyBuildings=spatialCandidates(buildings.map(b=>({points:b.points,bounds:boundsOf(b.points)})),.2);
 const segments=[];
 for(const path of paths)for(let i=1;i<path.points.length;i++){
  const a=path.points[i-1],b=path.points[i],width=path.tags.highway==='pedestrian'?4:2.4;
  segments.push({path,a,b,width,benchClearance:width/2+1.15+.38,bounds:boundsOf([a,b])});
 }
 const nearbySegments=spatialCandidates(segments,4);
 const greens=landscape.greens.map(g=>({points:g.points,bounds:boundsOf(g.points)}));
 const panels=[],edges=[],pads=[],benches=landscape.benches.filter(b=>include(b.x,b.z)&&!exclude(b.x,b.z)&&!nearbySegments(b.x,b.z).some(s=>nearBounds(b.x,b.z,s.bounds,s.benchClearance)&&segmentDistance(b.x,b.z,s.a,s.b)<s.benchClearance));
 const clear=(x,z)=>include(x,z)&&!exclude(x,z)&&!nearbyBuildings(x,z).some(b=>nearBounds(x,z,b.bounds,.2)&&(inside(x,z,b.points)||b.points.some((a,i)=>segmentDistance(x,z,a,b.points[(i+1)%b.points.length])<.2)));
 const rectangle=(x,z,w,d,angle)=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>point(x,z,u,v,angle));
 const seen=new Set();
 for(const path of paths){
  if(path.tags.area==='yes'||path.tags.highway==='steps'||path.tags.surface==='asphalt')continue;
  const width=path.tags.highway==='pedestrian'?4:2.4;
  for(let i=1;i<path.points.length;i++){
   const a=path.points[i-1],b=path.points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<2)continue;
   const id=[a,b].map(p=>p.map(n=>n.toFixed(2)).join(',')).sort().join('|');if(seen.has(id))continue;seen.add(id);
   const angle=Math.atan2(dx,dz),count=Math.ceil(length/1.45),step=length/count;
   for(let j=0;j<count;j++){
    const t=(j+.5)/count,x=a[0]+dx*t,z=a[1]+dz*t;
    const corners=rectangle(x,z,width,step,angle);if(!corners.every(p=>clear(...p)))continue;
    // Leave intersections continuous rather than piling differently aligned
    // slab courses over each other. The original mapped paving remains below.
    if(nearbySegments(x,z).some(s=>s.path!==path&&nearBounds(x,z,s.bounds,Math.max(width,s.width)*.65)&&segmentDistance(x,z,s.a,s.b)<Math.max(width,s.width)*.65))continue;
    for(const side of [-1,1]){
     const p=point(x,z,side*width/4,0,angle);
     panels.push({x:p[0],z:p[1],w:width/2-.035,d:step-.035,angle,palette:(j+(side===1?1:0))%4});
     const e=point(x,z,side*(width/2-.045),0,angle);edges.push({x:e[0],z:e[1],w:.065,d:step,angle});
    }
   }
  }
 }
 for(const b of benches){
  const corners=rectangle(b.x,b.z,2.8,1.8,b.rotation);
  if(!corners.every(p=>clear(...p)&&greens.some(g=>nearBounds(...p,g.bounds)&&inside(...p,g.points))))continue;
  if(landscape.trees.some(t=>Math.hypot(t.x-b.x,t.z-b.z)<1.9))continue;
  pads.push({x:b.x,z:b.z,w:2.8,d:1.8,angle:b.rotation,source:'Authored seating apron; not surveyed'});
 }
 return {panels,edges,pads,benches,source:'Original slab detailing along mapped paths and interpreted seating at existing rest points. No geographic compression.'};
}

export function addMallWalk(plan,{box,add,circles}){
 const shades=['@mallWalk0','@mallWalk1','@mallWalk2','@mallWalk3'];
 for(const p of plan.panels)box(p.x,.125,p.z,p.w,.009,p.d,shades[p.palette],p.angle);
 for(const p of plan.edges)box(p.x,.132,p.z,p.w,.008,p.d,'@mallWalkEdge',p.angle);
 for(const p of plan.pads){
  box(p.x,.045,p.z,p.w,.05,p.d,'@mallWalkPad',p.angle);
  for(let u=0;u<4;u++)for(let v=0;v<3;v++){
   const [x,z]=point(p.x,p.z,(u-1.5)*.7,(v-1)*.6,p.angle);
   box(x,.074,z,.68,.012,.58,(u+v)%3?'@mallWalkBlue0':'@mallWalkBlue1',p.angle);
  }
 }
 for(const [index,b] of plan.benches.entries()){
  const local=(u,y,v,w,h,d,m)=>{const [x,z]=point(b.x,b.z,u,v,b.rotation);box(x,y,z,w,h,d,m,b.rotation);};
  const tube=(points,r,material='@campusIron')=>{
   const curve=new THREE.CatmullRomCurve3(points.map(([u,y,v])=>{const [x,z]=point(b.x,b.z,u,v,b.rotation);return new THREE.Vector3(x,y,z);}));
   add(new THREE.TubeGeometry(curve,12,r,6,false),material);
  };
  // Closely spaced narrow slats form a gently curved metal seat/back. Small
  // rounded arms and cast feet read at eye height without noisy ornament.
  for(let j=0;j<25;j++){
   const u=(j-12)*.075;
   tube([[u,.52,-.28],[u,.5,0],[u,.56,.27],[u,.8,.35],[u,1.08,.43]],.024);
  }
  for(const side of [-1,1]){
   local(side*.74,.27,0,.09,.47,.49,'@campusIron');
   local(side*.74,.045,0,.28,.055,.58,'@campusIron');
   tube([[side*.94,.5,-.23],[side*.94,.76,-.28],[side*.94,.79,.17],[side*.94,.7,.34]],.035);
  }
  local(0,.44,0,1.8,.07,.065,'@campusIron');
  // A few modest original study props imply a used resting place. These are
  // illustrative scenery, not reported belongings or real university signs.
  if(index%2===0){
   local(.57,.55,-.025,.28,.035,.2,'#a75c44');local(.54,.58,-.025,.24,.022,.18,'#e0d6b6');local(.55,.596,-.025,.26,.012,.19,'#587c79');
   const [cx,cz]=point(b.x,b.z,.14,-.06,b.rotation),cup=new THREE.CylinderGeometry(.045,.033,.13,12);cup.translate(cx,.59,cz);add(cup,'#d8cbb0');
  }
  circles.push({x:b.x,z:b.z,r:1.15});
 }
 return {slabs:plan.panels.length,seatingAprons:plan.pads.length,benches:plan.benches.length,source:plan.source};
}
