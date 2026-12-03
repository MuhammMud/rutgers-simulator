import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {blocked} from './physics.js';

// Original fictional player and bicycle, made from small shared primitives.
// These are presentation only: the established walking/biking collider stays
// authoritative. No second physics body, asset download or campus raycast.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const blend=(rate,dt)=>1-Math.exp(-rate*Math.max(0,dt));

// Clip a camera boom before it crosses a building/fixture or the ground.
// Exposed as a small pure contract so narrow walls and negative terrain can
// be checked without starting WebGL or constructing the complete campus.
export function clipCameraBoom(anchor,desired,{isBlocked=()=>false,heightAt=()=>-Infinity,clearance=.22}={}){
 const dx=desired.x-anchor.x,dy=desired.y-anchor.y,dz=desired.z-anchor.z,length=Math.hypot(dx,dy,dz);
 if(length<1e-6)return {...anchor};
 const steps=Math.max(1,Math.ceil(length/.16));
 let safe=0;
 for(let i=1;i<=steps;i++){
  const t=i/steps,x=anchor.x+dx*t,y=anchor.y+dy*t,z=anchor.z+dz*t,ground=heightAt(x,z);
  if(isBlocked(x,z,clearance)||(Number.isFinite(ground)&&y<ground+clearance))break;
  safe=t;
 }
 return {x:anchor.x+dx*safe,y:anchor.y+dy*safe,z:anchor.z+dz*safe};
}

function nearbyObstacles(polys,circles){
 const cells=new Map(),size=16;
 function index(item,kind,x0,z0,x1,z1){
  for(let x=Math.floor(x0/size);x<=Math.floor(x1/size);x++)for(let z=Math.floor(z0/size);z<=Math.floor(z1/size);z++){
   const key=x+':'+z;let bucket=cells.get(key);if(!bucket)cells.set(key,bucket={polys:[],circles:[]});bucket[kind].push(item);
  }
 }
 for(const p of polys){const x=p.map(v=>v[0]),z=p.map(v=>v[1]);index(p,'polys',Math.min(...x)-.3,Math.min(...z)-.3,Math.max(...x)+.3,Math.max(...z)+.3);}
 for(const c of circles)index(c,'circles',c.x-c.r-.3,c.z-c.r-.3,c.x+c.r+.3,c.z+c.r+.3);
 return(x,z,r)=>{const bucket=cells.get(Math.floor(x/size)+':'+Math.floor(z/size));return blocked(x,z,bucket?.polys||[],bucket?.circles||[],r);};
}

export function createPlayerView(scene,{polys=[],circles=[],heightAt=()=>0}={}){
 const root=new THREE.Group();root.name='Fictional player';scene.add(root);
 const materials=new Map(),geometries=new Set();
 const mat=(color,metalness=0)=>{const key=color+metalness;if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color,roughness:metalness?.45:.88,metalness}));return materials.get(key);};
 const red=mat('#a83243'),denim=mat('#354b58'),skin=mat('#b98665'),hair=mat('#332d2b'),shoe=mat('#eee8d7'),bag=mat('#b39c70'),rubber=mat('#303633'),metal=mat('#c4cbc4',.5),frame=mat('#9a3542',.2);
 const sphere=new THREE.SphereGeometry(1,12,8),capsule=new THREE.CapsuleGeometry(1,1,3,10),box=new RoundedBoxGeometry(1,1,1,2,.12),tube=new THREE.CylinderGeometry(1,1,1,8);
 for(const g of[sphere,capsule,box,tube])geometries.add(g);
 function mesh(parent,g,m,at=[0,0,0],scale=[1,1,1]){const o=new THREE.Mesh(g,m);o.position.set(...at);o.scale.set(...scale);o.receiveShadow=true;o.castShadow=false;parent.add(o);return o;}
 const ball=(p,m,at,scale)=>mesh(p,sphere,m,at,scale);
 const block=(p,m,at,scale)=>mesh(p,box,m,at,scale);
 function rod(parent,a,b,r,m){const o=mesh(parent,tube,m),start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),d=end.clone().sub(start);o.position.copy(start.add(end).multiplyScalar(.5));o.scale.set(r,d.length(),r);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;}
 function limb(parent,x,y,len,width,m){const pivot=new THREE.Group();pivot.position.set(x,y,0);parent.add(pivot);mesh(pivot,capsule,m,[0,-len/2,0],[width,len/3,width]);return pivot;}
 function person(parent,{riding=false}={}){
  const body=new THREE.Group();parent.add(body);
  block(body,red,[0,1.15,0],[.48,.58,.29]);
  ball(body,red,[0,1.4,.045],[.21,.11,.17]); // soft hood
  ball(body,skin,[0,1.62,-.015],[.155,.19,.145]);
  ball(body,hair,[0,1.72,.007],[.16,.11,.15]);
  ball(body,skin,[0,1.61,-.15],[.042,.045,.035]);
  block(body,bag,[0,1.19,.2],[.34,.42,.14]);
  for(const x of[-.15,.15])block(body,bag,[x,1.2,-.16],[.035,.4,.028]);
  // Small original white stripe, not a licensed badge or copied campus asset.
  block(body,shoe,[0,1.23,-.153],[.12,.032,.009]);
  const arms=[-1,1].map(side=>{const arm=limb(body,side*.29,1.38,.49,.065,red);ball(arm,skin,[0,-.52,0],[.065,.075,.06]);return arm;});
  const legs=[-1,1].map(side=>{const leg=limb(body,side*.13,.88,.69,.085,denim);block(leg,shoe,[0,-.74,-.055],[.18,.13,.3]);return leg;});
  if(riding){body.position.y=.13;body.rotation.x=-.14;arms.forEach(a=>a.rotation.x=1.12);}
  return {body,arms,legs};
 }
 const walkerGroup=new THREE.Group(),bikeGroup=new THREE.Group();root.add(walkerGroup,bikeGroup);
 const walker=person(walkerGroup),rider=person(bikeGroup,{riding:true});
 // Two complete wheels, open spokes and diamond frame keep the silhouette
 // readable from the chase camera without heavyweight meshes or textures.
 const tireGeo=new THREE.TorusGeometry(.35,.043,8,20),rimGeo=new THREE.TorusGeometry(.31,.012,5,20);geometries.add(tireGeo);geometries.add(rimGeo);
 const wheels=[];
 for(const z of[-.68,.68]){
  const wheel=new THREE.Group();wheel.position.set(0,.39,z);bikeGroup.add(wheel);wheels.push(wheel);
  for(const [g,m]of[[tireGeo,rubber],[rimGeo,metal]]){const o=mesh(wheel,g,m);o.rotation.y=Math.PI/2;}
  for(let i=0;i<5;i++){const a=i*Math.PI/5;rod(wheel,[0,Math.sin(a)*.31,Math.cos(a)*.31],[0,-Math.sin(a)*.31,-Math.cos(a)*.31],.006,metal);}
  rod(wheel,[-.07,0,0],[.07,0,0],.035,metal);
 }
 const rear=[0,.39,.68],crank=[0,.42,.02],seat=[0,.95,.23],head=[0,.99,-.48],front=[0,.39,-.68];
 for(const[a,b]of[[rear,seat],[rear,crank],[crank,seat],[seat,head],[head,crank],[head,front]])rod(bikeGroup,a,b,.026,frame);
 rod(bikeGroup,seat,[0,1.07,.25],.025,metal);block(bikeGroup,rubber,[0,1.08,.25],[.25,.08,.34]);
 rod(bikeGroup,head,[0,1.17,-.51],.025,metal);rod(bikeGroup,[-.3,1.17,-.51],[.3,1.17,-.51],.025,metal);
 for(const side of[-1,1])rod(bikeGroup,[side*.2,1.17,-.51],[side*.34,1.17,-.51],.04,rubber);
 const pedals=[-1,1].map(side=>block(bikeGroup,rubber,[side*.19,.42,.02],[.17,.035,.13]));
 rider.legs.forEach(leg=>leg.visible=false);
 const ridingLegs=[-1,1].map(side=>({side,
  thigh:rod(bikeGroup,[0,0,0],[0,1,0],.083,denim),
  shin:rod(bikeGroup,[0,0,0],[0,1,0],.073,denim),
  foot:block(bikeGroup,shoe,[side*.19,.5,.02],[.17,.11,.27])
 }));
 const axisY=new THREE.Vector3(0,1,0),limbA=new THREE.Vector3(),limbB=new THREE.Vector3(),limbDelta=new THREE.Vector3();
 const setRod=(mesh,a,b)=>{limbA.set(...a);limbB.set(...b);limbDelta.subVectors(limbB,limbA);mesh.position.copy(limbA).add(limbB).multiplyScalar(.5);mesh.scale.y=limbDelta.length();mesh.quaternion.setFromUnitVectors(axisY,limbDelta.normalize());};
 // Contact shadow moves independently of the campus's cached static shadow map.
 const shadowMat=new THREE.MeshBasicMaterial({color:'#23352b',transparent:true,opacity:.16,depthWrite:false});materials.set('shadow',shadowMat);
 const shadowGeo=new THREE.CircleGeometry(1,24);geometries.add(shadowGeo);
 const shadow=mesh(scene,shadowGeo,shadowMat);shadow.rotation.x=-Math.PI/2;shadow.renderOrder=2;
 const isBlocked=nearbyObstacles(polys,circles),cameraPoint=new THREE.Vector3(),target=new THREE.Vector3(),previous=new THREE.Vector3(Infinity,Infinity,Infinity);
 let initialized=false,heading=0,phase=0,previousThird=false,lastMode='walk',warmup=false;
 function reset(){initialized=false;}
 function update(dt,{camera,position,groundHeight=0,yaw=0,pitch=0,velocity={x:0,z:0},travelMode='walk',thirdPerson=false,shoulder=1,reducedMotion=false,eyeHeight=1.72,lift=0}={}){
  dt=clamp(Number.isFinite(dt)?dt:0,0,.1);const riding=travelMode==='bike',speed=Math.hypot(velocity.x,velocity.z);
  const moved=previous.distanceToSquared(new THREE.Vector3(position.x,groundHeight,position.z))>64;
  if(moved||thirdPerson!==previousThird||travelMode!==lastMode)reset();
  if(!initialized)heading=yaw;
  if(speed>.12)heading+=wrap(Math.atan2(-velocity.x,-velocity.z)-heading)*(reducedMotion?1:blend(13,dt));
  phase+=speed*dt*(riding?2.6:2.5);
  root.position.set(position.x,groundHeight,position.z);root.rotation.y=heading;
  const gait=reducedMotion?0:Math.min(1,speed/2.1);
  walker.body.position.y=Math.abs(Math.sin(phase))*gait*.024;
  walker.arms.forEach((a,i)=>a.rotation.x=Math.sin(phase+i*Math.PI)*gait*.42);
  walker.legs.forEach((a,i)=>a.rotation.x=-Math.sin(phase+i*Math.PI)*gait*.48);
  rider.body.position.set(0,.13,.3);rider.body.rotation.x=-.14;
  for(const wheel of wheels)wheel.rotation.x=-phase/2.6/.35;
  pedals.forEach((p,i)=>{
   p.position.y=.42+Math.cos(phase+i*Math.PI)*.15;p.position.z=.02+Math.sin(phase+i*Math.PI)*.15;
   const leg=ridingLegs[i],hip=[leg.side*.13,1,.18],foot=[leg.side*.19,p.position.y+.075,p.position.z];
   const dy=foot[1]-hip[1],dz=foot[2]-hip[2],distance=Math.hypot(dy,dz),bend=Math.sqrt(Math.max(0,.43**2-distance**2/4));
   const knee=[leg.side*.18,(hip[1]+foot[1])/2-dz/distance*bend,(hip[2]+foot[2])/2+dy/distance*bend];
   setRod(leg.thigh,hip,knee);setRod(leg.shin,knee,foot);leg.foot.position.set(...foot);
  });
  shadow.position.set(position.x,heightAt(position.x,position.z)+.035,position.z);shadow.scale.set(riding?.48:.45,riding?1:.4,1);shadow.rotation.z=-heading;
  if(!thirdPerson){
   camera.position.set(position.x,groundHeight+eyeHeight+lift*1.68,position.z);camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
   root.visible=shadow.visible=warmup;walkerGroup.visible=bikeGroup.visible=warmup;
   initialized=false;
  }else{
   const distance=riding?5.8:4.6,elevation=clamp(.25-pitch,-.12,1.12),side=shoulder<0?-1:1;
   const anchor={x:position.x,y:groundHeight+1.32,z:position.z};
   const desired={x:position.x+Math.sin(yaw)*Math.cos(elevation)*distance+Math.cos(yaw)*side*.55,y:anchor.y+Math.sin(elevation)*distance,z:position.z+Math.cos(yaw)*Math.cos(elevation)*distance-Math.sin(yaw)*side*.55};
   const clipped=clipCameraBoom(anchor,desired,{isBlocked,heightAt});
   if(!initialized||reducedMotion)cameraPoint.set(clipped.x,clipped.y,clipped.z);
   else cameraPoint.lerp(new THREE.Vector3(clipped.x,clipped.y,clipped.z),blend(14,dt));
   // Recheck the interpolated boom: smoothing around a corner must never cut
   // through it. Obstruction retracts immediately; open space extends smoothly.
   const safe=clipCameraBoom(anchor,cameraPoint,{isBlocked,heightAt});cameraPoint.set(safe.x,safe.y,safe.z);camera.position.copy(cameraPoint);
   target.set(anchor.x+Math.cos(yaw)*side*.27,anchor.y,anchor.z-Math.sin(yaw)*side*.27);camera.lookAt(target);
   root.visible=warmup||cameraPoint.distanceTo(new THREE.Vector3(anchor.x,anchor.y,anchor.z))>.85;
   walkerGroup.visible=warmup||!riding;bikeGroup.visible=warmup||riding;shadow.visible=root.visible;
   initialized=true;
  }
  previous.set(position.x,groundHeight,position.z);previousThird=thirdPerson;lastMode=travelMode;
 }
 function setWarmup(value){warmup=!!value;if(warmup){root.visible=walkerGroup.visible=bikeGroup.visible=shadow.visible=true;}else{root.visible=shadow.visible=false;}}
 function dispose(){scene.remove(root,shadow);for(const g of geometries)g.dispose();for(const m of materials.values())m.dispose();}
 return{update,reset,setWarmup,dispose,root,diagnostics:()=>({thirdPerson:previousThird,travelMode:lastMode,avatarVisible:root.visible,camera:[cameraPoint.x,cameraPoint.y,cameraPoint.z]})};
}
