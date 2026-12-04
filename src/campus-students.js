import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {blocked,segmentDistance,inside} from './physics.js';

// Fictional ambient campus life, drawn and animated here from original simple
// forms. These are neither live visitors nor representations of real students.
const bounds={minX:-42,maxX:86,minZ:-170,maxZ:-38};
const inPilot=(x,z)=>x>bounds.minX&&x<bounds.maxX&&z>bounds.minZ&&z<bounds.maxZ;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const looks=[
 {shirt:'#9f3e45',pants:'#344554',skin:'#ad7653',hair:'#302c29',bag:'#cfb68a'},
 {shirt:'#d2ba83',pants:'#455467',skin:'#d3a181',hair:'#47382f',bag:'#526e69'},
 {shirt:'#527d7c',pants:'#4b4c48',skin:'#80563f',hair:'#262a28',bag:'#a25143'},
 {shirt:'#c5c6b0',pants:'#4d586a',skin:'#d6ad8c',hair:'#786344',bag:'#9d4945'},
 {shirt:'#7e6d91',pants:'#3d4b4c',skin:'#a97b5a',hair:'#352d2c',bag:'#b9a274'},
 {shirt:'#a45a40',pants:'#3e5267',skin:'#bd8b67',hair:'#47352b',bag:'#596f58'}
];

export function planCampusStudents({polys=[],circles=[],paths=[],ways=[],roads=[],canTraverse=()=>true,studentCenter=null,libraryWalk=null,maxStudents=28}={}){
 const clear=(x,z,r=.58)=>inPilot(x,z)&&!blocked(x,z,polys,circles,r);
 const candidates=[];
 for(const path of paths){
  if(path.tags?.area==='yes'||!['footway','pedestrian','path'].includes(path.tags?.highway))continue;
  for(let i=1;i<path.points.length;i++){
   const a=path.points[i-1],b=path.points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<18)continue;
   const tx=dx/length,tz=dz/length,offset=.38,runs=[];let run=[];
   // Sample complete body clearance against the actual finalized world. Long
   // source edges may cross later survey corrections: keep only clear runs.
   for(let d=2;d<=length-2;d+=.45){
    const p={x:a[0]+tx*d-tz*offset,z:a[1]+tz*d+tx*offset};
    if(clear(p.x,p.z))run.push(p);else if(run.length){runs.push(run);run=[];}
   }
   if(run.length)runs.push(run);
   for(const r of runs){const from=r[0],to=r.at(-1),len=distance(from,to);if(len<14)continue;
    candidates.push({from,to,length:len,sourceId:path.id,offset,score:Math.hypot((from.x+to.x)/2-33,(from.z+to.z)/2+94)-Math.min(45,len)*.35});
   }
  }
 }
 candidates.sort((a,b)=>a.score-b.score);
 const routes=[];
 for(const r of candidates){if(routes.length===4)break;if(routes.some(q=>q.sourceId===r.sourceId||distance(q.from,r.from)<6))continue;routes.push(r);}
 const people=routes.map((route,i)=>({id:'walker-'+i,kind:'walk',route,progress:route.length*(.22+i*.13),direction:i%2?-1:1,speed:1.0+i*.055,scale:.96+i*.025,look:i,phase:i*1.7}));
 const anchors=[{x:37,z:-76},{x:53,z:-112},{x:5,z:-119},{x:25,z:-148}];
 const pathSegments=paths.filter(p=>p.tags?.area!=='yes'&&['footway','pedestrian','path'].includes(p.tags?.highway)).flatMap(p=>p.points.slice(1).map((b,i)=>({a:p.points[i],b,half:p.tags.highway==='pedestrian'?2:1.2})));
 for(const [index,anchor]of anchors.entries()){
  const near=pathSegments.map(s=>({...s,d:segmentDistance(anchor.x,anchor.z,s.a,s.b)})).sort((a,b)=>a.d-b.d).slice(0,8);let pair=null;
  search:for(const s of near){
   const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],length=Math.hypot(dx,dz);if(length<5)continue;
   const tx=dx/length,tz=dz/length,t=Math.max(.15,Math.min(.85,((anchor.x-s.a[0])*dx+(anchor.z-s.a[1])*dz)/length**2));
   for(const side of [1,-1])for(const extra of [1.1,1.8,2.5])for(const along of [0,2,-2]){
    const x=s.a[0]+dx*t+tx*along-tz*(s.half+extra)*side,z=s.a[1]+dz*t+tz*along+tx*(s.half+extra)*side;
    const positions=[{x:x-tx*.72,z:z-tz*.72},{x:x+tx*.72,z:z+tz*.72}];
    if(!positions.every(p=>clear(p.x,p.z,.65)&&pathSegments.every(q=>segmentDistance(p.x,p.z,q.a,q.b)>=q.half+.5)&&people.every(q=>q.kind==='walk'||distance(p,q)>1.5)))continue;
    pair=positions.map((p,j)=>({...p,yaw:Math.atan2(tx*(j?-1:1),tz*(j?-1:1))}));break search;
   }
  }
  if(!pair)continue;
  for(const [j,p]of pair.entries())people.push({id:'rest-'+index+'-'+j,kind:index===3?'sit':index===1&&j===0?'read':'chat',...p,scale:.95+((index+j)%4)*.035,look:(index*2+j+1)%looks.length,phase:index*2+j*.8});
 }
 if(studentCenter){const extension=planStudentCenterStudents({polys,circles,paths,canTraverse,...studentCenter});people.push(...extension.people);routes.push(...extension.routes);}
 if(libraryWalk){const extension=planLibraryStudents({polys,circles,paths,canTraverse,...libraryWalk});people.push(...extension.people);routes.push(...extension.routes);}
 // Launch coverage uses the same verified paths and street/parking exclusions,
 // not newly invented straight walks between district centers. Empty eligible
 // ground stays empty when no safe source route or gathering surface exists.
 if(ways.length&&roads.length){
  const districts=[
   {district:'yard',anchor:{x:-60,z:43},radius:58},
   {district:'academic',anchor:{x:-8,z:-210},radius:66},
   {district:'bishop',anchor:{x:-140,z:-427},radius:76},
   {district:'hillel',anchor:{x:-122,z:-100},radius:49},
  ];
  for(const district of districts){
   const extra=planDistrictStudents({polys,circles,paths,ways,roads,canTraverse,...district,
    routeLimit:2,gatheringLimit:1,gatheringKind:'read',requireMappedSurface:true,reservedRoutes:routes,reservedPeople:people});
   const walkers=extra.people.filter(p=>p.kind==='walk'),resting=extra.people.filter(p=>p.kind!=='walk');
   // Prefer a walker and a quiet pause; if no safe lawn/plaza pocket exists,
   // use a second distinct source route instead of forcing a standing person.
   const chosen=resting.length?[...walkers.slice(0,1),...resting.slice(0,1)]:walkers.slice(0,2);
   for(const person of chosen){if(people.length>=Math.min(28,Math.max(0,maxStudents)))break;people.push(person);if(person.route)routes.push(person.route);}
  }
 }
 return {people,routes,attribution:'Fictional original ambient students; interpreted activities and appearances. Walking follows clear portions of mapped paths; not live occupancy or real people.'};
}

// Optional, tightly bounded Student Center activity. Source paths determine the
// walking lines; final world obstacles determine whether each activity fits.
// Skipping an obstructed group is preferable to forcing people into a forecourt.
export function planStudentCenterStudents(options={}){
 return planDistrictStudents(options);
}

// A quieter north-end extension: source-sidewalk passersby and at most one
// standing reader on an actually mapped green/plaza near Alexander Library.
export function planLibraryStudents(options={}){
 return planDistrictStudents({...options,anchor:options.anchor||{x:-445,z:-476},radius:96,
  district:'library',gatheringAnchors:options.gatheringAnchors?.length?options.gatheringAnchors:[{x:-470,z:-525}],
  gatheringKind:'read',gatheringLimit:1,requireMappedSurface:true});
}

function planDistrictStudents({polys=[],circles=[],paths=[],roads=[],ways=[],anchor={x:-320,z:-330},gatheringAnchors=[],radius=67,district='studentcenter',gatheringKind='chat',gatheringLimit=2,requireMappedSurface=false,routeLimit=2,canTraverse=()=>true,reservedRoutes=[],reservedPeople=[]}={}){
 const local=(x,z)=>Math.hypot(x-anchor.x,z-anchor.z)<radius;
 const segments=list=>list.flatMap(w=>w.points.slice(1).map((b,i)=>({a:w.points[i],b,way:w})));
 const pedestrian=segments(paths.filter(w=>w.tags?.area!=='yes'&&['footway','pedestrian','path'].includes(w.tags?.highway)&&w.tags?.tunnel!=='building_passage'));
 const allPathSegments=segments(paths.filter(w=>w.tags?.area!=='yes'));
 const streetSegments=segments(roads),drives=segments(ways.filter(w=>w.tags?.highway==='service'));
 const restricted=ways.filter(w=>w.points?.length>3&&(w.tags?.amenity==='parking'||w.tags?.parking||['pitch','track','playground','swimming_pool'].includes(w.tags?.leisure)||w.tags?.landuse==='construction'||w.tags?.natural==='water'));
 const surfaces=ways.filter(w=>w.points?.length>3&&(w.tags?.area==='yes'&&w.tags?.highway==='pedestrian'||w.tags?.landuse==='grass'||w.tags?.leisure==='park'||w.tags?.natural==='grassland'));
 const width=w=>{const tagged=parseFloat(w.tags?.width);return Number.isFinite(tagged)?Math.max(4,Math.min(24,tagged)):w.tags?.name==='College Avenue'?12:w.tags?.name==='Hamilton Street'?10:w.tags?.highway==='residential'?7.2:8;};
 const halfPath=w=>w.tags?.highway==='pedestrian'?2:1.2;
 const clear=(x,z,r=.6)=>local(x,z)&&!blocked(x,z,polys,circles,r)&&
  !restricted.some(w=>inside(x,z,w.points)||w.points.some((a,i)=>segmentDistance(x,z,a,w.points[(i+1)%w.points.length])<r+.2))&&
  !streetSegments.some(q=>segmentDistance(x,z,q.a,q.b)<width(q.way)/2+r+.15)&&
  !drives.some(q=>segmentDistance(x,z,q.a,q.b)<2+r+.2);
 const candidates=[];
 for(const s of pedestrian){
  if(segmentDistance(anchor.x,anchor.z,s.a,s.b)>radius+1)continue;
  const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],length=Math.hypot(dx,dz);if(length<12)continue;
  const tx=dx/length,tz=dz/length,offset=.28;let run=[];
  const finish=()=>{if(run.length){const from=run[0],to=run.at(-1),len=distance(from,to);if(len>=10)candidates.push({from,to,length:len,sourceId:s.way.id,offset,district,score:Math.hypot((from.x+to.x)/2-anchor.x,(from.z+to.z)/2-anchor.z)-Math.min(35,len)*.2});run=[];}};
  for(let d=1.5;d<length-1.5;d+=.4){const x=s.a[0]+tx*d-tz*offset,z=s.a[1]+tz*d+tx*offset;if(clear(x,z)){if(run.length&&!canTraverse(run.at(-1).x,run.at(-1).z,x,z))finish();run.push({x,z});}else finish();}finish();
 }
 candidates.sort((a,b)=>a.score-b.score);
 const routes=[];
 for(const route of candidates){if(routes.length===routeLimit)break;if([...routes,...reservedRoutes].some(r=>r.sourceId===route.sourceId||distance(r.from,route.from)<7))continue;routes.push(route);}
 const people=routes.map((route,i)=>({id:district+'-walker-'+i,district,kind:'walk',route,progress:route.length*(i?.68:.31),direction:i?-1:1,speed:1.03+i*.07,scale:.97+i*.055,look:2+i*2,phase:2.8+i*2,evening:i===0}));
 // Source pedestrian areas / greens or explicitly reserved gathering anchors
 // constrain standing groups; neither a road shoulder nor parking is a lawn.
 const anchors=gatheringAnchors.length?gatheringAnchors:[anchor];let pair=null;
 search:for(const desired of anchors){
  const near=pedestrian.map(q=>({...q,d:segmentDistance(desired.x,desired.z,q.a,q.b)})).filter(q=>q.d<30).sort((a,b)=>a.d-b.d);
  for(const s of near){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],len=Math.hypot(dx,dz);if(len<5)continue;const tx=dx/len,tz=dz/len,t=Math.max(.15,Math.min(.85,((desired.x-s.a[0])*dx+(desired.z-s.a[1])*dz)/len**2));
   for(const side of [1,-1])for(const extra of [1.7,2.5,3.3])for(const along of [0,2,-2,4,-4]){
    const x=s.a[0]+dx*t+tx*along-tz*(halfPath(s.way)+extra)*side,z=s.a[1]+dz*t+tz*along+tx*(halfPath(s.way)+extra)*side;
    const positions=gatheringLimit===1?[{x,z}]:[{x:x-tx*.75,z:z-tz*.75},{x:x+tx*.75,z:z+tz*.75}];
    const surface=positions.map(p=>surfaces.find(w=>inside(p.x,p.z,w.points)));
    if(!positions.every((p,j)=>clear(p.x,p.z,.7)&&reservedPeople.every(q=>q.kind==='walk'||Math.hypot(q.x-p.x,q.z-p.z)>3)&&allPathSegments.every(q=>segmentDistance(p.x,p.z,q.a,q.b)>halfPath(q.way)+.7)&&(requireMappedSurface?surface[j]&&Array.from({length:8},(_,k)=>k*Math.PI/4).every(a=>inside(p.x+Math.cos(a)*.7,p.z+Math.sin(a)*.7,surface[j].points)):(surface[j]||gatheringAnchors.some(a=>Math.hypot(p.x-a.x,p.z-a.z)<3)))))continue;
    pair=positions.map((p,j)=>({...p,yaw:Math.atan2(tx*(j?-1:1),tz*(j?-1:1)),groundY:surface[j]?.tags.highway==='pedestrian'?.11:0}));break search;
   }
  }
 }
 if(pair)for(const [i,p]of pair.entries())people.push({id:district+'-'+gatheringKind+'-'+i,district,kind:gatheringKind,...p,scale:i?.98:1.025,look:i?1:5,phase:1.1+i*2.3});
 return {people,routes,attribution:'Original fictional '+district+' visitors; source-path walkers and clearance-constrained gathering, not live occupancy.'};
}

export function createStudentState(plan){
 return plan.people.map(p=>{
  const route=p.route,yaw=route?Math.atan2((route.to.x-route.from.x)*p.direction,(route.to.z-route.from.z)*p.direction):p.yaw;
  const t=route?p.progress/route.length:0;
  return {...p,x:route?route.from.x+(route.to.x-route.from.x)*t:p.x,z:route?route.from.z+(route.to.z-route.from.z)*t:p.z,yaw,time:p.phase,gait:0,strideWeight:0,waiting:0,moving:false,visible:1};
 });
}

export function stepCampusStudents(states,delta,{player=null,isDay=true,reducedMotion=false}={}){
 const dt=Math.max(0,Math.min(Number.isFinite(delta)?delta:0,.05));
 for(const [index,s]of states.entries()){
  const nearPlayer=player?Math.hypot(s.x-player.x,s.z-player.z):Infinity;
  const visibility=(isDay||index<4||s.evening===true)&&nearPlayer>.65?1:0;
  s.visible+=(visibility-s.visible)*Math.min(1,dt*5);
  s.moving=false;if(!reducedMotion)s.time+=dt;
  if(s.kind!=='walk'||reducedMotion)continue;
  const r=s.route,dx=(r.to.x-r.from.x)/r.length,dz=(r.to.z-r.from.z)/r.length;
  if(s.waiting>0)s.waiting=Math.max(0,s.waiting-dt);
  const nextProgress=Math.max(0,Math.min(r.length,s.progress+s.direction*s.speed*dt));
  const nx=r.from.x+dx*nextProgress,nz=r.from.z+dz*nextProgress;
  const personAhead=states.some(q=>q!==s&&q.visible>.1&&Math.hypot(nx-q.x,nz-q.z)<.9&&((q.x-s.x)*dx+(q.z-s.z)*dz)*s.direction>0);
  const playerAhead=player&&Math.hypot(nx-player.x,nz-player.z)<1.45;
  const desired=Math.atan2(dx*s.direction,dz*s.direction),turn=wrap(desired-s.yaw);
  s.yaw+=Math.max(-dt*2.5,Math.min(dt*2.5,turn));
  if(!s.waiting&&!playerAhead&&!personAhead&&Math.abs(turn)<.12){
   s.progress=nextProgress;s.x=nx;s.z=nz;s.moving=true;s.gait+=dt*s.speed*5.2;
   if(s.progress<=0||s.progress>=r.length){s.direction*=-1;s.waiting=1.3;s.moving=false;}
  }
  s.strideWeight+=(Number(s.moving)-s.strideWeight)*Math.min(1,dt*7);
 }
 return states;
}

// Shapes are shared across all actors. Skin, clothing and hair differences are
// per-instance colors rather than duplicated materials, textures or face assets.
export function createCampusStudents(scene,options={}){
 const plan=planCampusStudents(options),states=createStudentState(plan),group=new THREE.Group();group.name='Fictional campus students';scene.add(group);
 // Long, shallow-ended capsules read as trouser/sleeve fabric. The old short
 // capsules pinched to a point at every knee and elbow like a jointed doll.
 const compact=options.detail<1;
 const geometries={round:new THREE.SphereGeometry(1,compact?8:12,compact?6:8),limb:new THREE.CapsuleGeometry(1,6,compact?2:3,compact?6:10),box:new RoundedBoxGeometry(1,1,1,compact?1:2,.22)};
 const descriptors=[],actorRanges=[],color=new THREE.Color();
 function part(type,id,paint){const d={type,actor:id,color:paint,index:0};descriptors.push(d);return descriptors.length-1;}
 for(const [i,s]of states.entries()){
  const look=looks[s.look],start=descriptors.length;
  // Fixed component order is shared by the animation update below.
  for(const [type,paint]of [
   ['box',look.shirt],['box',look.pants],['round',look.skin],['limb',look.skin],['round',look.hair],
   ['round',look.skin],['round',look.skin],['round','#272b2a'],['round','#272b2a'],['round',look.skin],
   ['box',look.bag],['box',look.bag],['box',look.bag],
   ['limb',look.pants],['limb',look.pants],['limb',look.pants],['limb',look.pants],['box','#3b3e3a'],['box','#3b3e3a'],
   ['limb',look.shirt],['limb',look.shirt],['limb',look.shirt],['limb',look.shirt],['round',look.skin],['round',look.skin],
   ['box','#d5c7a4'],['box',look.bag],['round',look.hair],['round',look.bag],
   ['box',new THREE.Color(look.shirt).multiplyScalar(.84)],['round',look.shirt],['box','#c8c3ac'],['box','#c8c3ac'],
   ['round',look.hair],['round',look.hair],['round',new THREE.Color(look.shirt).multiplyScalar(.70)]
  ])part(type,i,paint);
  actorRanges.push({start,count:descriptors.length-start});
 }
 const batches={};
 for(const [type,geometry]of Object.entries(geometries)){
  const selected=descriptors.filter(d=>d.type===type),material=new THREE.MeshStandardMaterial({roughness:.88,transparent:true,alphaTest:.02});
  geometry.setAttribute('instanceTailor',new THREE.InstancedBufferAttribute(new Float32Array(selected.map(d=>d===descriptors[actorRanges[d.actor].start]?1:0)),1));
  geometry.setAttribute('instanceFade',new THREE.InstancedBufferAttribute(new Float32Array(selected.length).fill(1),1).setUsage(THREE.DynamicDrawUsage));
  material.onBeforeCompile=shader=>{shader.vertexShader='attribute float instanceTailor; attribute float instanceFade; varying float vStudentFade;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x*=mix(1.,mix(.86,1.,smoothstep(-.28,.26,position.y)),instanceTailor);\nvStudentFade=instanceFade;');shader.fragmentShader='varying float vStudentFade;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>','diffuseColor.a*=vStudentFade;\n#include <alphatest_fragment>');};material.customProgramCacheKey=()=>'ambient-student-tailored-2';
  const mesh=new THREE.InstancedMesh(geometry,material,selected.length);mesh.name='Student '+type+' forms';mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  selected.forEach((d,i)=>{d.index=i;mesh.setColorAt(i,color.set(d.color));});group.add(mesh);batches[type]=mesh;
 }
 const shadowMaterial=new THREE.MeshBasicMaterial({color:'#384032',transparent:true,opacity:.24,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 shadowMaterial.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vStudentUv;');shader.vertexShader='varying vec2 vStudentUv;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvStudentUv=uv;');shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=1.-smoothstep(.05,.5,length(vStudentUv-.5));\n#include <opaque_fragment>');};
 shadowMaterial.customProgramCacheKey=()=>'student-soft-contact-1';
 const shadowGeometry=new THREE.PlaneGeometry(1,1);shadowGeometry.rotateX(-Math.PI/2);
 const shadows=new THREE.InstancedMesh(shadowGeometry,shadowMaterial,states.length);shadows.name='Student soft contact shadows';shadows.frustumCulled=false;shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(shadows);
 const dummy=new THREE.Object3D(),a=new THREE.Vector3(),b=new THREE.Vector3(),direction=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),rotation=new THREE.Quaternion(),yawQ=new THREE.Quaternion(),headQ=new THREE.Quaternion(),bodyQ=new THREE.Quaternion(),posedQ=new THREE.Quaternion(),headPoint=new THREE.Vector3(),poseEuler=new THREE.Euler();
 const headParts=new Set([2,4,5,6,7,8,9,27,33,34]);
 let reduced=false;
 function paintActor(s,i){
  const base=actorRanges[i].start,standing=s.kind!=='sit',bodyY=standing?0:-.6,groundY=(s.groundY??(s.kind==='walk'?.12:0))+(options.heightAt?.(s.x,s.z)||0);
  const breathe=reduced?0:Math.sin(s.time*.85),stride=s.strideWeight||0,bob=stride*Math.abs(Math.sin(s.gait))*.012;
  // Deliberately quiet asymmetry: weight rests on one leg, the listening head
  // turns slightly, and a moving actor eases back to a relaxed stance.
  const restWeight=(1-stride)*(s.look%2?1:-1),hipX=restWeight*.018;
  const scale=s.scale*(s.visible>.01?1:0),cos=Math.cos(s.yaw),sin=Math.sin(s.yaw);
  yawQ.setFromAxisAngle(up,s.yaw);
  const reading=s.kind==='read'||s.kind==='sit',headTilt=reading?.12:.015+breathe*.014;
  headQ.setFromEuler(poseEuler.set(headTilt,reduced?0:Math.sin(s.time*.37+s.phase)*.055,restWeight*.025));
  bodyQ.setFromEuler(poseEuler.set(reading?.035:0,0,-restWeight*.035));bodyQ.premultiply(yawQ);
  function write(n,x,y,z,sx,sy,sz,q=null){
   const d=descriptors[base+n];let orientation=q||yawQ;
   if(headParts.has(n)){
    headPoint.set(x,y-1.57,z-.015).applyQuaternion(headQ);x=headPoint.x+hipX;y=headPoint.y+1.57;z=headPoint.z+.015;
    posedQ.copy(yawQ).multiply(headQ);orientation=posedQ;
   }
   if(!standing&&!(n>=13&&n<=18)&&n!==31&&n!==32)y-=.11;
   dummy.position.set(s.x+(x*cos+z*sin)*s.scale,groundY+(y+bodyY+bob)*s.scale,s.z+(-x*sin+z*cos)*s.scale);
   dummy.quaternion.copy(orientation);dummy.scale.set(sx*scale,sy*scale,sz*scale);dummy.updateMatrix();batches[d.type].setMatrixAt(d.index,dummy.matrix);
   batches[d.type].geometry.attributes.instanceFade.setX(d.index,s.visible);
  }
  function limb(n,p,q,r){a.set(...p);b.set(...q);direction.copy(b).sub(a);const length=direction.length();rotation.setFromUnitVectors(up,direction.normalize());rotation.premultiply(yawQ);a.add(b).multiplyScalar(.5);write(n,a.x,a.y,a.z,r,(length+.10)/8,r,rotation);}
  const torsoWidth=.38+(s.look%3)*.018,hood=s.look%3===0;
  write(0,hipX,1.15,breathe*.003,torsoWidth,.50,.245,bodyQ);write(1,hipX,.855,0,.30,.20,.235,bodyQ);
  write(2,0,1.57,.015,.123,.152,.115);write(3,hipX,1.405,.01,.048,.017,.048);
  // Hair is an overlapping crown, swept fringe and side volume rather than a
  // flat helmet. Keep faces small and simple at actual walking distance.
  write(4,-.006,1.669,-.018,.13,.087,.122);
  write(5,-.122,1.56,.002,.024,.037,.022);write(6,.122,1.56,.002,.024,.037,.022);
  write(7,-.042,1.589,.119,.009,.011,.006);write(8,.042,1.589,.119,.009,.011,.006);write(9,0,1.548,.125,.017,.024,.022);
  const backpack=s.kind==='walk'||s.look%2===0;
  write(10,hipX,1.12,-.18,backpack?.29:0,.35,.145,bodyQ);write(11,-.115+hipX,1.21,.132,backpack?.027:0,.30,.02,bodyQ);write(12,.115+hipX,1.21,.132,backpack?.027:0,.30,.02,bodyQ);
  const swing=Math.sin(s.gait)*.205*stride;
  for(const side of [-1,1]){
   const j=side<0?0:1,x=side*.095,step=swing*side;
   if(standing){
    const lift=Math.max(0,Math.sin(s.gait+(j?Math.PI:0)))*.055*stride;
    const ankleX=x+restWeight*(side===1?.025:-.01),ankleZ=step+(1-stride)*(side===1?.035:-.035);
    limb(13+j,[x+hipX,.85,0],[x+hipX*.5,.47,step*.55+.018],.074);
    limb(15+j,[x+hipX*.5,.47,step*.55+.018],[ankleX,.115+lift,ankleZ],.062);
    write(17+j,ankleX,.065+lift,ankleZ+.06,.132,.087,.235);write(31+j,ankleX,.027+lift,ankleZ+.065,.135,.026,.24);
   }else {
    // A folded, relaxed seat: one knee is higher and the ankles do not form a
    // perfectly mirrored pair. Feet remain on the lawn under the lower torso.
    const knee=[side*(j?.25:.21),j?.78:.72,j?.25:.29],ankle=[-side*.105,.66,j?.46:.40];
    limb(13+j,[x,.74,0],knee,.078);limb(15+j,knee,ankle,.062);
    write(17+j,ankle[0],.655,ankle[2]+.035,.135,.085,.22);write(31+j,ankle[0],.62,ankle[2]+.035,.138,.024,.225);
   }
   let elbow=[side*.245+hipX,1.07,-step*.52],hand=[side*.23+hipX,.89,-step*.86+.025];
   if(reading){elbow=[side*.23+hipX,1.075,.14];hand=[side*.095+hipX,1.04,.30];}
   else if(s.kind==='chat'&&side===1){elbow=[.27+hipX,1.095,.08];hand=[.23+hipX,1.16+(reduced?0:Math.sin(s.time*.9)*.022),.21];}
   limb(19+j,[side*.19+hipX,1.33,0],elbow,.068);limb(21+j,elbow,hand,.049);write(23+j,...hand,.043,.059,.035);
  }
  write(25,hipX,1.025,.32,reading?.25:0,.03,.20);write(26,hipX,1.003,.32,reading?.26:0,.012,.21);
  write(27,.025,1.57,-.15,s.look%3===1?.075:0,.12,.08);
  write(28,hipX,1.035,-.255,backpack?.106:0,.075,.025,bodyQ);
  write(29,hipX,.933,.003,torsoWidth*.88,.036,.24,bodyQ);
  write(30,hipX,1.36,-.065,hood?.125:0,.058,.105,bodyQ);
  write(33,-.055,1.66,.066,.080,.054,.065);write(34,.092,1.627,-.024,.038,s.look%3===2?.09:.065,.083);
  write(35,hipX,1.397,-.052,hood?.078:0,.014,.064,bodyQ);
  dummy.position.set(s.x,groundY+.018,s.z);dummy.quaternion.identity();dummy.scale.set((standing?.85:1.1)*s.visible,1,(standing?.65:1)*s.visible);dummy.updateMatrix();shadows.setMatrixAt(i,dummy.matrix);
 }
 const stats={students:states.length,districts:Object.fromEntries([...new Set(states.map(s=>s.district||'mall'))].map(d=>[d,states.filter(s=>(s.district||'mall')===d).length])),studentCenter:states.filter(s=>s.district==='studentcenter').length,library:states.filter(s=>s.district==='library').length,walkers:states.filter(s=>s.kind==='walk').length,resting:states.filter(s=>s.kind!=='walk').length,batches:group.children.length,fictional:true,source:plan.attribution};
 const poseElapsed=new Float32Array(states.length),lastVisibility=new Float32Array(states.length).fill(-1);
 function render(dt=0,context={},force=false){
  let dirty=false;
  states.forEach((s,i)=>{
   poseElapsed[i]+=Math.max(0,Math.min(dt,.05));
   const distance=context.player?Math.hypot(s.x-context.player.x,s.z-context.player.z):0;
   // Keep all actors present. Only pose refresh frequency changes at distance;
   // route state and yielding remain continuous, without visibility popping.
   const interval=compact?(distance<75?1/20:distance<160?1/12:1/6):(distance<75?0:distance<160?1/20:1/10);
   if(!force&&poseElapsed[i]<interval&&Math.abs(lastVisibility[i]-s.visible)<.02)return;
   paintActor(s,i);poseElapsed[i]=0;lastVisibility[i]=s.visible;dirty=true;
  });
  if(dirty){for(const mesh of Object.values(batches)){mesh.instanceMatrix.needsUpdate=true;mesh.geometry.attributes.instanceFade.needsUpdate=true;}shadows.instanceMatrix.needsUpdate=true;}
 }
 render(0,{},true);
 return {stats,update(dt,context={}){const motionChanged=reduced!==(context.reducedMotion===true);reduced=context.reducedMotion===true;stepCampusStudents(states,dt,context);render(dt,context,motionChanged);},diagnostics:()=>({stats,people:states.map(s=>({id:s.id,kind:s.kind,x:s.x,z:s.z,yaw:s.yaw,progress:s.progress,moving:s.moving,visible:s.visible})),routes:plan.routes}),dispose(){scene.remove(group);for(const mesh of group.children){mesh.geometry.dispose();mesh.material.dispose();}}};
}
