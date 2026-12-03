import * as THREE from 'three';
import {inside,segmentDistance} from './physics.js';
import {streetWidth} from './city-streets.js';
import {mallPlantGeometry} from './mall-garden.js';

// Authored Gym–Library public-space study. Mapped walks and building outlines
// stay unchanged; furniture, maintained beds and species are interpretations.
const local=(p,u,v)=>[p.x+Math.cos(p.rotation)*u+Math.sin(p.rotation)*v,p.z-Math.sin(p.rotation)*u+Math.cos(p.rotation)*v];
const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const inStretch=(x,z)=>x>-550&&x<-295&&z>-675&&z<-394&&Math.hypot(x+355,z+335)>93;
const extent=p=>({minX:Math.min(...p.map(q=>q[0])),maxX:Math.max(...p.map(q=>q[0])),minZ:Math.min(...p.map(q=>q[1])),maxZ:Math.max(...p.map(q=>q[1]))});
const near=(x,z,b,r)=>x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r;
const polyDistance=(x,z,p)=>Math.min(...p.map((a,i)=>segmentDistance(x,z,a,p[(i+1)%p.length])));
const segments=ways=>ways.flatMap(way=>way.points.slice(1).map((b,i)=>({a:way.points[i],b,way,bounds:extent([way.points[i],b])})));

export function planLibraryWalk({ways,buildings,roads,paths,places={},obstacles=[],exclude=()=>false}){
 const relevant=w=>{const b=extent(w.points);return b.maxX>-580&&b.minX<-265&&b.maxZ>-705&&b.minZ<-365;};
 const localWays=ways.filter(relevant),walking=segments(paths.filter(w=>relevant(w)&&w.tags.area!=='yes'));
 const streets=segments(roads.filter(relevant)),drives=segments(localWays.filter(w=>w.tags.highway==='service'));
 const blockers=[...buildings.filter(relevant),...localWays.filter(w=>w.points.length>3&&(w.tags.amenity==='parking'||w.tags.parking||['pitch','track','playground','swimming_pool'].includes(w.tags.leisure)||w.tags.landuse==='construction'||w.tags.natural==='water'||w.tags.area==='yes'&&w.tags.highway))].map(w=>({...w,bounds:extent(w.points)}));
 const greens=localWays.filter(w=>w.points.length>3&&(['grass','meadow','village_green'].includes(w.tags.landuse)||['garden','park'].includes(w.tags.leisure))).map(w=>({...w,bounds:extent(w.points)}));
 const reserved=[...obstacles],pockets=[],beds=[],plants=[];
 const inVerge=(x,z)=>greens.some(g=>near(x,z,g.bounds,0)&&inside(x,z,g.points))||x>-545&&x<-285&&z>-690&&z<-430&&walking.some(s=>near(x,z,s.bounds,7)&&segmentDistance(x,z,s.a,s.b)<7);
 const entranceView=(x,z)=>['gym','library'].some(id=>{const p=places[id];if(!p)return false;const dx=x-p.x,dz=z-p.z,forward=-dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw);return forward>0&&forward<32&&Math.abs(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))<3.3;});
 function clear(x,z,r=.1,{allowWalk=false}={}){
  if(!inStretch(x,z)||exclude(x,z)||entranceView(x,z)||!inVerge(x,z))return false;
  if(Object.values(places).some(p=>Math.hypot(x-p.x,z-p.z)<4.5+r))return false;
  if(blockers.some(b=>near(x,z,b.bounds,r+.55)&&(inside(x,z,b.points)||polyDistance(x,z,b.points)<r+.55)))return false;
  if(!allowWalk&&walking.some(s=>near(x,z,s.bounds,r+2.5)&&segmentDistance(x,z,s.a,s.b)<(s.way.tags.highway==='pedestrian'?2:1.2)+.22+r))return false;
  if(streets.some(s=>near(x,z,s.bounds,15+r)&&segmentDistance(x,z,s.a,s.b)<streetWidth(s.way)/2+1.1+r)||drives.some(s=>near(x,z,s.bounds,3+r)&&segmentDistance(x,z,s.a,s.b)<2.7+r))return false;
  return !reserved.some(p=>Math.hypot(x-p.x,z-p.z)<(p.r??p.radius??.4)+.25+r);
 }
 function footprintClear(p,w,d){for(let u=-w/2;u<=w/2+.01;u+=w/8)for(let v=-d/2;v<=d/2+.01;v+=d/5)if(!clear(...local(p,u,v),.15))return false;return true;}
 const candidates=[];
 for(const s of walking){
  if(s.way.tags.highway==='steps'||s.way.tags.covered||s.way.tags.tunnel||s.way.tags.footway==='crossing')continue;
  const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],len=Math.hypot(dx,dz);if(len<8)continue;
  for(let d=4;d<len-3;d+=5.6)for(const side of [-1,1]){
   const half=s.way.tags.highway==='pedestrian'?2:1.2,offset=half+2.2;
   const x=s.a[0]+dx*d/len-dz/len*side*offset,z=s.a[1]+dz*d/len+dx/len*side*offset;
   if(!inStretch(x,z))continue;
   candidates.push({x,z,rotation:Math.atan2(-dz,dx)+(side<0?Math.PI:0),sourcePathId:s.way.id,half,offset,pathX:s.a[0]+dx*d/len,pathZ:s.a[1]+dz*d/len,rank:Math.min(Math.hypot(x+425,z+455),Math.hypot(x+475,z+545))+hash(s.way.id+d)*18});
  }
 }
 candidates.sort((a,b)=>a.rank-b.rank);
 // Rutgers confirms red pickup lockers outside Alexander's entrance (2025),
 // but not their exact coordinates. Only an eligible near-entrance side pocket
 // may stand in for them; never put a generic locker bank far down the walk.
 // Reviewed doorway is the recessed return at the colonnade end, not edge1.
 const library=buildings.find(b=>b.id===251381216),front=library?.points.slice(8,10);
 if(front){const locker=candidates.filter(p=>segmentDistance(p.x,p.z,...front)<10&&Math.min(...front.map(q=>Math.hypot(p.x-q[0],p.z-q[1])))<12).sort((a,b)=>segmentDistance(a.x,a.z,...front)-segmentDistance(b.x,b.z,...front)).find(p=>footprintClear(p,3.3,2.1));if(locker){locker.kind='locker';candidates.splice(candidates.indexOf(locker),1);candidates.unshift(locker);}}
 for(const p of candidates){
  if(pockets.length>=3)break;if(pockets.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<37)||!footprintClear(p,3.3,2.1))continue;
  // A short tongue joins the apron to the source path instead of leaving an
  // isolated stone rectangle in the lawn. It carries no blocking furniture.
  const tongueLength=p.offset-p.half-1.05+.1,tongueCenter=local(p,0,-1.05-tongueLength/2),tongue={x:tongueCenter[0],z:tongueCenter[1],rotation:p.rotation};let connection=true;
  for(const u of [-.6,0,.6])for(const v of [-tongueLength/2,0,tongueLength/2])if(!clear(...local(tongue,u,v),.05,{allowWalk:true}))connection=false;
  if(!connection)continue;
  const pocket={...p,kind:p.kind==='locker'?'locker':pockets.length===2?'reading':'bench',tongue:{...tongue,length:tongueLength}};pockets.push(pocket);
  for(const u of [-1,0,1]){const q=local(p,u,0);reserved.push({x:q[0],z:q[1],r:1.15});}
 }
 // Different lengths, breaks and offsets keep the low planted edge from
 // reading as a repeated hedge. Heights stay below the building sightlines.
 for(const p of candidates){
  if(beds.length>=10)break;if(beds.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<12))continue;
  const long=2.4+hash(p.x)*1.1,wide=.72+hash(p.z)*.18,q=local(p,0,.7),bed={...p,x:q[0],z:q[1]};
  if(!footprintClear(bed,long*2,wide*2))continue;
  const points=[];for(let i=0;i<24;i++){const a=i*Math.PI/12,scallop=.88+hash(i+p.x)*.12;points.push(local(bed,Math.cos(a)*long*scallop,Math.sin(a)*wide*scallop));}
  const first=plants.length;
  for(let i=0;i<34;i++){
   const u=(hash(p.x+i*3)*2-1)*long*.78,v=(hash(p.z+i*7)*2-1)*wide*.55,[x,z]=local(bed,u,v);
   const kind=i%7===0?'shrub':i%4===0?'fern':i%3===0?'sedge':'hosta',scale=kind==='shrub'?.6+hash(i)*.14:.62+hash(i+p.z)*.20,radius=(kind==='shrub'?.86:kind==='fern'?.57:kind==='hosta'?.62:.43)*scale;
   if(!clear(x,z,radius)||plants.some(q=>Math.hypot(x-q.x,z-q.z)<(q.radius+radius)*.7))continue;
   if(Array.from({length:8},(_,j)=>[x+Math.cos(j*Math.PI/4)*radius,z+Math.sin(j*Math.PI/4)*radius]).some(q=>!inVerge(...q)))continue;
   plants.push({x,z,kind,scale,radius,rotation:hash(i+p.x)*Math.PI*2,tint:.91+hash(i+p.z)*.15});
  }
  if(plants.length-first<5){plants.length=first;continue;}
  beds.push({...bed,points});for(let i=first;i<plants.length;i++)reserved.push({...plants[i],r:plants[i].radius});
 }
 return {pockets,beds,plants,gatheringAnchors:pockets.filter(p=>p.kind!=='locker').map(p=>({x:p.x,z:p.z})),source:'Original Gym–Alexander Library reading/seating and low planting composition along mapped paths. Mapped greens and the previously documented library-walk-verges eligibility zone constrain placement; furniture, bed shapes, species and dimensions are interpreted, not surveyed.'};
}

export function addLibraryWalk(scene,plan,{add,box,polygon,mat,circles}){
 const block=(p,u,y,v,w,h,d,c)=>{const q=local(p,u,v);box(q[0],y,q[1],w,h,d,c,p.rotation);};
 const tube=(p,pts,r,c)=>{const curve=new THREE.CatmullRomCurve3(pts.map(([u,y,v])=>{const q=local(p,u,v);return new THREE.Vector3(q[0],y,q[1]);}));add(new THREE.TubeGeometry(curve,14,r,6,false),c);};
 for(const p of plan.pockets){
  for(let i=0;i<6;i++)for(let j=0;j<4;j++)block(p,(i-2.5)*.55,.105,(j-1.5)*.525,.53,.035,.505,(i+j)%4?'@mallWalkBlue0':'@mallWalkBlue1');
  block(p.tongue,0,.116,0,1.2,.025,p.tongue.length,'@mallWalkPad');
  if(p.kind==='locker'){
   // Original simple locker geometry, not a traced vendor asset or exact unit.
   block(p,0,1.1,.16,2.3,1.95,.62,'#8e3841');block(p,0,2.1,.16,2.4,.08,.7,'#a34a4a');block(p,0,.16,.16,2.15,.09,.56,'@campusIron');
   for(let col=0;col<4;col++)for(let row=0;row<4;row++){const u=(col-1.5)*.54,y=.39+row*.44;block(p,u,y,-.164,.50,.40,.025,'#a4484c');block(p,u+.17,y,-.19,.035,.11,.035,'#d4c3a8');}
   for(const u of [-.8,0,.8]){const q=local(p,u,.16);circles.push({x:q[0],z:q[1],r:.47,kind:'library-pickup-locker'});}
  }else if(p.kind==='bench'){
   for(let i=0;i<7;i++)block(p,0,.51,-.29+i*.09,2.1,.06,.072,'@campusWood');
   for(let i=0;i<5;i++)block(p,0,.76+i*.09,.34+i*.025,2.1,.07,.055,'@campusWood');
   for(const side of [-1,1]){block(p,side*.77,.30,0,.075,.46,.53,'@campusIron');tube(p,[[side*.99,.52,-.25],[side*.99,.74,-.24],[side*.99,.78,.19],[side*.99,.69,.4]],.032,'@campusIron');}
   block(p,0,.44,0,1.7,.055,.08,'@campusIron');circles.push({x:p.x,z:p.z,r:1.16,kind:'library-walk-seat'});
  }else{
   const top=new THREE.CylinderGeometry(.49,.49,.065,28);top.translate(p.x,.76,p.z);add(top,'@campusWood');block(p,0,.43,0,.07,.61,.07,'@campusIron');block(p,0,.12,0,.65,.05,.65,'@campusIron');circles.push({x:p.x,z:p.z,r:.52,kind:'library-reading-table'});
   for(const u of [-1,1]){const [x,z]=local(p,u,0),seat=new THREE.CylinderGeometry(.25,.25,.065,20);seat.translate(x,.50,z);add(seat,'@campusWood');block(p,u,.30,0,.075,.34,.075,'@campusIron');circles.push({x,z,r:.3,kind:'library-reading-stool'});}
   block(p,-.10,.808,.04,.27,.035,.20,'#987450');block(p,-.10,.832,.04,.24,.018,.18,'#dfd4b8');block(p,-.10,.847,.04,.26,.014,.19,'#6e8074');
  }
 }
 for(const bed of plan.beds){const vertices=[],uv=[],opacity=[],n=bed.points.length,inner=bed.points.map(q=>[bed.x+(q[0]-bed.x)*.74,bed.z+(q[1]-bed.z)*.74]);
  const tri=(points,alpha)=>points.forEach((q,i)=>{vertices.push(q[0],.021,q[1]);uv.push(...q);opacity.push(alpha[i]);});
  const winding=bed.points.reduce((s,a,i)=>{const b=bed.points[(i+1)%n];return s+a[0]*b[1]-b[0]*a[1];},0);
  for(let i=0;i<n;i++){const j=(i+1)%n,a=winding>0?j:i,b=winding>0?i:j;tri([[bed.x,bed.z],inner[a],inner[b]],[1,1,1]);tri([inner[a],bed.points[a],bed.points[b]],[1,0,0]);tri([inner[a],bed.points[b],inner[b]],[1,0,1]);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('gardenOpacity',new THREE.Float32BufferAttribute(opacity,1));g.computeVertexNormals();add(g,'@campusMulch');
 }
 const dummy=new THREE.Object3D(),color=new THREE.Color();
 for(const kind of ['shrub','hosta','sedge','fern']){const items=plan.plants.filter(p=>p.kind===kind);if(!items.length)continue;
  const mesh=new THREE.InstancedMesh(mallPlantGeometry(kind),new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1}),items.length);mesh.name='Library walk '+kind+' groups';
  items.forEach((p,i)=>{dummy.position.set(p.x,.025,p.z);dummy.rotation.set(0,p.rotation,0);dummy.scale.setScalar(p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color.set('#dce4cc').multiplyScalar(p.tint));});mesh.castShadow=kind==='shrub';mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
 }
 return {seatingPockets:plan.pockets.filter(p=>p.kind!=='locker').length,lockerBanks:plan.pockets.filter(p=>p.kind==='locker').length,readingTables:plan.pockets.filter(p=>p.kind==='reading').length,beds:plan.beds.length,plants:plan.plants.length,source:plan.source};
}
