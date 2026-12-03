import * as THREE from 'three';
import {inside,segmentDistance} from './physics.js';
import {mallPlantGeometry} from './mall-garden.js';
import {streetWidth} from './city-streets.js';

// Small original public-space compositions around source building 251382259.
// Paths/crossings come from OSM; furniture, planter beds and planting are
// authored interpretations, not a Rutgers landscape or street-fixture survey.
const CENTER={x:-355,z:-335},RADIUS=90;
const local=(p,u,v)=>[p.x+Math.cos(p.rotation)*u+Math.sin(p.rotation)*v,p.z-Math.sin(p.rotation)*u+Math.cos(p.rotation)*v];
const rectangle=(p,w,d)=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(q=>local(p,...q));
const segments=ways=>ways.flatMap(way=>way.points.slice(1).map((b,i)=>({a:way.points[i],b,way})));
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};

export function planStudentCenterStretch({ways,buildings,roads,paths,places={},obstacles=[],exclude=()=>false}){
 const area=(x,z)=>Math.hypot(x-CENTER.x,z-CENTER.z)<RADIUS;
 const nearby=ways.filter(w=>w.points.some(p=>area(...p)));
 const blockers=buildings.filter(b=>b.points.some(p=>Math.hypot(p[0]-CENTER.x,p[1]-CENTER.z)<RADIUS+60));
 const restricted=nearby.filter(w=>w.points.length>2&&(w.tags.amenity==='parking'||w.tags.parking||['pitch','track','playground','swimming_pool'].includes(w.tags.leisure)||w.tags.landuse==='construction'||w.tags.natural==='water'));
 const walking=segments(paths.filter(w=>w.tags.area!=='yes')),streets=segments(roads),drives=segments(nearby.filter(w=>w.tags.highway==='service'));
 const plazas=nearby.filter(w=>w.tags.area==='yes'&&w.tags.highway==='pedestrian');
 const greens=nearby.filter(w=>['grass','village_green','meadow'].includes(w.tags.landuse)||['garden','park'].includes(w.tags.leisure));
 const reservations=[...obstacles],pockets=[],beds=[],plants=[],crossings=[];
 const distanceToPolygon=(x,z,p)=>Math.min(...p.map((a,i)=>segmentDistance(x,z,a,p[(i+1)%p.length])));
 function clear(x,z,r=.1){
  if(!area(x,z)||exclude(x,z))return false;
  if(Object.values(places).some(p=>Math.hypot(x-p.x,z-p.z)<4.5+r))return false;
  if([...blockers,...restricted].some(b=>inside(x,z,b.points)||distanceToPolygon(x,z,b.points)<.45+r))return false;
  if(walking.some(s=>segmentDistance(x,z,s.a,s.b)<(s.way.tags.highway==='pedestrian'?2:1.2)+.25+r))return false;
  if(streets.some(s=>segmentDistance(x,z,s.a,s.b)<streetWidth(s.way)/2+1.3+r)||drives.some(s=>segmentDistance(x,z,s.a,s.b)<2.65+r))return false;
  if(reservations.some(p=>Math.hypot(x-p.x,z-p.z)<(p.r??p.radius??.4)+.2+r))return false;
  return true;
 }
 const verge=(x,z)=>greens.some(g=>inside(x,z,g.points))||x>-460&&x<-230&&z>-435&&z<-245&&walking.some(s=>segmentDistance(x,z,s.a,s.b)<7);
 // Sample the complete apron surface, not only its corners: narrow paths and
 // concave footprint edges must remain open even if all four corners clear.
 function apronClear(p,w,d){for(let u=-w/2;u<=w/2+.01;u+=w/6)for(let v=-d/2;v<=d/2+.01;v+=d/4){const q=local(p,u,v);if(!clear(...q,.16)||!verge(...q)||plazas.some(g=>inside(...q,g.points)))return false;}return true;}
 const candidates=[];
 for(const s of walking){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],len=Math.hypot(dx,dz);if(len<7||!area((s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2)||s.way.tags.covered||s.way.tags.highway==='steps')continue;
  for(let along=4;along<len-2;along+=4.8)for(const side of [-1,1]){
   const tx=dx/len,tz=dz/len,offset=s.way.tags.highway==='pedestrian'?3.55:2.95;
   const p={x:s.a[0]+tx*along-tz*side*offset,z:s.a[1]+tz*along+tx*side*offset,rotation:Math.atan2(-tz,tx)+(side<0?Math.PI:0),sourcePathId:s.way.id};
   if(!area(p.x,p.z))continue;
   p.rank=Math.hypot(p.x+324,p.z+326)+hash(s.way.id+along+side)*9;candidates.push(p);
  }
 }
 candidates.sort((a,b)=>a.rank-b.rank);
 for(const p of candidates){
  if(pockets.length>=3)break;if(pockets.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<19)||!apronClear(p,2.9,1.7))continue;
  p.kind=pockets.length===1?'bikes':'seat';pockets.push(p);
  // Reserve the full furniture footprint for subsequent planting composition.
  for(const u of [-.9,0,.9]){const q=local(p,u,0);reservations.push({x:q[0],z:q[1],r:.83});}
 }
 for(const p of candidates){
  if(beds.length>=7)break;if(beds.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<9))continue;
  const b={...p},shift=local(b,0,.85);b.x=shift[0];b.z=shift[1];
  if(!apronClear(b,4.8,1.5))continue;
  const points=[];for(let i=0;i<20;i++){const a=i*Math.PI/10,wiggle=.92+hash(i+p.x)*.08;points.push(local(b,Math.cos(a)*2.4*wiggle,Math.sin(a)*.75*wiggle));}
  const start=plants.length;
  for(let i=0;i<36;i++){
   const u=(hash(p.x+i)*2-1)*2.1,v=(hash(p.z+i*3)*2-1)*.48,q=local(b,u,v);
   const kind=i%6===0?'shrub':i%3===0?'sedge':'hosta',scale=kind==='shrub'?.62:.60+hash(i)*.19,radius=(kind==='shrub'?.86:kind==='hosta'?.62:.43)*scale;
   if(!clear(...q,radius)||!verge(...q)||plants.some(t=>Math.hypot(t.x-q[0],t.z-q[1])<(t.radius+radius)*.73))continue;
   plants.push({x:q[0],z:q[1],kind,scale,radius,rotation:hash(i+p.x)*Math.PI*2,tint:.94+hash(i+p.z)*.12});
  }
  if(plants.length-start<4){plants.length=start;continue;}
  beds.push({...b,points});for(let i=start;i<plants.length;i++)reservations.push({...plants[i],r:plants[i].radius});
 }
 // Source-marked pedestrian crossings become readable at walking height.
 // The existing road and sidewalk centrelines are unchanged; widths/paint are art.
 for(const w of nearby.filter(w=>w.tags.footway==='crossing'&&w.tags.crossing==='marked')){
  for(let i=1;i<w.points.length;i++){const a=w.points[i-1],b=w.points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<1)continue;
   const road=streets.find(s=>segmentDistance((a[0]+b[0])/2,(a[1]+b[1])/2,s.a,s.b)<streetWidth(s.way)/2);if(!road)continue;
   for(let distance=.45;distance<len;distance+=.95){const x=a[0]+dx*distance/len,z=a[1]+dz*distance/len;if(!area(x,z)||segmentDistance(x,z,road.a,road.b)>streetWidth(road.way)/2-.45)continue;crossings.push({x,z,rotation:Math.atan2(dx,dz),sourceId:w.id});}
  }
 }
 return {pockets,beds,plants,crossings,source:'OSM building 251382259 / nearby source pedestrian ways; original interpreted seating, bicycle pockets, maintained planting and crossing paint. Not surveyed furniture or live occupancy.'};
}

export function addStudentCenterStretch(scene,plan,{add,box,polygon,mat,circles}){
 const at=(p,u,y,v,w,h,d,c)=>{const q=local(p,u,v);box(q[0],y,q[1],w,h,d,c,p.rotation);};
 function tube(p,points,r,c){const pts=points.map(([u,y,v])=>{const q=local(p,u,v);return new THREE.Vector3(q[0],y,q[1]);});add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),16,r,6,false),c);}
 for(const p of plan.pockets){
  for(let u=0;u<5;u++)for(let v=0;v<3;v++)at(p,(u-2)*.57,.06,(v-1)*.55,.55,.035,.53,(u+v)%3?'@mallWalkBlue0':'@mallWalkBlue1');
  if(p.kind==='seat'){
   for(let j=0;j<6;j++)at(p,0,.49,-.25+j*.10,2.05,.065,.075,j%3?'#8d7556':'#998064');
   for(let j=0;j<4;j++)at(p,0,.76+j*.11,.33,2.05,.085,.055,j%2?'#8d7556':'#998064');
   for(const side of [-1,1]){at(p,side*.75,.27,0,.07,.45,.50,'@campusIron');tube(p,[[side*.96,.49,-.27],[side*.96,.74,-.25],[side*.96,.77,.2],[side*.96,.66,.34]],.032,'@campusIron');}
   at(p,0,.42,0,1.9,.055,.08,'@campusIron');circles.push({x:p.x,z:p.z,r:1.12,kind:'student-center-seat'});
  }else{
   for(const u of [-.9,0,.9]){tube(p,[[u,.09,-.38],[u,.75,-.38],[u,.9,-.21],[u,.9,.22],[u,.75,.38],[u,.09,.38]],.035,'@campusIron');const q=local(p,u,0);circles.push({x:q[0],z:q[1],r:.45,kind:'student-center-bike-rack'});}
   const bike={...p,rotation:p.rotation+Math.PI/2};
   for(const x of [-.58,.58]){
    const q=local(bike,x,.13),g=new THREE.TorusGeometry(.34,.027,6,24);g.rotateY(bike.rotation);g.translate(q[0],.42,q[1]);add(g,'#394a47');
    for(let j=0;j<8;j++){const a=j*Math.PI/4;tube(bike,[[x,.42,.13],[x+Math.cos(a)*.31,.42+Math.sin(a)*.31,.13]],.006,'#aeb9aa');}
   }
   for(const [a,b] of [[[-.58,.42,.13],[-.25,.85,.13]],[[-.25,.85,.13],[.12,.42,.13]],[[.12,.42,.13],[-.58,.42,.13]],[[.12,.42,.13],[.44,.93,.13]],[[.44,.93,.13],[-.25,.85,.13]],[[.44,.93,.13],[.58,.42,.13]]])tube(bike,[a,b],.025,'#8a453e');
   at(bike,-.25,.93,.13,.24,.055,.12,'#374541');tube(bike,[[.44,.93,.13],[.46,1.08,.13],[.46,1.08,-.12]],.022,'#b1bbaa');
   circles.push({x:p.x,z:p.z,r:.85,kind:'student-center-parked-bicycle'});
  }
 }
 for(const p of plan.crossings){box(p.x,.14,p.z,2.45,.015,.85,'@asphalt',p.rotation);box(p.x,.152,p.z,2.25,.009,.43,'#d9d8bb',p.rotation);}
 // Keep these maintained beds low and feathered into the lawn; no high hedge
 // blocks the Student Center entrance or the avenue's pedestrian sightlines.
 for(const bed of plan.beds){const points=[],uv=[],opacity=[],n=bed.points.length,inner=bed.points.map(p=>[bed.x+(p[0]-bed.x)*.72,bed.z+(p[1]-bed.z)*.72]);
  const tri=(p,a)=>p.forEach((q,i)=>{points.push(q[0],.02,q[1]);uv.push(q[0],q[1]);opacity.push(a[i]);});
  const winding=bed.points.reduce((s,a,i)=>{const b=bed.points[(i+1)%n];return s+a[0]*b[1]-b[0]*a[1];},0);
  for(let i=0;i<n;i++){const j=(i+1)%n,a=winding>0?j:i,b=winding>0?i:j;tri([[bed.x,bed.z],inner[a],inner[b]],[1,1,1]);tri([inner[a],bed.points[a],bed.points[b]],[1,0,0]);tri([inner[a],bed.points[b],inner[b]],[1,0,1]);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('gardenOpacity',new THREE.Float32BufferAttribute(opacity,1));g.computeVertexNormals();add(g,'@campusMulch');
 }
 const dummy=new THREE.Object3D(),tint=new THREE.Color();
 for(const kind of ['shrub','hosta','sedge']){
  const selected=plan.plants.filter(p=>p.kind===kind);if(!selected.length)continue;
  const mesh=new THREE.InstancedMesh(mallPlantGeometry(kind),new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1}),selected.length);mesh.name='Student Center low '+kind+' drifts';
  selected.forEach((p,i)=>{dummy.position.set(p.x,.025,p.z);dummy.rotation.set(0,p.rotation,0);dummy.scale.setScalar(p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,tint.set('#e1e7cb').multiplyScalar(p.tint));});mesh.castShadow=kind==='shrub';mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
 }
 return {seatingPockets:plan.pockets.filter(p=>p.kind==='seat').length,bikePockets:plan.pockets.filter(p=>p.kind==='bikes').length,beds:plan.beds.length,plants:plan.plants.length,crossingStripes:plan.crossings.length,source:plan.source};
}
