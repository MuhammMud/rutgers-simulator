// Source footprints with photo-informed exterior relief. Ford: Rutgers FCA,
// 2014-07-23; GSE: official exterior and courtyard photos (capture dates unknown).
// Heights, setbacks and small entrance thresholds remain authored estimates.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';

export const FORD_EDUCATION_IDS={ford:251381699,education:251381846};
export const FORD_EDUCATION_HEIGHTS={251381699:15.05,251381846:13.06};
const clean=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
const {edge:edgePlan}=createLandmarks({});

// Parallel inset keeps the eight mapped GSE corners and courtyard recesses;
// scaling about the centroid would distort the sheltered circulation width.
export function insetEducationFootprint(points,distance){
 const p=clean(points),lines=p.map((_,i)=>{
  const e=edgePlan(p,i),a=e.point(0,-distance),b=e.point(e.length,-distance);
  return {a,v:[b[0]-a[0],b[1]-a[1]]};
 });
 return lines.map((b,i)=>{
  const a=lines[(i+lines.length-1)%lines.length],cross=a.v[0]*b.v[1]-a.v[1]*b.v[0];
  if(Math.abs(cross)<1e-6)return b.a;
  const delta=[b.a[0]-a.a[0],b.a[1]-a.a[1]],t=(delta[0]*b.v[1]-delta[1]*b.v[0])/cross;
  return [a.a[0]+a.v[0]*t,a.a[1]+a.v[1]*t];
 });
}

export function planFordEducation(b){
 const p=clean(b.points);
 if(b.id===FORD_EDUCATION_IDS.ford){
  const entries=[6,22].map(index=>{const e=edgePlan(p,index);return {edge:index,u:e.length/2,point:e.point(e.length/2,.24),threshold:.16};});
  return {points:p,height:15.05,base:-2,entries};
 }
 if(b.id===FORD_EDUCATION_IDS.education){
  const core=insetEducationFootprint(p,2.4),top=insetEducationFootprint(p,1.35),columns=[];
  const front=edgePlan(core,3),doorPoint=front.point(front.length*.5,.18),outer=edgePlan(p,3);
  const a=outer.point(0),unit=outer.point(1),doorU=(doorPoint[0]-a[0])*(unit[0]-a[0])+(doorPoint[1]-a[1])*(unit[1]-a[1]);
  const column=(i,u)=>{
   const e=edgePlan(p,i),q=e.point(u,-.44),half=.24;
   const corners=[e.point(u-half,-.44-half),e.point(u+half,-.44-half),e.point(u+half,-.44+half),e.point(u-half,-.44+half)];
   columns.push({edge:i,u,point:q,points:corners});
  };
  for(let i=0;i<p.length;i++){
   const e=edgePlan(p,i),count=Math.max(1,Math.round(e.length/6.5));
   for(let k=0;k<count;k++){
    const u=(k+.12)*e.length/count;
    // Bracket the entire 3.2m canopy approach, not only the inset doorway.
    // Equal bay spacing had put one column directly across its centreline.
    if(i===3&&Math.abs(u-doorU)<2.8)continue;
    column(i,u);
   }
  }
  for(const side of [-1,1])column(3,doorU+side*2.45);
  return {points:p,core,top,columns,height:13.06,base:-3.2,
   entries:[{edge:3,u:front.length*.5,point:front.point(front.length*.5,.18),threshold:.08}],
   groundFootprints:[core,...columns.map(c=>c.points)]};
 }
 return null;
}

export function createFordEducationLandmarks(api){
 const {polygon,add,sign}=api,{edge}=createLandmarks(api);
 const brick='@campusBrick',stone='@campusLimestone',glass='@campusGlass';
 const pale='#d6d2bf',shadow='#354641',concrete='#bcb7a2';
 function sash(e,u,y,w,h,{offset=.17,mullions=true,lintel=true}={}){
  e.block(u,y,w+.16,h+.17,.09,shadow,offset);
  e.block(u,y,w,h,.06,glass,offset+.065);
  for(const s of [-1,1]){
   e.block(u+s*w/2,y,.065,h+.14,.16,pale,offset+.13);
   e.block(u,y+s*h/2,w+.13,.065,.17,pale,offset+.13);
  }
  e.block(u,y-.08,w,.055,.17,pale,offset+.14);
  if(mullions)for(const f of [-1/6,1/6])e.block(u+w*f,y,.022,h,.12,pale,offset+.15);
  e.block(u,y-h/2-.08,w+.24,.13,.29,stone,offset+.11);
  if(lintel)e.block(u,y+h/2+.1,w+.21,.16,.17,stone,offset+.07);
 }
 function fanPanel(e,u,y,w){
  const r=w/2,s=new THREE.Shape();s.moveTo(-r,0);s.lineTo(r,0);s.absarc(0,0,r,0,Math.PI,false);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:.09,bevelEnabled:false,curveSegments:18}),q=e.point(u,.18);
  g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,stone);
  e.block(u,y,w+.13,.11,.23,stone,.23);
 }
 function door(e,u,threshold,{wide=1.45,glassDoor=false,offset=.22}={}){
  e.block(u,threshold+1.28,wide+.22,2.6,.12,shadow,offset);
  e.block(u,threshold+1.25,wide,2.5,.08,glassDoor?glass:'#4d5149',offset+.09);
  for(const s of [-1,1])e.block(u+s*(wide/2+.12),threshold+1.33,.18,2.72,.29,stone,offset+.15);
  e.block(u,threshold+2.72,wide+.56,.21,.36,stone,offset+.17);
  if(!glassDoor)e.block(u-wide*.18,threshold+1.65,.25,.96,.04,glass,offset+.15);
  else {
   e.block(u,threshold+1.25,.055,2.5,.09,pale,offset+.15);
   for(const side of [-1,1])e.block(u+side*wide*.24,threshold+1.08,wide*.4,.045,.11,pale,offset+.19);
  }
  e.block(u+wide*.3,threshold+1.14,.035,.28,.07,'#bdb89c',offset+.2);
  // A shallow local threshold only; terrain owns the approach and rise/fall.
  e.block(u,threshold/2,wide+.7,threshold,.64,stone,offset+.23);
 }
 function ford(b){
  const plan=planFordEducation(b),p=plan.points,mainTop=14.72;
  polygon(p,plan.base,mainTop-plan.base,brick);polygon(p,mainTop,.02,'#7d8173');
  const doors=new Map(plan.entries.map(d=>[d.edge,d]));
  for(let i=0;i<p.length;i++){
   const e=edge(p,i);if(e.length<.25)continue;
   // Low parapet and substantial cornice below the fourth floor are the
   // characteristic silhouette in the FCA roof and elevation photographs.
   e.block(e.length/2,14.87,e.length,.32,.25,brick,-.02);
   e.block(e.length/2,15.03,e.length+.1,.13,.38,stone,.04);
   for(const [y,h,d] of [[3.68,.22,.3],[11.35,.26,.32],[11.62,.25,.59],[11.83,.13,.7]])e.block(e.length/2,y,e.length+.12,h,d,stone,.17);
   for(let y=.42;y<3.55;y+=.43)e.block(e.length/2,y,e.length,.055,.14,'#765442',.07);
   if(e.length<3.5)continue;
   const end=i===6||i===22,count=end?3:Math.max(1,Math.round(e.length/3.35)),bay=e.length/count;
   for(let k=0;k<count;k++){
    const u=(k+.5)*bay,w=Math.min(1.34,bay-.8);
    if(w<.6)continue;
    if(!(doors.has(i)&&k===1))sash(e,u,1.97,w,2.1);
    sash(e,u,5.78,w,2.84,{lintel:false});fanPanel(e,u,7.27,w+.23);
    sash(e,u,9.58,w,1.83);
    sash(e,u,13.15,w,1.77);
    // Basement openings are partly buried where the natural ground rises.
    sash(e,u,-.83,w*.82,.85,{mullions:false});
   }
   if(doors.has(i)){const d=doors.get(i);door(e,d.u,d.threshold);}
  }
  b.fordEducationStudy={kind:'ford',height:plan.height,entries:plan.entries,accuracy:'Source footprint; photo-informed 2014 exterior; present demolition status unverified; facade and heights estimated.'};
 }
 function education(b){
  const plan=planFordEducation(b),p=plan.points,core=plan.core,top=plan.top;
  // Ground-level enclosure and collision both retreat beneath the upper
  // volume. No full-outline base slab closes the sheltered walkway.
  polygon(core,plan.base,3.24-plan.base,'#b5b5a4');
  polygon(p,3.18,.06,concrete);
  polygon(p,3.24,6.37,brick);
  polygon(top,9.61,3.12,brick);
  polygon(p,12.79,.19,concrete);polygon(p,13,.025,'#737c71');
  b.groundFootprints=plan.groundFootprints;
  for(const c of plan.columns){
   const e=edge(p,c.edge);e.block(c.u,.04,.48,6.48,.48,pale,-.44);
   e.block(c.u,11.19,.28,3.14,.28,pale,-.44);
  }
  for(let i=0;i<p.length;i++){
   const e=edge(p,i);if(e.length<.2)continue;
   for(const y of [3.25,6.4,9.58])e.block(e.length/2,y,e.length+.14,.24,.68,concrete,.18);
   e.block(e.length/2,12.96,e.length+.12,.18,.47,concrete,.08);
   const count=Math.max(1,Math.round(e.length/4.5)),bay=e.length/count;
   for(let k=0;k<count;k++){
    const u=(k+.5)*bay,w=Math.min(1.2,bay*.28);
    for(const y of [4.86,8.02]){
     sash(e,u,y,w,2.43,{mullions:false,lintel:false,offset:.07});
     // Repeated brick fins, not applied stone pilasters, give the broad
     // brick panels their substantial reveal and shadow in the photos.
     e.block(u-w/2-.15,y,.17,2.94,.34,brick,.18);
     e.block(u+w/2+.15,y,.17,2.94,.34,brick,.18);
     e.block(u,y+.91,w,.62,.07,'#9c9d86',.18);
    }
   }
   const upper=edge(top,i),n=Math.max(1,Math.round(upper.length/4.5));
   for(let k=0;k<n;k++)sash(upper,(k+.5)*upper.length/n,11.18,Math.min(1.45,upper.length/n-.7),2.19,{mullions:false,offset:.09,lintel:false});
   const ground=edge(core,i),gn=Math.max(1,Math.round(ground.length/3.4)),gw=ground.length/gn;
   for(let k=0;k<gn;k++){
    const u=(k+.5)*gw;if(i===3&&Math.abs(u-ground.length*.5)<2)continue;
    sash(ground,u,2.3,Math.max(.5,gw-.19),1.03,{mullions:false,lintel:false,offset:.08});
    ground.block(u,.87,.022,1.66,.02,'#939b8d',.045);
   }
   for(const y of [.35,.85,1.35])ground.block(ground.length/2,y,ground.length,.018,.022,'#959b8e',.055);
  }
  const e=edge(core,3),entry=plan.entries[0];door(e,entry.u,entry.threshold,{wide:2.5,glassDoor:true,offset:.13});
  const front=edge(p,3),q=front.point(front.length*.5,.57);
  sign('GRADUATE SCHOOL OF EDUCATION',q[0],3.67,q[1],Math.min(front.length-2,16),front.normal,null);
  b.fordEducationStudy={kind:'education',height:plan.height,entries:plan.entries,accuracy:'Source upper footprint; photo-informed recessed ground level and roof canopy; heights/setbacks estimated; rear detail coverage limited.'};
 }
 return {build(b){if(b.id===FORD_EDUCATION_IDS.ford){ford(b);return true;}if(b.id===FORD_EDUCATION_IDS.education){education(b);return true;}return false;}};
}
