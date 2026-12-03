import * as THREE from 'three';
import {inside,segmentDistance} from './physics.js';
import {streetWidth} from './city-streets.js';
import {mallPlantGeometry} from './mall-garden.js';

export const LOT35_ID=182587762;
const AISLES=[320747261,320747262];
const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const distance=(x,z,p)=>Math.min(...p.map((a,i)=>segmentDistance(x,z,a,p[(i+1)%p.length])));
const segments=ways=>ways.flatMap(w=>w.points.slice(1).map((b,i)=>({a:w.points[i],b,w})));
const local=(p,u,v)=>[p.x+Math.cos(p.yaw)*u+Math.sin(p.yaw)*v,p.z-Math.sin(p.yaw)*u+Math.cos(p.yaw)*v];
const rectanglesOverlap=(a,b)=>[a,b].every(poly=>poly.every((p,i)=>{const q=poly[(i+1)%poly.length],nx=q[1]-p[1],nz=p[0]-q[0],aa=a.map(v=>v[0]*nx+v[1]*nz),bb=b.map(v=>v[0]*nx+v[1]*nz);return Math.max(...aa)>Math.min(...bb)+.001&&Math.max(...bb)>Math.min(...aa)+.001;}));
const nearby=w=>w.points?.some(([x,z])=>x>-365&&x<-210&&z>-445&&z<-300);
const SOURCE='OSM Lot 35 (182587762), source access driveway and parking aisles; location checked against Rutgers Fall 2026 College Avenue map. Original curb dimensions, stall spacing and low planting interpretation; not a surveyed landscape or parking plan.';

// Preserve the real access-aisle direction, rather than rotating a generic grid
// to an unrelated parcel edge. These are authored stalls, not mapped bays.
export function planLot35Parking({ways=[],buildings=[],roads=[],paths=[],places={}}={}){
 const lot=ways.find(w=>w.id===LOT35_ID);if(!lot)return [];
 const walls=buildings.filter(nearby).flatMap(b=>b.groundFootprints||[b.points]);
 const walks=segments(paths.filter(nearby)),streets=segments(roads.filter(nearby));
 const drives=segments(ways.filter(w=>nearby(w)&&w.tags.highway==='service'));
 const slots=[];
 const clear=(x,z)=>inside(x,z,lot.points)&&distance(x,z,lot.points)>.12&&
  !walls.some(p=>inside(x,z,p)||distance(x,z,p)<.35)&&
  !walks.some(s=>segmentDistance(x,z,s.a,s.b)<(s.w.tags.highway==='pedestrian'?2:1.2)+.3)&&
  !drives.some(s=>segmentDistance(x,z,s.a,s.b)<2.15)&&
  !streets.some(s=>segmentDistance(x,z,s.a,s.b)<streetWidth(s.w)/2+.6)&&
  !Object.values(places).some(p=>Math.hypot(x-p.x,z-p.z)<4.5);
 for(const s of segments(ways.filter(w=>AISLES.includes(w.id)))){
  const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],length=Math.hypot(dx,dz);if(length<22)continue;
  const yaw=Math.atan2(-dz,dx);
  for(let u=3;u<length-2.9;u+=2.9)for(const side of [-1,1]){
   const slot={x:s.a[0]+dx/length*u-dz/length*side*4.95,z:s.a[1]+dz/length*u+dx/length*side*4.95,yaw:yaw+(side<0?Math.PI:0),sourceAisleId:s.w.id};
   const corners=[[-1.4,-2.6],[1.4,-2.6],[1.4,2.6],[-1.4,2.6]].map(q=>local(slot,...q));
   // Sample the whole rectangle, so a diagonal source path cannot slip between
   // four clear corners. Keep separate source-aisle runs from overlapping.
   if(![-1.4,0,1.4].every(a=>[-2.6,-1.3,0,1.3,2.6].every(b=>clear(...local(slot,a,b)))))continue;
   if(slots.some(p=>rectanglesOverlap(corners,p.points)))continue;
   slots.push({...slot,points:corners});
  }
 }
 return slots;
}

export function planLot35({ways=[],buildings=[],roads=[],paths=[],places={},obstacles=[]}={}){
 const lot=ways.find(w=>w.id===LOT35_ID),curbs=[],plants=[];
 const parkingSlots=planLot35Parking({ways,buildings,roads,paths,places});
 if(!lot)return {lotId:LOT35_ID,curbs,plants,parkingSlots,source:SOURCE};
 const walls=buildings.filter(nearby).flatMap(b=>b.groundFootprints||[b.points]);
 const walks=segments(paths.filter(w=>nearby(w)&&w.tags.area!=='yes'));
 const drives=segments(ways.filter(w=>nearby(w)&&w.tags.highway==='service'));
 const streets=segments(roads.filter(nearby));
 const areas=ways.filter(w=>nearby(w)&&w.points.length>3&&(w.tags.amenity==='parking'||w.tags.parking||w.tags.area==='yes'&&w.tags.highway||w.tags.natural==='water'||w.tags.leisure==='pitch'));
 const sourceEntrances=ways.filter(w=>nearby(w)&&w.tags.highway==='footway').flatMap(w=>[w.points[0],w.points.at(-1)]).filter(q=>walls.some(p=>distance(...q,p)<1));
 const accessClear=(x,z,r)=>!walks.some(s=>segmentDistance(x,z,s.a,s.b)<(s.w.tags.highway==='pedestrian'?2:1.2)+.35+r)&&
  !drives.some(s=>segmentDistance(x,z,s.a,s.b)<2.7+r)&&
  !streets.some(s=>segmentDistance(x,z,s.a,s.b)<streetWidth(s.w)/2+.7+r)&&
  !Object.values(places).some(p=>Math.hypot(x-p.x,z-p.z)<4.5+r)&&
  !sourceEntrances.some(p=>Math.hypot(x-p[0],z-p[1])<3.1+r);
 const plantClear=(x,z,r)=>!areas.some(a=>inside(x,z,a.points)||distance(x,z,a.points)<.3+r)&&
  !walls.some(p=>inside(x,z,p)||distance(x,z,p)<1.05+r)&&accessClear(x,z,r)&&
  !obstacles.some(p=>Math.hypot(x-p.x,z-p.z)<(p.r??p.radius??.4)+.35+r);
 for(let i=1;i<lot.points.length;i++){
  const a=lot.points[i-1],b=lot.points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<1)continue;
  const yaw=Math.atan2(-dz,dx),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const side=inside(mid[0]-dz/length*.25,mid[1]+dx/length*.25,lot.points)?-1:1;
  const at=(u,d)=>[a[0]+dx/length*u-dz/length*side*d,a[1]+dz/length*u+dx/length*side*d];
  // Short, flush curb pieces never bridge mapped driveway/walk mouths. The
  // silhouette stays walkable: curbs are visual edges, not player blockers.
  const count=Math.ceil(length/1.8),run=length/count;
  for(let j=0;j<count;j++){
   const u=(j+.5)*run,[x,z]=at(u,.03),ends=[at(u-run/2,.03),at(u+run/2,.03)];
   if(![...ends,[x,z]].every(q=>accessClear(...q,.2)&&!walls.some(p=>inside(...q,p)||distance(...q,p)<.35)))continue;
   curbs.push({x,z,yaw,length:run-.035,tint:hash(i*13+j)});
  }
  // Low clustered planting adds a soft campus edge without pretending the lot
  // is a park. Keep only the street-facing half and retain open doorway views.
  if(mid[0]>-280||length<10)continue;
  for(let u=3;u<length-2;u+=5.8){
   if(hash(u+i*7)<.22)continue;
   for(let j=0;j<9;j++){
    const d=1.15+hash(j*3+i+u)*1.3,[x,z]=at(u+(hash(j*7+u)-.5)*4.0,d);
    const kind=j%4===0?'shrub':j%3===0?'sedge':'hosta',scale=kind==='shrub'?.63+hash(x)*.20:.58+hash(z)*.18;
    const radius=(kind==='shrub'?.86:kind==='hosta'?.62:.43)*scale;
    if(!plantClear(x,z,radius)||plants.some(p=>Math.hypot(x-p.x,z-p.z)<(p.radius+radius)*.88))continue;
    plants.push({x,z,kind,scale,radius,rotation:hash(x+z)*Math.PI*2,tint:.90+hash(x-z)*.15,sourceLotId:lot.id});
   }
  }
 }
 return {lotId:lot.id,curbs,plants,parkingSlots,source:SOURCE};
}

export function addLot35(scene,plan,{box}){
 for(const c of plan.curbs)box(c.x,.135,c.z,c.length,.15,.20,c.tint>.5?'#b9b6a6':'#b0afa0',c.yaw);
 const dummy=new THREE.Object3D(),color=new THREE.Color();
 for(const kind of ['shrub','hosta','sedge']){
  const plants=plan.plants.filter(p=>p.kind===kind);if(!plants.length)continue;
  const mesh=new THREE.InstancedMesh(mallPlantGeometry(kind),new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1}),plants.length);mesh.name='Lot 35 interpreted low '+kind+' edge';
  plants.forEach((p,i)=>{dummy.position.set(p.x,.025,p.z);dummy.rotation.set(0,p.rotation,0);dummy.scale.setScalar(p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color.set('#d3ddc7').multiplyScalar(p.tint));});
  mesh.castShadow=kind==='shrub';mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
 }
 return {lotId:plan.lotId,curbRuns:plan.curbs.length,lowPlants:plan.plants.length,sourceAlignedParkingCandidates:plan.parkingSlots.length,source:plan.source};
}
