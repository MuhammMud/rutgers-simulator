// Original photo-informed exterior. OSM fixes the museum outline; heights and
// internal massing remain estimates. Historic Voorhees is a separate building.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
import {roofFacetGeometry} from './college-landmarks.js';
export const ZIMMERLI_ID=251382381;
const ring=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
function clip(p,value,keepPositive,local){
 const out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=local(a).v-value,db=local(b).v-value,ia=keepPositive?da>=0:da<=0,ib=keepPositive?db>=0:db<=0;if(ia)out.push(a);if(ia!==ib){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}return out;
}
export function planZimmerli(b){
 if(!b||b.id!==ZIMMERLI_ID)return null;
 const points=ring(b.points),{edge}=createLandmarks({}),e=edge(points,22),origin=points[23],a=e.point(0),unit=e.point(1),n=e.point(0,1),t=[unit[0]-a[0],unit[1]-a[1]],normal=[n[0]-a[0],n[1]-a[1]];
 const at=(u,out=0)=>[origin[0]+t[0]*u+normal[0]*out,origin[1]+t[1]*u+normal[1]*out];
 const local=q=>({u:(q[0]-origin[0])*t[0]+(q[1]-origin[1])*t[1],v:-((q[0]-origin[0])*normal[0]+(q[1]-origin[1])*normal[1])});
 const threshold=1.35,recess=3.6,aa=local(points[24]),bb=local(points[25]),ratio=(recess-aa.v)/(bb.v-aa.v),left=aa.u+(bb.u-aa.u)*ratio;
 // Remove the actual front pocket from ground collision. The canopy still
 // follows the mapped upper outline, including its tapered western corner.
 const ground=[...points.slice(0,23),at(local(points[22]).u,-recess),at(left,-recess),...points.slice(25)];
 const strips=[{name:'front',points:clip(points,29,false,local),height:8.6,material:'@campusRedstone'},
 {name:'middle',points:clip(clip(points,29,true,local),58,false,local),height:10.2,material:'@campusBrick'},
 {name:'north',points:clip(points,58,true,local),height:11.35,material:'@campusBrick'}];
 return {points,ground,origin,normal,tangent:t,at,local,strips,threshold,recess,doorPoint:at(0,-3.4),entranceAnchorPoint:at(0,8.25),
  entrance:{nodeIndex:23,point:origin,doorPoint:at(0,-3.4),threshold},frontNormal:e.normal,
  height:14.3,accuracy:'Source outline and entrance node; photo-informed estimated masses, roof partition, dimensions and threshold. Rear references dated 2013; terrace reference dated 2024.'};
}
export function buildZimmerli(b,api){
 const plan=planZimmerli(b);if(!plan)return false;
 const {polygon,box,add,sign}=api,{edge}=createLandmarks(api),p=plan.points,stone='@campusRedstone',metal='@campusMetal';
 polygon(plan.ground,-4.2,10.05,stone);polygon(p,5.85,2.75,stone);
 // Middle and north volumes rise out of the front block; their complete
 // external footprint is retained without swallowing adjacent Voorhees.
 for(const s of plan.strips.slice(1))polygon(s.points,8.6,s.height-8.6,s.material);
 for(const s of plan.strips)polygon(s.points,s.height,.035,'#7d8275');
 b.groundFootprints=[plan.ground];
 const pane=(e,u,y,w,h,offset=.15)=>{
  e.block(u,y,w+.13,h+.13,.09,'#34433f',offset);e.block(u,y,w,h,.055,'@campusGlass',offset+.06);
  for(const side of[-1,1]){e.block(u+side*w/2,y,.065,h+.1,.13,metal,offset+.13);e.block(u,y+side*h/2,w+.12,.065,.14,metal,offset+.13);}
 };
 for(let i=0;i<p.length;i++){
  const e=edge(p,i);if(e.length<.3)continue;const v=plan.local(e.point(e.length/2)).v,h=v>58?11.35:v>29?10.2:8.6;
  if(i>=22&&i<=24)continue;
  // Photograph-specific material families replace a uniform redstone block.
  if(v>29)e.block(e.length/2,(h-4.2)/2,e.length,h+4.2,.08,[28,29,30].includes(i)?'#b7b4a1':'@campusBrick',.035);
  e.block(e.length/2,h-.13,e.length,.26,.24,'#b6ae98',.07);
  e.block(e.length/2,h+.07,e.length+.05,.12,.32,'#8f9180',.09);
  if(i>=13&&i<=17){
   // George Street: low horizontal glazing and a higher square-window band.
   const count=Math.max(1,Math.floor(e.length/3.7));
   for(let k=0;k<count;k++)pane(e,(k+.5)*e.length/count,h-1.28,1.25,1.14);
   if(e.length>12){const n=Math.floor(e.length/2.2);for(let k=0;k<n;k++)pane(e,(k+.5)*e.length/n,2.22,Math.min(1.95,e.length/n-.1),.8);}
  }
  if(i===8||i===10){
   // The lot-level access door is separate from the elevated Hamilton entry.
   pane(e,e.length*.43,-.75,1.55,2.5);e.block(e.length*.43,.62,2.1,.16,.62,metal,.3);
  }
 }
 // Complete the deep portal as a framed opening, with pale soffit and doors
 // set behind it; no decorative door pasted on a solid collision wall.
 const front=edge(p,22),uEnd=front.length,at=plan.at,door=plan.doorPoint;
 const localBlock=(u,out,y,w,h,d,mat)=>{const q=at(u,out);box(q[0],y,q[1],w,h,d,mat,plan.frontNormal);};
 localBlock(1.4,-1.65,5.86,8.7,.15,3.55,'#d6d0b9');
 localBlock(0,-3.46,plan.threshold+1.55,3.15,3.1,.09,'#34443f');
 for(const u of[-.8,.8]){
  localBlock(u,-3.38,plan.threshold+1.5,1.46,2.92,.07,'@campusGlass');
  for(const side of[-1,1])localBlock(u+side*.73,-3.29,plan.threshold+1.5,.065,3.02,.15,metal);
  localBlock(u+(u<0?.52:-.52),-3.23,plan.threshold+1.45,.035,.55,.06,'#c7c6af');
 }
 localBlock(0,-3.31,plan.threshold+3.03,3.25,.09,.18,metal);
 localBlock(0,-3.2,4.85,4.15,.75,.35,metal);
 localBlock(0,-2.99,4.85,3.93,.52,.05,'@campusGlass');
 const header=at(1.65,.18);sign('JANE VOORHEES ZIMMERLI ART MUSEUM',header[0],7.36,header[1],9.4,plan.frontNormal,null);
 // Narrow sloping glazed strip behind the Hamilton parapet, seen in both
 // 2013 roof photographs and the independently dated 2019 entrance photo.
 const hamilton=edge(p,20),length=hamilton.length;
 for(let u=.7;u<length-.5;u+=2.6){const w=Math.min(2.45,length-u-.3),a=hamilton.point(u,-.22),c=hamilton.point(u+w,-.22),d=hamilton.point(u+w,-1.12),f=hamilton.point(u,-1.12);add(roofFacetGeometry({points:[[a[0],8.65,a[1]],[c[0],8.65,c[1]],[d[0],9.22,d[1]],[f[0],9.22,f[1]]]}),'@campusGlass');hamilton.block(u,8.92,.055,.1,1.12,metal,-.65);}
 // A restrained north roof uses only the northern source strip. The exact
 // historic roof ridge extent is uncertain; retain this as an authored study.
 const north=plan.strips[2].points,us=north.map(q=>plan.local(q).u),lo=Math.min(...us),hi=Math.max(...us),mid=(lo+hi)/2;
 const roofY=q=>11.45+2.75*Math.max(0,1-Math.abs((plan.local(q).u-mid)/((hi-lo)/2)));
 const split=(poly,positive)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=plan.local(a).u-mid,db=plan.local(b).u-mid,ia=positive?da>=0:da<=0,ib=positive?db>=0:db<=0;if(ia)out.push(a);if(ia!==ib){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}return out;};
 for(const side of[false,true]){const q=split(north,side);if(q.length>2)add(roofFacetGeometry({points:q.map(v=>[v[0],roofY(v),v[1]])}),'@campusSlate');}
 for(let i=0;i<north.length;i++){
  const a=north[i],c=north[(i+1)%north.length],va=plan.local(a).u-mid,vc=plan.local(c).u-mid,chain=[a];
  if(va*vc<0){const t=va/(va-vc);chain.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);}chain.push(c);
  for(let k=1;k<chain.length;k++){const a=chain[k-1],c=chain[k];for(const tri of [[[a[0],11.35,a[1]],[c[0],11.35,c[1]],[c[0],roofY(c),c[1]]],[[a[0],11.35,a[1]],[c[0],roofY(c),c[1]],[a[0],roofY(a),a[1]]]])add(roofFacetGeometry({kind:'gable',points:tri}),'@campusBrick');}
 }
 // Tall rear stair glazing and its light projecting canopy are local to the
 // small mapped northern return, rather than repeated around every facade.
 const stair=edge(p,4);for(let u=1.1;u<stair.length-.5;u+=2.6)pane(stair,u,7.15,.92,5.3);
 stair.block(stair.length/2,11.55,stair.length+.7,.2,2.15,'#c4c3ad',.65);
 for(let u=.6;u<stair.length-.3;u+=1.6)pane(stair,u,10.9,1.35,.72);
 b.zimmerliStudy={...plan,at:undefined,local:undefined};
 return true;
}
