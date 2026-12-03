import * as THREE from 'three';
import {inside,segmentDistance,BOUNDS} from './physics.js';
import {mallPlantGeometry} from './mall-garden.js';

// The Mall's original plant language extended along the rest of College Avenue.
// Locations are compositions constrained by mapped greens and paths, plus the
// already documented Library/Student Center verge zones; not a planting survey.
export const CAMPUS_GARDEN_DISTRICTS=[
 {id:'queens',x:125,z:115,radius:165,limit:18,tint:'#f0e6ca'},
 {id:'honors',x:18,z:-290,radius:125,limit:15,tint:'#e2ead2'},
 {id:'avenue',x:-285,z:-340,radius:170,limit:20,tint:'#e6e9ca'},
 {id:'library',x:-420,z:-560,radius:180,limit:23,tint:'#d8e5cd'}
];
const pilot=(x,z)=>x>-48&&x<90&&z>-175&&z<30;
const random=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const extent=points=>({minX:Math.min(...points.map(p=>p[0])),maxX:Math.max(...points.map(p=>p[0])),minZ:Math.min(...points.map(p=>p[1])),maxZ:Math.max(...points.map(p=>p[1]))});
const nearby=(x,z,b,r)=>x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r;
function index(items,padding=0){
 const cells=new Map();for(const item of items){const b=item.bounds;for(let x=Math.floor((b.minX-padding)/32);x<=Math.floor((b.maxX+padding)/32);x++)for(let z=Math.floor((b.minZ-padding)/32);z<=Math.floor((b.maxZ+padding)/32);z++){const key=x+','+z;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(item);}}
 return(x,z)=>cells.get(Math.floor(x/32)+','+Math.floor(z/32))||[];
}
export function planCampusDistricts({landscape,ways,buildings,roads,paths,places={},obstacles=[],exclude=()=>false,bounds=BOUNDS}){
 const rand=random(84215),beds=[],plants=[],counts=Object.fromEntries(CAMPUS_GARDEN_DISTRICTS.map(d=>[d.id,0]));
 const greens=landscape.greens.map(g=>({...g,bounds:g.bounds||extent(g.points)})),zones=landscape.authoredZones||[];
 const buildingsAt=index(buildings.map(b=>({points:b.points,bounds:extent(b.points)})),4);
 const restrictedAt=index(ways.filter(w=>w.points.length>2&&(w.tags.amenity==='parking'||w.tags.parking||['pitch','track','playground','swimming_pool'].includes(w.tags.leisure)||w.tags.landuse==='construction'||w.tags.natural==='water'||w.tags.area==='yes'&&w.tags.highway)).map(w=>({points:w.points,bounds:extent(w.points)})),3);
 const segments=list=>list.flatMap(w=>w.points.slice(1).map((b,i)=>({a:w.points[i],b,way:w,bounds:extent([w.points[i],b])})));
 const pedestrian=segments(paths.filter(w=>w.tags.area!=='yes')),pathAt=index(pedestrian,10),roadAt=index(segments(roads),14),driveAt=index(segments(ways.filter(w=>w.tags.highway==='service')),5);
 const district=(x,z)=>CAMPUS_GARDEN_DISTRICTS.map(d=>({d,r:Math.hypot(x-d.x,z-d.z)})).filter(q=>q.r<q.d.radius).sort((a,b)=>a.r-b.r)[0]?.d;
 const greenAt=(x,z)=>greens.find(g=>nearby(x,z,g.bounds,0)&&inside(x,z,g.points));
 const eligible=(x,z)=>{const green=greenAt(x,z);if(green)return {sourceGreenId:green.id,source:'Authored planting within mapped green'};const zone=zones.find(g=>inside(x,z,g.points));if(zone&&pathAt(x,z).some(s=>segmentDistance(x,z,s.a,s.b)<7))return {sourceZone:zone.id,source:'Authored planted verge beside mapped path; not mapped lawn'};return null;};
 const reserved=[...obstacles,...landscape.circles,...(landscape.benches||[]).map(p=>({...p,r:1.6})),...(landscape.lamps||[]).map(p=>({...p,r:.5}))];
 const existingBeds=landscape.beds||[];
 function clear(x,z,r=.1){
  if(pilot(x,z)||exclude(x,z)||x<bounds.minX+3+r||x>bounds.maxX-3-r||z<bounds.minZ+3+r||z>bounds.maxZ-3-r||!eligible(x,z))return false;
  if(Object.values(places).some(p=>Math.hypot(x-p.x,z-p.z)<4+r))return false;
  for(const item of [...buildingsAt(x,z),...restrictedAt(x,z)])if(nearby(x,z,item.bounds,.55+r)&&(inside(x,z,item.points)||item.points.some((a,i)=>segmentDistance(x,z,a,item.points[(i+1)%item.points.length])<.55+r)))return false;
  if(pathAt(x,z).some(s=>segmentDistance(x,z,s.a,s.b)<(s.way.tags.highway==='pedestrian'?2:1.2)+.45+r))return false;
  if(roadAt(x,z).some(s=>segmentDistance(x,z,s.a,s.b)<(s.way.tags.name==='College Avenue'?8.4:s.way.tags.name==='Hamilton Street'?7.4:6.4)+r))return false;
  if(driveAt(x,z).some(s=>segmentDistance(x,z,s.a,s.b)<2.8+r))return false;
  if(reserved.some(p=>Math.hypot(x-p.x,z-p.z)<(p.r||.32)+.25+r)||existingBeds.some(p=>Math.hypot(x-p.x,z-p.z)<3.8+r))return false;
  return true;
 }
 const pools=Object.fromEntries(CAMPUS_GARDEN_DISTRICTS.map(d=>[d.id,[]]));
 for(const s of pedestrian){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],length=Math.hypot(dx,dz);if(length<9)continue;
  for(let along=5+rand()*5;along<length-3;along+=17+rand()*10)for(const side of [-1,1]){
   const tx=dx/length,tz=dz/length,offset=(s.way.tags.highway==='pedestrian'?5.2:4.1)+rand()*1.25,x=s.a[0]+tx*along-tz*side*offset,z=s.a[1]+tz*along+tx*side*offset,d=district(x,z);
   if(!d||!clear(x,z,.2))continue;pools[d.id].push({x,z,tx,tz,side,sourcePathId:s.way.id,rank:Math.hypot(x-d.x,z-d.z)+rand()*24});
  }
 }
 for(const d of CAMPUS_GARDEN_DISTRICTS){
  pools[d.id].sort((a,b)=>a.rank-b.rank);
  for(const p of pools[d.id]){if(counts[d.id]>=d.limit)break;if(beds.some(b=>Math.hypot(p.x-b.x,p.z-b.z)<13))continue;
   const long=2.4+rand()*1.1,wide=.9+rand()*.32,points=[];
   for(let i=0;i<16;i++){const a=i*Math.PI/8,shape=.91+rand()*.09,u=Math.cos(a)*long*shape,v=Math.sin(a)*wide*shape;points.push([p.x+p.tx*u-p.tz*v,p.z+p.tz*u+p.tx*v]);}
   if(!points.every(q=>clear(q[0],q[1],.16)))continue;
   const source=eligible(p.x,p.z),bed={x:p.x,z:p.z,points,district:d.id,...source,sourcePathId:p.sourcePathId};
   const first=plants.length;
   // A low woody back row and a looser broad-leaf front, broken into groups.
   for(let i=0;i<18;i++){
    const kind=i<4?'shrub':i%4===0?'fern':i%3===0?'sedge':'hosta',scale=kind==='shrub'?.72+rand()*.20:.68+rand()*.23;
    const u=(rand()*2-1)*long*.78,v=(kind==='shrub'?p.side*.28:(rand()-.5)*.9),x=p.x+p.tx*u-p.tz*v,z=p.z+p.tz*u+p.tx*v,r=(kind==='shrub'?.86:kind==='hosta'?.62:kind==='fern'?.57:.43)*scale;
    if(!clear(x,z,r)||Array.from({length:8},(_,j)=>[x+Math.cos(j*Math.PI/4)*r,z+Math.sin(j*Math.PI/4)*r]).some(q=>!eligible(q[0],q[1]))||plants.some(q=>Math.hypot(x-q.x,z-q.z)<(q.radius+r)*.66))continue;
    plants.push({x,z,kind,scale,radius:r,rotation:rand()*Math.PI*2,tint:.88+rand()*.16,district:d.id,...source});
   }
   if(plants.length-first<5){plants.length=first;continue;}beds.push(bed);counts[d.id]++;
  }
 }
 return {beds,plants,counts,attribution:'Original storybook district planting, constrained by mapped greens, source paths and already documented pedestrian-verge eligibility zones; species, exact placement and maintained beds are authored, not surveyed.'};
}

export function addCampusDistricts(scene,plan,{add,mat}){
 const group=new THREE.Group();group.name='College Avenue connected district gardens';scene.add(group);
 // Reuse the same feathered mulch material as existing campus beds.
 for(const bed of plan.beds){const positions=[],uv=[],opacity=[],n=bed.points.length,inner=bed.points.map(p=>[bed.x+(p[0]-bed.x)*.74,bed.z+(p[1]-bed.z)*.74]);
  const winding=bed.points.reduce((sum,a,i)=>{const b=bed.points[(i+1)%n];return sum+a[0]*b[1]-b[0]*a[1];},0);
  const tri=(points,alphas)=>points.forEach((p,i)=>{positions.push(p[0],.018,p[1]);uv.push(p[0],p[1]);opacity.push(alphas[i]);});
  for(let i=0;i<n;i++){const j=(i+1)%n,a=winding>0?j:i,b=winding>0?i:j;tri([[bed.x,bed.z],inner[a],inner[b]],[1,1,1]);tri([inner[a],bed.points[a],bed.points[b]],[1,0,0]);tri([inner[a],bed.points[b],inner[b]],[1,0,1]);}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setAttribute('gardenOpacity',new THREE.Float32BufferAttribute(opacity,1));geometry.computeVertexNormals();add(geometry,'@campusMulch');
 }
 const dummy=new THREE.Object3D(),tint=new THREE.Color();
 for(const kind of ['shrub','hosta','fern','sedge']){const plants=plan.plants.filter(p=>p.kind===kind);if(!plants.length)continue;
  const mesh=new THREE.InstancedMesh(mallPlantGeometry(kind),new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1}),plants.length);mesh.name='College Avenue district '+kind;
  plants.forEach((p,i)=>{dummy.position.set(p.x,.025,p.z);dummy.rotation.set(0,p.rotation,0);dummy.scale.setScalar(p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);tint.set(CAMPUS_GARDEN_DISTRICTS.find(d=>d.id===p.district).tint).multiplyScalar(p.tint);mesh.setColorAt(i,tint);});mesh.castShadow=kind==='shrub';mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
 }
 return {beds:plan.beds.length,plants:plan.plants.length,districts:plan.counts,batches:group.children.length};
}
