import * as THREE from 'three';
import {inside,segmentDistance} from './physics.js';
import {streetWidth} from './city-streets.js';

// Original forecourt interpretation of the documented Student Center plaza.
// The front frame comes from the corrected architectural model, never its old
// atrium edge. Exact paving limits, joints and movable furniture are estimates.
const segments=ways=>ways.flatMap(w=>w.points.slice(1).map((b,i)=>({a:w.points[i],b,way:w})));
const polygonDistance=(x,z,p)=>Math.min(...p.map((a,i)=>segmentDistance(x,z,a,p[(i+1)%p.length])));
export function planStudentCenterForecourt({ways=[],buildings=[],roads=[],paths=[],front,obstacles=[]}={}){
 front=front||buildings.find(b=>b.id===251382259)?.studentCenterFront;
 const empty={paving:[],tables:[],front:null,exclude:()=>false,source:'No corrected Student Center frontage supplied; forecourt omitted.'};
 if(!front)return empty;
 const {origin,tangent,normal,length,entryU=7.9,passageU=21.1}=front;
 const at=(u,d)=>[origin[0]+tangent[0]*u+normal[0]*d,origin[1]+tangent[1]*u+normal[1]*d];
 const local=(x,z)=>[(x-origin[0])*tangent[0]+(z-origin[1])*tangent[1],(x-origin[0])*normal[0]+(z-origin[1])*normal[1]];
 const near=w=>w.points?.some(p=>Math.hypot(p[0]-origin[0],p[1]-origin[1])<length+45);
 const walls=buildings.filter(near).flatMap(b=>b.groundFootprints||[b.points]);
 const restricted=ways.filter(w=>near(w)&&(w.tags.amenity==='parking'||w.tags.parking||w.tags.natural==='water'||w.tags.leisure==='pitch')).map(w=>w.points);
 const streets=segments(roads.filter(near)),drives=segments(ways.filter(w=>near(w)&&w.tags.highway==='service'));
 const walks=segments(paths.filter(w=>near(w)&&w.tags.area!=='yes'));
 const groundClear=(x,z,r=.12)=>!walls.some(p=>inside(x,z,p)||polygonDistance(x,z,p)<r)&&
  !restricted.some(p=>inside(x,z,p)||polygonDistance(x,z,p)<r+.25)&&
  !streets.some(s=>segmentDistance(x,z,s.a,s.b)<streetWidth(s.way)/2+1.25+r)&&
  !drives.some(s=>segmentDistance(x,z,s.a,s.b)<2.4+r);
 // Adjacent narrow strips follow the same source front, with each outer edge
 // bounded by the actual road/drive/building clearances. No lawn-sized rectangle
 // is painted through an obstacle merely because its corners happen to fit.
 const paving=[],step=1.5;
 for(let u=.6;u<length-.6;u+=step){
  const end=Math.min(length-.6,u+step);let start=null,depth=0;
  const finish=()=>{if(start!==null&&depth-start>.4)paving.push({points:[at(u,start),at(end,start),at(end,depth),at(u,depth)],u0:u,u1:end,start,depth});start=null;};
  // Continue under the now-open overhang to the recessed doors. Distinct clear
  // runs leave the source piers unpaved rather than stretching through them.
  for(let d=-5.7;d<=14.4+.01;d+=.3){
   const clear=[u,(u+end)/2,end].every(v=>groundClear(...at(v,d)));
   if(!clear){finish();continue;}if(start===null)start=d;depth=d;
  }
  finish();
 }
 const inPaving=(x,z)=>paving.some(p=>inside(x,z,p.points));
 const tables=[];
 const tableClear=(x,z)=>groundClear(x,z,1.5)&&inPaving(x,z)&&
  !walks.some(s=>segmentDistance(x,z,s.a,s.b)<(s.way.tags.highway==='pedestrian'?2:1.2)+1.6)&&
  !obstacles.some(c=>Math.hypot(c.x-x,c.z-z)<(c.r??.3)+1.7)&&
  !tables.some(t=>Math.hypot(t.x-x,t.z-z)<3.7);
 const candidates=[[12,5.0],[26,5.4],[3.1,7.8],[27.5,8.6],[12.5,8.7],[3.4,4.5]];
 for(const [u,d]of candidates){
  if(tables.length>=3)break;
  // Preserve a broad direct line to the corrected main entry and mapped passage.
  if(Math.abs(u-entryU)<2.8||Math.abs(u-passageU)<3.2)continue;
  const [x,z]=at(u,d);
  if(!tableClear(x,z)||![0,1,2,3,4,5,6,7].every(i=>inPaving(x+Math.cos(i*Math.PI/4)*1.45,z+Math.sin(i*Math.PI/4)*1.45)))continue;
  tables.push({x,z,rotation:Math.atan2(normal[0],normal[1])+.14*tables.length,chairs:tables.length===1?2:3});
 }
 const exclude=(x,z,r=0)=>paving.some(p=>inside(x,z,p.points)||(r>0&&polygonDistance(x,z,p.points)<r));
 return {paving,tables,front,exclude,source:'Original Student Center forecourt from wider Rutgers and NJ film-location photographs. Front anchored to OSM building 251382259; paving dimensions and movable tables/chairs interpreted. Road, parking, source walk and building clearances retained.'};
}

export function addStudentCenterForecourt(plan,{add,box,polygon,circles}){
 const stone='#bbb9aa',metal='#35433f';
 for(const p of plan.paving)polygon(p.points,.078,0,stone);
 const f=plan.front;
 if(f){
  const at=(u,d)=>[f.origin[0]+f.tangent[0]*u+f.normal[0]*d,f.origin[1]+f.tangent[1]*u+f.normal[1]*d],yaw=Math.atan2(f.normal[0],f.normal[1]);
  // Fine red-brown inlaid bands recall the photographed plaza, without copying
  // a brand seal or suggesting these joint positions are a measured paving plan.
  for(const p of plan.paving){
   if(p.u0<.7||Math.abs((p.u0-.6)%6)<.05){const q=at(p.u0,(p.start+p.depth)/2);box(q[0],.087,q[1],.11,.012,p.depth-p.start,'#9d7968',yaw);}
   for(let d=3;d<p.depth-.3;d+=3){if(d<p.start)continue;const q=at((p.u0+p.u1)/2,d);box(q[0],.087,q[1],p.u1-p.u0,.012,.026,'#939b91',yaw);}
  }
 }
 const cylinder=(x,y,z,rt,rb,h,c,n=20)=>{const g=new THREE.CylinderGeometry(rt,rb,h,n);g.translate(x,y,z);add(g,c);};
 const tube=(points,r=.018,c=metal)=>{const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));add(new THREE.TubeGeometry(curve,12,r,5,false),c);};
 for(const t of plan.tables){
  cylinder(t.x,.773,t.z,.57,.57,.038,metal,28);
  cylinder(t.x,.43,t.z,.035,.045,.65,metal,10);
  for(let j=0;j<3;j++){const a=t.rotation+j*Math.PI*2/3; tube([[t.x,.57,t.z],[t.x+Math.sin(a)*.20,.25,t.z+Math.cos(a)*.20],[t.x+Math.sin(a)*.36,.105,t.z+Math.cos(a)*.36]],.021);}
  for(const r of [.18,.36,.52]){const ring=new THREE.TorusGeometry(r,.007,4,24);ring.rotateX(Math.PI/2);ring.translate(t.x,.795,t.z);add(ring,'#5a655d');}
  circles.push({x:t.x,z:t.z,r:.62,kind:'student-center-cafe-table'});
  for(let j=0;j<t.chairs;j++){
   const a=t.rotation+j*Math.PI*2/t.chairs+.16*(j%2),cx=t.x+Math.sin(a)*1.05,cz=t.z+Math.cos(a)*1.05;
   const at=(u,y,v)=>[cx+Math.cos(a)*u+Math.sin(a)*v,y,cz-Math.sin(a)*u+Math.cos(a)*v];
   cylinder(cx,.49,cz,.255,.255,.035,metal,20);
   for(const side of [-1,1]){
    tube([at(side*.22,.09,-.27),at(side*.19,.49,-.20),at(side*.22,.95,.16),at(side*.17,1.02,.26)],.018);
    tube([at(side*.25,.09,.31),at(side*.19,.49,.16),at(side*.22,.71,-.16),at(side*.22,.72,.13)],.017);
   }
   tube([at(-.17,1.02,.26),at(0,1.055,.30),at(.17,1.02,.26)],.020);
   for(const u of [-.12,0,.12])tube([at(u,.58,.22),at(u,.86,.28),at(u,1.02,.27)],.011);
   circles.push({x:cx,z:cz,r:.35,kind:'student-center-cafe-chair'});
  }
 }
 return {pavingStrips:plan.paving.length,cafeTables:plan.tables.length,cafeChairs:plan.tables.reduce((n,t)=>n+t.chairs,0),source:plan.source};
}
