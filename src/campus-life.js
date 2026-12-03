import * as THREE from 'three';
import {blocked,segmentDistance} from './physics.js';
// Original campus furnishings beside existing rest points. Exact objects and
// placements are interpretive; this is not a mapped furniture inventory.
export function addCampusLife(plan,{box,add,circles,polys,paths,roads}){
 const stats={bins:0,bikeRacks:0,bicycles:0};
 const clear=(x,z,r)=>!blocked(x,z,polys,circles,r+.3)&&!paths.some(p=>p.points.some((a,i)=>i&&segmentDistance(x,z,p.points[i-1],a)<r+(p.tags?.highway==='pedestrian'?2:1.2)+.25))&&!roads.some(p=>p.points.some((a,i)=>i&&segmentDistance(x,z,p.points[i-1],a)<9+r));
 function origin(x,z,rotation){const c=Math.cos(rotation),s=Math.sin(rotation);return {
  point:(u,y,v)=>new THREE.Vector3(x+u*c+v*s,y,z-u*s+v*c),
  mesh:(g,mat)=>{g.rotateY(rotation);g.translate(x,0,z);add(g,mat);},
  box:(u,y,v,w,h,d,mat)=>box(x+u*c+v*s,y,z-u*s+v*c,w,h,d,mat,rotation)
 };}
 function rod(o,a,b,r,mat){const start=o.point(...a),end=o.point(...b),delta=end.clone().sub(start),g=new THREE.CylinderGeometry(r,r,delta.length(),8);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));g.translate(...start.add(end).multiplyScalar(.5).toArray());add(g,mat);}
 for(const [index,bench] of plan.benches.entries()){
  const angle=bench.rotation||0,c=Math.cos(angle),s=Math.sin(angle),x=bench.x+2.5*c,z=bench.z-2.5*s;
  if(stats.bins<12&&clear(x,z,.48)){
   const o=origin(x,z,angle),g=new THREE.CylinderGeometry(.3,.28,.75,18);g.translate(0,.42,0);o.mesh(g,'@campusIron');
   for(let j=0;j<16;j++){const a=j*Math.PI/8;o.box(Math.cos(a)*.3,.43,Math.sin(a)*.3,.035,.68,.035,'@campusMetal');}
   for(const y of [.12,.77]){const rim=new THREE.TorusGeometry(.31,.025,5,20);rim.rotateX(Math.PI/2);rim.translate(0,y,0);o.mesh(rim,'@campusMetal');}
   const lid=new THREE.CylinderGeometry(.32,.32,.07,20);lid.translate(0,.8,0);o.mesh(lid,'@campusIron');
   o.box(0,.84,0,.28,.02,.11,'#202c2a');circles.push({x,z,r:.4});stats.bins++;
  }
  if(index%2||stats.bikeRacks>=6)continue;
  const bx=bench.x-3.8*c,bz=bench.z+3.8*s;if(!clear(bx,bz,1.35))continue;
  const o=origin(bx,bz,angle);
  for(const u of [-.75,0,.75]){rod(o,[u,.08,-.38],[u,.7,-.38],.035,'@campusIron');rod(o,[u,.7,-.38],[u,.7,.38],.035,'@campusIron');rod(o,[u,.7,.38],[u,.08,.38],.035,'@campusIron');}
  // Parked bicycle with actual paired wheels, triangular frame and handlebars.
  const frame=stats.bicycles%2?'#7d8e73':'#993b45';
  for(const u of [-.62,.62]){const wheel=new THREE.TorusGeometry(.32,.028,6,22);wheel.translate(u,.36,-.05);o.mesh(wheel,'#303932');
   for(let j=0;j<6;j++){const a=j*Math.PI/3;rod(o,[u,.36,-.05],[u+Math.cos(a)*.29,.36+Math.sin(a)*.29,-.05],.008,'@campusMetal');}}
  const rear=[-.62,.36,-.05],crank=[-.06,.34,-.05],seat=[-.22,.85,-.05],head=[.44,.88,-.05],front=[.62,.36,-.05];
  for(const [a,b]of [[rear,crank],[crank,seat],[seat,rear],[seat,head],[head,crank],[head,front]])rod(o,a,b,.024,frame);
  rod(o,head,[.45,1.03,-.05],.02,'@campusMetal');rod(o,[.45,1.03,-.26],[.45,1.03,.16],.025,'@campusIron');o.box(-.22,.9,-.05,.28,.055,.17,'#493f34');
  circles.push({x:bx,z:bz,r:1.3});stats.bikeRacks++;stats.bicycles++;
 }
 return stats;
}
