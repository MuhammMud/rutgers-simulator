// Original open bus-stop shelter study; source image is not shipped as an asset.
import * as THREE from 'three';
import {segmentDistance} from './physics.js';
import {createLandmarks} from './landmarks.js';

export const STUDENT_CENTER_SHELTER_ID=867545722;
const clean=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
export function planStudentCenterShelter(b,paths=[]){
 if(b.id!==STUDENT_CENTER_SHELTER_ID)return null;
 const p=clean(b.points),start=[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2],end=[(p[2][0]+p[3][0])/2,(p[2][1]+p[3][1])/2];
 const length=Math.hypot(end[0]-start[0],end[1]-start[1]),width=(Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1])+Math.hypot(p[2][0]-p[3][0],p[2][1]-p[3][1]))/2;
 const u=[(end[0]-start[0])/length,(end[1]-start[1])/length],v=[u[1],-u[0]],point=(along,across)=>[start[0]+u[0]*along+v[0]*across,start[1]+u[1]*along+v[1]*across];
 const clear=q=>!paths.some(path=>path.points.slice(1).some((c,i)=>segmentDistance(q[0],q[1],path.points[i],c)<.8));
 const posts=[],count=Math.max(2,Math.round(length/4.4)+1),side=Math.max(0,width/2-.3);
 for(let i=0;i<count;i++){
  const station=.65+(length-1.3)*i/(count-1);let found=null;
  for(const shift of [0,-.6,.6,-1.2,1.2]){
   const along=station+shift;if(along<.45||along>length-.45)continue;
   for(const across of [0,-side,side]){const q=point(along,across);if(clear(q)){found={x:q[0],z:q[1],along,across};break;}}
   if(found)break;
  }
  if(found)posts.push(found);
 }
 const half=.12;
 const groundFootprints=posts.map(s=>[[s.x-half,s.z-half],[s.x+half,s.z-half],[s.x+half,s.z+half],[s.x-half,s.z+half]]);
 return {roof:p,posts,groundFootprints,length,width,point,u,v,roofHeight:3.3};
}

export function buildStudentCenterShelter(b,api){
 const plan=planStudentCenterShelter(b,api.paths||[]);if(!plan)return false;
 const {box,polygon,add}=api,{edge}=createLandmarks(api),steel='#75443b',cap='#a96f5c';
 // Only support columns obstruct walking. The source roof ring must not become
 // a ground building collision; parent collects this after landmark construction.
 b.groundFootprints=plan.groundFootprints;
 polygon(plan.roof,3.22,.08,'#d5d2bd');
 for(let i=0;i<plan.roof.length;i++){
  const e=edge(plan.roof,i);e.block(e.length/2,3.22,e.length,.18,.075,cap,-.04);
 }
 function tube(a,b,c,r){
  const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a),new THREE.Vector3(...b),new THREE.Vector3(...c));
  add(new THREE.TubeGeometry(curve,8,r,6,false),steel);
 }
 for(const s of plan.posts){
  box(s.x,1.29,s.z,.24,2.58,.24,steel);
  box(s.x,.12,s.z,.24,.24,.24,'#4e493e');
  // Spreading curved brackets are visible in the reference; their radius and
  // station positions are authored estimates within the mapped canopy outline.
  for(const side of [-1,1]){
   const tip=plan.point(s.along,side*(plan.width/2-.17));
   const bend=[s.x+(tip[0]-s.x)*.15,2.86,s.z+(tip[1]-s.z)*.15];
   tube([s.x,2.12,s.z],bend,[tip[0],3.12,tip[1]],.066);
  }
  const a=plan.point(s.along,-plan.width/2+.14),c=plan.point(s.along,plan.width/2-.14),dx=c[0]-a[0],dz=c[1]-a[1];
  box((a[0]+c[0])/2,3.12,(a[1]+c[1])/2,.12,.16,Math.hypot(dx,dz),steel,Math.atan2(dx,dz));
 }
 return true;
}
