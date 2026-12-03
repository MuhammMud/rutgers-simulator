import * as THREE from 'three';
import {inside,segmentDistance} from './physics.js';

// A deliberately local, authored garden study. Source greens and walking
// surfaces constrain it; plant species, maintenance patterns and placement are
// artistic interpretation, not a Rutgers planting inventory or terrain survey.
export const MALL_GARDEN_BOUNDS={minX:-48,maxX:90,minZ:-175,maxZ:30};
export const inMallGarden=(x,z)=>x>MALL_GARDEN_BOUNDS.minX&&x<MALL_GARDEN_BOUNDS.maxX&&z>MALL_GARDEN_BOUNDS.minZ&&z<MALL_GARDEN_BOUNDS.maxZ;
const random=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const extent=p=>({minX:Math.min(...p.map(v=>v[0])),maxX:Math.max(...p.map(v=>v[0])),minZ:Math.min(...p.map(v=>v[1])),maxZ:Math.max(...p.map(v=>v[1]))});
const nearBox=(x,z,b,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
const intersects=(b,pad=0)=>b.maxX>MALL_GARDEN_BOUNDS.minX-pad&&b.minX<MALL_GARDEN_BOUNDS.maxX+pad&&b.maxZ>MALL_GARDEN_BOUNDS.minZ-pad&&b.minZ<MALL_GARDEN_BOUNDS.maxZ+pad;

export function planMallGarden({landscape,ways,buildings,paths,roads,places={},exclude=()=>false,obstacles=[]}){
 const rand=random(204401),trees=landscape.trees.filter(t=>inMallGarden(t.x,t.z));
 const greens=landscape.greens.filter(g=>intersects(g.bounds||extent(g.points)));
 const blockers=buildings.map(b=>({points:b.points,bounds:extent(b.points)})).filter(b=>intersects(b.bounds,3));
 const restricted=ways.filter(w=>w.points.length>2&&(w.tags.amenity==='parking'||w.tags.parking||['pitch','track','playground','swimming_pool'].includes(w.tags.leisure)||w.tags.landuse==='construction'||w.tags.natural==='water'||w.tags.area==='yes'&&w.tags.highway)).map(w=>({points:w.points,bounds:extent(w.points)})).filter(w=>intersects(w.bounds,3));
 const segments=[];
 for(const [list,width]of [[paths,p=>p.tags.highway==='pedestrian'?2:1.2],[roads,p=>p.tags.name==='College Avenue'?8:p.tags.name==='Hamilton Street'?7:6],[ways.filter(w=>w.tags.highway==='service'),()=>2]])for(const way of list)for(let i=1;i<way.points.length;i++){
  const a=way.points[i-1],b=way.points[i],bounds=extent([a,b]);if(intersects(bounds,14))segments.push({a,b,bounds,halfWidth:width(way),pedestrian:list===paths});
 }
 const heroBench=(landscape.benches||[]).find(p=>Math.hypot(p.x-56.59296,p.z+115.97021)<.15);
 // OSM's lawn polygon ends 1.3m behind the existing authored bench. This
 // explicitly interpreted 6×3m rear strip covers its planting pocket only;
 // no mapped-green claim or changed map record is made for that small gap.
 const authoredZones=heroBench?[{id:'mall-bench-backdrop',source:'Authored seating garden outside incomplete OSM green coverage',points:[[-3,1.85],[3,1.85],[3,4.85],[-3,4.85]].map(([u,v])=>[heroBench.x+Math.cos(heroBench.rotation)*u+Math.sin(heroBench.rotation)*v,heroBench.z-Math.sin(heroBench.rotation)*u+Math.cos(heroBench.rotation)*v])}]:[];
 // This one seating backdrop uses the reviewed pad envelope (1.66m radius)
 // plus a .29m edge buffer, instead of the generic 2.5m furniture exclusion.
 // The full leaf radius is added below, and actual prop colliders still apply.
 const reserved=[...(landscape.benches||[]).map(p=>({...p,r:p===heroBench?1.95:2.5})),...(landscape.lamps||[]).map(p=>({...p,r:1.0})),...obstacles];
 const arrivals=Object.values(places);
 const approaches=[[[51,-94],[87,-110]],[[15,-128],[-19,-116]]];
 const inGreen=(x,z)=>greens.find(g=>nearBox(x,z,g.bounds||extent(g.points))&&inside(x,z,g.points));
 const eligible=(x,z)=>inGreen(x,z)||authoredZones.find(zone=>inside(x,z,zone.points));
 function clear(x,z,r=0,plant=false){
  if(!inMallGarden(x-r,z-r)||!inMallGarden(x+r,z+r)||exclude(x,z)||!eligible(x,z))return false;
  if(plant&&arrivals.some(p=>Math.hypot(x-p.x,z-p.z)<5+r))return false;
  if(plant&&approaches.some(([a,b])=>segmentDistance(x,z,a,b)<2.4+r))return false;
  for(const p of [...blockers,...restricted])if(nearBox(x,z,p.bounds,1+r)&&(inside(x,z,p.points)||p.points.some((a,i)=>segmentDistance(x,z,a,p.points[(i+1)%p.points.length])<.45+r)))return false;
  if(segments.some(s=>nearBox(x,z,s.bounds,s.halfWidth+.25+r)&&segmentDistance(x,z,s.a,s.b)<s.halfWidth+.25+r))return false;
  if(plant&&reserved.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+r))return false;
  // Radius is an actual leaf/grass envelope. Sample its rim to exclude green
  // boundaries and the caller's Scott study, not only the plant's center.
  if(r>0)for(let j=0;j<8;j++){const a=j*Math.PI/4,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(exclude(px,pz)||!eligible(px,pz))return false;}
  return true;
 }
 const drifts=[],plants=[];
 // Organize discontinuous beds along the walking sequence. Each anchor chooses
 // a nearby grove edge; these are composition guides, not invented mapped beds.
 const anchors=[[-23,-25],[1,-39],[31,-52],[57,-70],[37,-82],[19,-79],[-11,-88],[46,-99],[34,-113],[29,-117],[0,-131],[54,-139],[21,-155],[-25,-153]];
 for(const anchor of anchors){
  const candidates=[];
  for(const t of trees.filter(t=>Math.hypot(t.x-anchor[0],t.z-anchor[1])<25))for(let j=0;j<8;j++){
   const a=j*Math.PI/4+.3,x=t.x+Math.cos(a)*(1.6+t.r*.28),z=t.z+Math.sin(a)*(1.6+t.r*.28);
   if(!clear(x,z,1.0,true)||drifts.some(d=>Math.hypot(d.x-x,d.z-z)<9))continue;
   const nearest=segments.filter(s=>s.pedestrian).map(s=>({s,d:segmentDistance(x,z,s.a,s.b)})).sort((a,b)=>a.d-b.d)[0];
   if(!nearest||nearest.d>10||nearest.d<3.5)continue;
   candidates.push({x,z,tree:t,path:nearest.s,score:Math.hypot(x-anchor[0],z-anchor[1])+Math.abs(nearest.d-5)*.7});
  }
  const q=candidates.sort((a,b)=>a.score-b.score)[0];if(!q)continue;
  const dx=q.path.b[0]-q.path.a[0],dz=q.path.b[1]-q.path.a[1],angle=Math.atan2(dz,dx),long=4+rand()*2,wide=1.35+rand()*.65;
  const drift={x:q.x,z:q.z,long,wide,angle,sourceGreenId:inGreen(q.x,q.z)?.id,source:'Authored grove-edge planting inside mapped green'};
  const first=plants.length;
  for(let attempt=0;attempt<85&&plants.length-first<32;attempt++){
   const u=(rand()*2-1)*long,v=(rand()*2-1)*wide;
   if((u/long)**2+(v/wide)**2>1)continue;
   // A gently bent ribbon with irregular density, rather than a straight row.
   const bend=Math.sin(u/long*Math.PI)*.5,x=q.x+Math.cos(angle)*u-Math.sin(angle)*(v+bend),z=q.z+Math.sin(angle)*u+Math.cos(angle)*(v+bend);
   const kind=attempt%11===0?'fern':attempt%5<2?'shrub':attempt%5<4?'hosta':'sedge',scale=kind==='shrub'?.85+rand()*.35:.72+rand()*.55,radius=(kind==='shrub'?.86:kind==='hosta'?.62:kind==='fern'?.57:.43)*scale;
   if(!clear(x,z,radius,true)||trees.some(t=>Math.hypot(t.x-x,t.z-z)<.65+radius)||plants.some(p=>Math.hypot(p.x-x,p.z-z)<(p.radius+radius)*.64))continue;
   plants.push({x,z,kind,scale,radius,rotation:rand()*Math.PI*2,tint:.87+rand()*.23,drift:drifts.length});
  }
  if(plants.length>first)drifts.push(drift);
 }
 // A composed, low backdrop gives the main Mall rest point a small room-like
 // edge. Existing bench location/pad remain untouched; the center path-facing
 // access is completely open. Closest hosta leaves clear the reviewed pad by
 // at least .29m; shrubs are farther behind, below seated head height.
 if(heroBench){
  const {x,z,rotation:angle}=heroBench,c=Math.cos(angle),s=Math.sin(angle),first=plants.length;
  const at=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
  const rows=[{v:3.15,kind:'shrub',us:[-1.8,-.6,.6,1.8],scale:1.08},{v:3.85,kind:'shrub',us:[-1.2,0,1.2],scale:1.02},{v:2.5,kind:'hosta',us:[-2.25,-1.1,1.1,2.25],scale:.92},{v:3.4,kind:'fern',us:[-2.35,2.35],scale:1.08}];
  for(const row of rows)for(const u of row.us){
   const [px,pz]=at(u,row.v),radius=(row.kind==='shrub'?.86:row.kind==='hosta'?.62:.57)*row.scale;
   if(!clear(px,pz,radius,true)||trees.some(t=>Math.hypot(t.x-px,t.z-pz)<.65+radius)||plants.some(p=>Math.hypot(p.x-px,p.z-pz)<(p.radius+radius)*.5))continue;
   plants.push({x:px,z:pz,kind:row.kind,scale:row.scale,radius,rotation:rand()*Math.PI*2,tint:.9+rand()*.15,drift:drifts.length});
  }
  if(plants.length>first){const [cx,cz]=at(0,3.35);drifts.push({x:cx,z:cz,long:3,wide:1.5,angle:-angle,sourceZone:'mall-bench-backdrop',source:'Authored layered backdrop outside mapped green, behind existing Mall bench',purpose:'seating backdrop'});}
 }
 // Continuous, very low-contrast tonal variation ties trunks to lawn and joins
 // nearby planted ribbons. The alpha field has no opaque circular tree disks.
 const ground={positions:[],colors:[],opacity:[]},step=1.75,cache=new Map();
 function vertex(x,z){
  const key=x+','+z;if(cache.has(key))return cache.get(key);
  const valid=clear(x,z,.12),p={x,z,valid,alpha:0,color:[0,0,0]};cache.set(key,p);if(!valid)return p;
  const noise=(Math.sin(x*.19+Math.sin(z*.077)*1.8)+Math.cos(z*.17-x*.057)+Math.sin(x*.51+z*.31)*.3)/2.3;
  const canopy=trees.reduce((best,t)=>Math.max(best,Math.max(0,1-Math.hypot(x-t.x,z-t.z)/(t.r*1.28))),0);
  const planted=drifts.reduce((best,d)=>{const dx=x-d.x,dz=z-d.z,u=dx*Math.cos(d.angle)+dz*Math.sin(d.angle),v=-dx*Math.sin(d.angle)+dz*Math.cos(d.angle);return Math.max(best,Math.max(0,1-Math.sqrt((u/(d.long+1))**2+(v/(d.wide+1.3))**2)));},0);
  let edge=1;for(const [dx,dz]of [[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]])if(!clear(x+dx,z+dz,.1))edge*=.38;
  p.alpha=(.07+canopy*.18+planted*.20)*edge;
  const color=new THREE.Color('#8d9d71').lerp(new THREE.Color('#93876d'),Math.min(.72,canopy*.24+planted*.58));color.multiplyScalar(1+noise*.055);p.color=color.toArray();return p;
 }
 for(let x=MALL_GARDEN_BOUNDS.minX+step;x<MALL_GARDEN_BOUNDS.maxX-step;x+=step)for(let z=MALL_GARDEN_BOUNDS.minZ+step;z<MALL_GARDEN_BOUNDS.maxZ-step;z+=step){
  const a=vertex(x,z),b=vertex(x+step,z),c=vertex(x+step,z+step),d=vertex(x,z+step);
  if(![a,b,c,d].every(p=>p.valid)||!clear(x+step*.5,z+step*.5,.1))continue;
  for(const p of [a,d,b,b,d,c]){ground.positions.push(p.x,.002,p.z);ground.colors.push(...p.color);ground.opacity.push(p.alpha);}
 }
 for(const p of plants){
  const beyond=!inGreen(p.x,p.z)||Array.from({length:8},(_,j)=>[p.x+Math.cos(j*Math.PI/4)*p.radius,p.z+Math.sin(j*Math.PI/4)*p.radius]).some(([x,z])=>!inGreen(x,z));
  if(beyond){p.sourceZone='mall-bench-backdrop';p.source='Authored seating garden; not mapped lawn or surveyed planting';}
 }
 return {drifts,plants,ground,authoredZones,bounds:{...MALL_GARDEN_BOUNDS},attribution:'Original interpretive grove-edge gardens and lawn variation constrained by unchanged OSM greens and paths, plus one explicitly authored 6×3m rear seating strip outside mapped green coverage; no surveyed plant species, beds or terrain. No geographic compression.'};
}

// Curved, folded leaves carry real surface normals: even edge-on close views
// retain volume instead of looking like intersecting flat billboard crosses.
export function mallPlantGeometry(kind){
 const vertices=[],colors=[],rand=random(kind==='hosta'?912:kind==='fern'?476:224),base=new THREE.Color(kind==='shrub'?'#87a875':kind==='hosta'?'#9fac7f':kind==='fern'?'#8caa78':'#b0b580');
 const tri=(a,b,c,shade)=>{const ab=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),ac=new THREE.Vector3(...c).sub(new THREE.Vector3(...a));if(ab.cross(ac).lengthSq()<1e-14)return;vertices.push(...a,...b,...c);const col=base.clone().multiplyScalar(shade);for(let i=0;i<3;i++)colors.push(col.r,col.g,col.b);};
 function ribbon(angle,length,height,width,bend,shade,segments=6){
  const point=(t,side)=>{const reach=length*t,sideways=side*Math.sin(Math.PI*t)**.7*width;return [Math.cos(angle)*reach-Math.sin(angle)*sideways,height*Math.sin(t*Math.PI*.76)-Math.abs(side)*width*.26+Math.sin(t*Math.PI)*bend,Math.sin(angle)*reach+Math.cos(angle)*sideways];};
  for(let i=0;i<segments;i++)for(const side of [-1,1]){const t=i/segments,n=(i+1)/segments,a=point(t,0),b=point(t,side),c=point(n,0),d=point(n,side);tri(a,b,c,shade);tri(b,d,c,shade*.94);}
 }
 if(kind==='shrub'){
  // A low woody framework connects the leaf mass to the ground. Its branches
  // share this instanced mesh/material via vertex color, adding no draw calls.
  const wood=new THREE.Color('#806347');
  function stem(a,b,bottom,top){
   const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start),tube=new THREE.CylinderGeometry(top,bottom,delta.length(),6,1,true);
   tube.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));tube.translate(...start.add(end).multiplyScalar(.5).toArray());
   const raw=tube.toNonIndexed(),p=raw.attributes.position;
   for(let i=0;i<p.count;i++){vertices.push(p.getX(i),p.getY(i),p.getZ(i));colors.push(wood.r,wood.g,wood.b);}tube.dispose();raw.dispose();
  }
  stem([0,-.015,0],[.018,.3,-.012],.042,.025);
  for(let i=0;i<5;i++){const a=i*2.4;stem([.01,.18+i*.018,-.008],[Math.cos(a)*.36,.39+i%2*.09,Math.sin(a)*.36],.025,.009);}
  // Deliberately readable scalloped leaves, arranged around four overlapping
  // lobes. Their curved centers catch the warm light like an illustrated model.
  for(let j=0;j<96;j++){
   const a=j*2.399963,v=rand()*1.6-.6,ring=Math.sqrt(1-v*v),radius=.31+rand()*.11;
   const lobe=j%4,off=lobe*Math.PI*.5,cx=Math.cos(off)*.16+Math.cos(a)*ring*radius,cz=Math.sin(off)*.16+Math.sin(a)*ring*radius,cy=.43+v*.28;
   const size=.14+rand()*.065,tilt=.3+rand()*.6,normal=new THREE.Vector3(Math.cos(a)*tilt,1,Math.sin(a)*tilt).normalize(),right=new THREE.Vector3(-Math.sin(a),0,Math.cos(a)),up=new THREE.Vector3().crossVectors(normal,right).normalize();
   const center=new THREE.Vector3(cx,cy,cz),tip=center.clone().addScaledVector(normal,.025),points=[];
   for(let k=0;k<8;k++){const theta=k*Math.PI/4,rr=size*(1+(k%2?-.05:.04));points.push(center.clone().addScaledVector(right,Math.cos(theta)*rr).addScaledVector(up,Math.sin(theta)*rr*.8));}
   for(let k=0;k<8;k++)tri(tip.toArray(),points[k].toArray(),points[(k+1)%8].toArray(),.83+rand()*.25);
  }
 }else if(kind==='hosta')for(let i=0;i<8;i++)ribbon(i*2.4,.34+rand()*.25,.25+rand()*.2,.10+rand()*.055,.02,.86+rand()*.25);
 else if(kind==='fern')for(let i=0;i<5;i++){
  const angle=i*2.4,length=.34+rand()*.2,height=.35+rand()*.2;
  ribbon(angle,length,height,.014,0,.83,6);
  for(let j=1;j<8;j++)for(const side of [-1,1]){
   const t=j/9,center=[Math.cos(angle)*length*t,height*Math.sin(t*Math.PI*.76),Math.sin(angle)*length*t],size=Math.sin(t*Math.PI)*.13,a=angle+side*1.05;
   const tip=[center[0]+Math.cos(a)*size,center[1]-.035,center[2]+Math.sin(a)*size],mid=[center[0]+Math.cos(a)*size*.45,center[1]+.016,center[2]+Math.sin(a)*size*.45];
   tri(center,[mid[0]-Math.sin(a)*.025,mid[1],mid[2]+Math.cos(a)*.025],tip,.9+rand()*.2);tri(center,tip,[mid[0]+Math.sin(a)*.025,mid[1],mid[2]-Math.cos(a)*.025],.82+rand()*.2);
  }
 }else for(let i=0;i<17;i++)ribbon(i*2.4,.12+rand()*.29,.32+rand()*.36,.009+rand()*.009,0,.84+rand()*.27,4);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
}

export function addMallGarden(scene,plan){
 const group=new THREE.Group();group.name='Scott–Mall interpreted garden study';scene.add(group);
 if(plan.ground.positions.length){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(plan.ground.positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(plan.ground.colors,3));g.setAttribute('gardenOpacity',new THREE.Float32BufferAttribute(plan.ground.opacity,1));g.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  m.onBeforeCompile=shader=>{
   shader.vertexShader='attribute float gardenOpacity; varying float vGardenOpacity; varying vec2 vGardenPosition;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGardenOpacity=gardenOpacity;vGardenPosition=position.xz;');
   // World-space turf variation avoids a repeated UV tile and rectangular grain.
   // Broad moisture/shade patches are quiet; fine blade color fades with distance.
   shader.fragmentShader=`varying float vGardenOpacity; varying vec2 vGardenPosition;
    float gardenHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
    float gardenNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gardenHash(i),gardenHash(i+vec2(1.,0.)),f.x),mix(gardenHash(i+vec2(0.,1.)),gardenHash(i+vec2(1.,1.)),f.x),f.y);}
   `+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 lawn=vGardenPosition;
    float broad=gardenNoise(lawn*.13+vec2(gardenNoise(lawn*.051)*2.));
    float patches=gardenNoise(lawn*.56+vec2(broad*2.));
    float detailFade=1.-smoothstep(.3,1.2,length(fwidth(lawn*12.)));
    float fine=(gardenNoise(lawn*12.)-.5)*detailFade;
    diffuseColor.rgb*=.93+broad*.12+(patches-.5)*.065+fine*.045;
   `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>','#include <alphamap_fragment>\ndiffuseColor.a*=vGardenOpacity;');
  };m.customProgramCacheKey=()=>'mall-garden-ground-2';
  const ground=new THREE.Mesh(g,m);ground.name='Soft continuous grove floor';ground.receiveShadow=true;group.add(ground);
 }
 const dummy=new THREE.Object3D(),tint=new THREE.Color();
 for(const kind of ['shrub','hosta','fern','sedge']){
  const plants=plan.plants.filter(p=>p.kind===kind);if(!plants.length)continue;
  const mesh=new THREE.InstancedMesh(mallPlantGeometry(kind),new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1}),plants.length);mesh.name='Mall '+kind+' drifts';
  plants.forEach((p,i)=>{dummy.position.set(p.x,.025,p.z);dummy.rotation.set(0,p.rotation,0);dummy.scale.setScalar(p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);tint.setRGB(p.tint,p.tint,p.tint);mesh.setColorAt(i,tint);});mesh.castShadow=kind==='shrub';mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
 }
 return {drifts:plan.drifts.length,plants:plan.plants.length,groundTriangles:plan.ground.positions.length/9,batches:group.children.length};
}
