import {inside,segmentDistance} from './physics.js';
import {streetWidth} from './city-streets.js';

export const COVERED_WALKWAY_IDS=[1390124098,1390124099];
export const COVERED_WALKWAY_HEIGHT=8.4;
const distance=(x,z,p)=>Math.min(...p.map((a,i)=>segmentDistance(x,z,a,p[(i+1)%p.length])));
const segments=ways=>ways.flatMap(w=>w.points.slice(1).map((b,i)=>({a:w.points[i],b,w})));
const SOURCE='OSM roof ways 1390124098/1390124099 and covered walks; Rutgers Stonier exterior, 2013 Brower FCA photographs and 2019 Brower–Stonier plaza photograph. Original estimated 8.4m tall pale coffered canopy reconstruction, not solar arrays; eastern detailing inferred from the shared architectural family.';

export function planCoveredWalkways({ways=[],buildings=[],roads=[],paths=[],places={},obstacles=[]}={}){
 const roofs=[],posts=[];
 const nearby=w=>w.points?.some(([x,z])=>x>-365&&x<-260&&z>-455&&z<-365);
 const walls=buildings.filter(b=>b.tags?.building!=='roof'&&nearby(b)).flatMap(b=>b.groundFootprints||[b.points]);
 const walks=segments(paths.filter(w=>nearby(w)&&w.tags.area!=='yes'));
 const streets=segments(roads.filter(nearby)),drives=segments(ways.filter(w=>nearby(w)&&w.tags.highway==='service'));
 // Physical paths and their doorway endpoints remain open beneath the roofs.
 const entries=paths.filter(nearby).flatMap(w=>[w.points[0],w.points.at(-1)]).filter(q=>walls.some(p=>distance(...q,p)<.65));
 function clearPost(x,z){
  return !walls.some(p=>inside(x,z,p)||distance(x,z,p)<.68)&&
   !walks.some(s=>segmentDistance(x,z,s.a,s.b)<(s.w.tags.highway==='pedestrian'?2:1.2)+.65)&&
   !streets.some(s=>segmentDistance(x,z,s.a,s.b)<streetWidth(s.w)/2+.8)&&
   !drives.some(s=>segmentDistance(x,z,s.a,s.b)<3)&&
   !entries.some(p=>Math.hypot(x-p[0],z-p[1])<2.5)&&
   !Object.values(places).some(p=>Math.hypot(x-p.x,z-p.z)<3.5)&&
   ![...obstacles,...posts].some(p=>Math.hypot(x-p.x,z-p.z)<(p.r??p.radius??.3)+.8);
 }
 for(const id of COVERED_WALKWAY_IDS){
  const way=ways.find(w=>Number(w.id)===id&&w.tags.building==='roof');if(!way)continue;
  const points=way.points.map(p=>[...p]);
  if(points.length>1&&Math.hypot(points[0][0]-points.at(-1)[0],points[0][1]-points.at(-1)[1])<.01)points.pop();
  // The outlines' mapped long edges establish the common building-grid axes.
  let longest=null;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!longest||length>longest.length)longest={a,b,length};}
  if(!longest||longest.length<3)continue;
  const tx=(longest.b[0]-longest.a[0])/longest.length,tz=(longest.b[1]-longest.a[1])/longest.length;
  const at=(u,v)=>[longest.a[0]+tx*u-tz*v,longest.a[1]+tz*u+tx*v];
  const local=points.map(p=>[(p[0]-longest.a[0])*tx+(p[1]-longest.a[1])*tz,-(p[0]-longest.a[0])*tz+(p[1]-longest.a[1])*tx]);
  const u0=Math.min(...local.map(p=>p[0])),u1=Math.max(...local.map(p=>p[0])),v0=Math.min(...local.map(p=>p[1])),v1=Math.max(...local.map(p=>p[1]));
  const roof={id,points,top:COVERED_WALKWAY_HEIGHT,soffit:7.73,yaw:Math.atan2(-tz,tx),at,u0,u1,v0,v1,posts:[],ribs:[],beams:[]};
  // Two sparse edge rows leave the full central covered route legible. The
  // exact post positions are authored and are shifted only to clear paths.
  const bays=Math.max(2,Math.round((u1-u0)/9.2));
  for(let k=1;k<bays;k++)for(const v of [v0+.65,v1-.65]){
   const preferred=u0+(u1-u0)*k/bays;
   for(const delta of [0,-.65,.65,-1.25,1.25]){
    const u=preferred+delta,[x,z]=at(u,v);
    if(!inside(x,z,points)||distance(x,z,points)<.35||!clearPost(x,z))continue;
    const post={x,z,r:.43,yaw:roof.yaw,roofId:id,u,v,height:roof.soffit,kind:'covered-walkway-column'};
    roof.posts.push(post);posts.push(post);break;
   }
  }
  // Clip every rib run to the actual concave source roof, including its entry
  // notch. No rectangular blanket slab is substituted for the mapped outline.
  const addRuns=(cross,fixed,start,end,target=roof.ribs)=>{
   let begin=null,last=null;
   const finish=()=>{if(begin!==null&&last-begin>.16){const mid=(begin+last)/2,q=cross?at(fixed,mid):at(mid,fixed);target.push({x:q[0],z:q[1],length:last-begin,cross});}begin=null;last=null;};
   for(let t=start;t<=end+.001;t+=.16){const q=cross?at(fixed,t):at(t,fixed);if(inside(...q,points)&&distance(...q,points)>.14){if(begin===null)begin=t;last=t;}else finish();}finish();
  };
  for(const v of [v0+.65,v1-.65])addRuns(false,v,u0,u1,roof.beams);
  for(let u=u0+.85;u<u1-.45;u+=1.55)addRuns(true,u,v0,v1);
  for(let v=v0+.75;v<v1-.4;v+=1.55)addRuns(false,v,u0,u1);
  roofs.push(roof);
 }
 const exclude=(x,z,r=0)=>roofs.some(p=>inside(x,z,p.points)||distance(x,z,p.points)<1.1+Math.max(0,r));
 return {roofs,posts,exclude,source:SOURCE};
}

export function addCoveredWalkways(plan,{box,polygon,circles,heightAt=()=>0,roofBaseHeight=null,pavingCutouts=[],withGroundFrame=(_,fn)=>fn()}){
 const pale='#c9c7b5',edge='#d8d3be',shadow='#a8ad9f';
 for(const roof of plan.roofs){
  // Roof projection is an interpreted paving limit, not a surveyed grade plan.
  // Keep the source footpath over it and preserve the open central courtyard.
  let floor=pavingCutouts.some(c=>c.roofId===roof.id&&c.skipFloor)?[]:roof.points;
  for(const cut of pavingCutouts.filter(c=>c.roofId===roof.id)){
   const next=[];
   for(let i=0;i<floor.length;i++){
    const a=floor[i],b=floor[(i+1)%floor.length],da=cut.d0-cut.local(...a)[1],db=cut.d0-cut.local(...b)[1];
    if(da>=0)next.push(a);
    if((da>=0)!==(db>=0)){const t=da/(da-db);next.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
   }
   floor=next;
  }
  if(floor.length>2)polygon(floor,.092,0,'@paving');
  // The two photographed canopy roofs meet Brower's fascia at one level.
  // Averaging each roof's sloping ground independently tilted their relationship
  // to the building and to each other. Posts still reach their own ground level.
  const base=Number.isFinite(roofBaseHeight)?roofBaseHeight:roof.points.reduce((sum,p)=>sum+heightAt(...p),0)/roof.points.length;
  withGroundFrame(base,()=>{
  // A thin upper deck plus lower beams leaves real recessed coffers, visible
  // from eye height. Neither slab nor fascia contributes ground collision.
  polygon(roof.points,roof.top-.19,.19,'#a6aca0');
  polygon(roof.points,roof.top-.225,.035,pale);
  for(let i=0;i<roof.points.length;i++){
   const a=roof.points[i],b=roof.points[(i+1)%roof.points.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<.08)continue;
   const yaw=Math.atan2(-dz,dx);
   box((a[0]+b[0])/2,roof.top-.34,(a[1]+b[1])/2,length,.66,.24,pale,yaw);
   box((a[0]+b[0])/2,roof.top-.025,(a[1]+b[1])/2,length+.02,.07,.29,edge,yaw);
   box((a[0]+b[0])/2,roof.top-.60,(a[1]+b[1])/2,length,.07,.255,shadow,yaw);
  }
  for(const beam of roof.beams)box(beam.x,(roof.soffit+roof.top-.225)/2,beam.z,beam.length,roof.top-.225-roof.soffit,.38,pale,roof.yaw);
  for(const rib of roof.ribs)box(rib.x,roof.top-.39,rib.z,rib.cross?.105:rib.length,.34,rib.cross?rib.length:.105,pale,roof.yaw);
  });
  for(const p of roof.posts){
   const ground=heightAt(p.x,p.z),top=base+p.height;
   withGroundFrame('absolute',()=>{
    box(p.x,(ground+top)/2,p.z,.40,Math.max(.1,top-ground-.10),.52,edge,p.yaw);
    box(p.x,ground+.15,p.z,.45,.20,.57,shadow,p.yaw);
    box(p.x,top-.09,p.z,.56,.18,.66,pale,p.yaw);
   });
   circles.push({x:p.x,z:p.z,r:p.r,kind:p.kind,sourceRoofId:roof.id});
  }
 }
 return {roofWays:plan.roofs.map(p=>p.id),canopies:plan.roofs.length,columns:plan.posts.length,cofferRibs:plan.roofs.reduce((s,p)=>s+p.ribs.length,0),estimatedRoofHeight:COVERED_WALKWAY_HEIGHT,source:plan.source};
}
