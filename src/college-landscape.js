import {planAvenueBanners} from './avenue-banners.js';
import {inside,segmentDistance,project} from './physics.js';
import * as THREE from 'three';
import {addSpatialInstances} from './spatial-instances.js';

// Original landscape composition constrained by mapped greens and street/path
// geometry. Plant species, exact trunks, furniture and beds are interpretations;
// this is not a university tree inventory or a present-day planting survey.
export function planCollegeLandscape({ways,buildings,roads,paths,pointFeatures=[],obstacles=[],places={},exclude=()=>false,bounds,maxTrees=360}) {
 const districts=[
  {id:'queens',x:150,z:130,radius:150,share:.22},
  {id:'mall',x:15,z:-92,radius:155,share:.31},
  {id:'honors',x:25,z:-290,radius:115,share:.10},
  {id:'avenue',x:-300,z:-350,radius:145,share:.16},
  {id:'library',x:-415,z:-550,radius:170,share:.21}
 ];
 // Authored verge eligibility zones fill gaps in OSM landuse coverage, not a
 // claim that these rectangles are measured lawns. Only narrow strips beside
 // mapped pedestrian paths are sampled; buildings, drives, parking and courts
 // remain excluded. Exact plant locations and species are art direction.
 const authoredZones=[
  {id:'library-walk-verges',points:[[-545,-690],[-285,-690],[-285,-430],[-545,-430]]},
  {id:'student-center-walk-verges',points:[[-460,-435],[-230,-435],[-230,-245],[-460,-245]]},
  {id:'mall-west-walk-verges',points:[[-180,-220],[-80,-220],[-45,-35],[-120,-35]]}
 ];
 const districtFor=(x,z)=>districts.map(d=>({d,distance:Math.hypot(x-d.x,z-d.z)})).filter(v=>v.distance<v.d.radius).sort((a,b)=>a.distance-b.distance)[0]?.d;
 const districtCounts=Object.fromEntries(districts.map(d=>[d.id,0]));
 const trees=[],circles=[],groundcover=[],benches=[],lamps=[],beds=[],shrubs=[],perennials=[],leafLitter=[];
 let seed=83021;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const inBounds=(x,z,margin=1)=>!bounds||(x>bounds.minX+margin&&x<bounds.maxX-margin&&z>bounds.minZ+margin&&z<bounds.maxZ-margin);
 const area=p=>Math.abs(p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-b[0]*a[1]},0))/2;
 const extent=p=>({minX:Math.min(...p.map(q=>q[0])),maxX:Math.max(...p.map(q=>q[0])),minZ:Math.min(...p.map(q=>q[1])),maxZ:Math.max(...p.map(q=>q[1]))});
 const greens=ways.filter(e=>e.points.length>=4&&['grass','village_green','meadow'].includes(e.tags.landuse)||e.points.length>=4&&['park','garden'].includes(e.tags.leisure)).map(e=>({...e,area:area(e.points),bounds:extent(e.points)})).filter(e=>e.area>50&&!['Johnson Park','Kilmer Square Park','Kossuth Park'].includes(e.tags.name));
 // Grid indexes keep preparation work bounded as the campus extract grows.
 function grid(){const cells=new Map(),key=(x,z)=>Math.floor(x/32)+','+Math.floor(z/32);return {
  put(value,box,pad=0){for(let x=Math.floor((box.minX-pad)/32);x<=Math.floor((box.maxX+pad)/32);x++)for(let z=Math.floor((box.minZ-pad)/32);z<=Math.floor((box.maxZ+pad)/32);z++){const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(value);}},
  at(x,z){return cells.get(key(x,z))||[];}
 };}
 const buildingGrid=grid(),pathGrid=grid(),roadGrid=grid(),restrictedGrid=grid(),driveGrid=grid();
 const restricted=ways.filter(w=>w.points.length>2&&(w.tags.amenity==='parking'||w.tags.parking||['pitch','track','playground','swimming_pool'].includes(w.tags.leisure)||w.tags.landuse==='construction'||w.tags.natural==='water'||w.tags.area==='yes'&&w.tags.highway));
 for(const w of restricted)restrictedGrid.put(w.points,extent(w.points),3);
 for(const b of buildings)buildingGrid.put(b.points,extent(b.points),8);
 const segments=(ways,index,padding)=>{for(const w of ways)for(let i=1;i<w.points.length;i++){const a=w.points[i-1],b=w.points[i],value={a,b,way:w};index.put(value,extent([a,b]),padding);}};
 segments(paths,pathGrid,12);segments(roads,roadGrid,19);segments(ways.filter(w=>w.tags.highway==='service'),driveGrid,6);
 const roadClearance=way=>way.tags.name==='College Avenue'?8.3:way.tags.name==='Hamilton Street'?7.3:6.5;
 const nearBuildings=(x,z,r)=>buildingGrid.at(x,z).some(p=>inside(x,z,p)||p.some((a,i)=>segmentDistance(x,z,a,p[(i+1)%p.length])<r));
 const nearPaths=(x,z,r)=>pathGrid.at(x,z).some(s=>segmentDistance(x,z,s.a,s.b)<r);
 const nearRoads=(x,z,pad=0)=>roadGrid.at(x,z).some(s=>segmentDistance(x,z,s.a,s.b)<roadClearance(s.way)+pad);
 const restrictedAt=(x,z,r=1)=>restrictedGrid.at(x,z).some(p=>inside(x,z,p)||p.some((a,i)=>segmentDistance(x,z,a,p[(i+1)%p.length])<r))||driveGrid.at(x,z).some(s=>segmentDistance(x,z,s.a,s.b)<2.8+r);
 const nearStart=(x,z,r=7)=>Object.values(places).some(p=>Math.hypot(x-p.x,z-p.z)<r);
 const studyApproaches=[{start:[51,-94],end:[87,-110]},{start:[15,-128],end:[-19,-116]}];
 const nearStudyApproach=(x,z)=>studyApproaches.some(a=>Math.hypot(x-a.start[0],z-a.start[1])<3.2||segmentDistance(x,z,a.start,a.end)<2.3);
 const arrivalViews=[...Object.values(places),...studyApproaches.map(a=>({x:a.start[0],z:a.start[1],yaw:Math.atan2(a.start[0]-a.end[0],a.start[1]-a.end[1])}))];
 // Arrival views frame the landmark, so interpreted crowns leave a narrow
 // 28 m sightline open. This does not move or discard a mapped tree position.
 const inArrivalView=(x,z)=>arrivalViews.some(p=>{
  if(!Number.isFinite(p.yaw))return false;
  const dx=x-p.x,dz=z-p.z,forward=-dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw);
  return forward>0&&forward<28&&Math.abs(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))<4.8;
 });
 function clear(x,z,{building=2.6,path=2.35,spacing=7}={}){
  return inBounds(x,z,3)&&!exclude(x,z)&&!restrictedAt(x,z)&&!nearStart(x,z)&&!nearStudyApproach(x,z)&&!nearBuildings(x,z,building)&&!nearPaths(x,z,path)&&!nearRoads(x,z)&&!circles.some(c=>Math.hypot(x-c.x,z-c.z)<spacing)&&!obstacles.some(c=>Math.hypot(x-c.x,z-c.z)<c.r+1.2);
 }
 function tree(x,z,kind='grove',sourceId=null){
  const district=districtFor(x,z),mapped=kind==='mapped';
  if(trees.length>=maxTrees||(!mapped&&(!district||inArrivalView(x,z))))return false;
  const local=Math.abs(Math.sin(x*7.91+z*11.37)),courtyard=sourceId===575566968,mature=!courtyard&&(kind==='street'||local>.19);
  const h=courtyard?5.8+local*1.8:mature?10.4+local*3.8:6.5+local*4,r=courtyard?2.1+local*.7:mature?4.8+local*1.6:2.8+local*3;
  if(!clear(x,z,mapped?{building:1,path:.9,spacing:1}:{building:r*.78+1,spacing:courtyard?4.6:kind==='street'?7.6:6.6}))return false;
  const band=Math.floor((x-z)*.012),color=local<.08?2:((band%4)+4)%4===0?1:3;
  trees.push({x,z,h,r,color,kind,district:district?.id||'mapped',source:mapped?'OSM node':kind==='verge'?'Authored verge beside mapped path':'Interpretive composition',...(sourceId?{sourceId}:{})});
  circles.push({x,z,r:.32});if(district)districtCounts[district.id]++;return true;
 }
 for(const feature of pointFeatures){if(feature.tags.natural!=='tree')continue;const [x,z]=project(feature);tree(x,z,'mapped',feature.id);}
 const pools=Object.fromEntries(districts.map(d=>[d.id,[]]));
 const candidate=(x,z,kind,sourceId)=>{const d=districtFor(x,z);if(d)pools[d.id].push({x,z,kind,sourceId,rank:Math.hypot(x-d.x,z-d.z)+(kind==='street'?-45:kind==='verge'?-30:0)});};
 // Connected but staggered street canopy, at 10–15m spacing instead of the
 // previous 17–24m gaps. Broad crowns overhang paths above walking height.
 const avenue=roads.filter(w=>w.tags.name==='College Avenue');
 for(const way of avenue)for(let i=1;i<way.points.length;i++){
  const a=way.points[i-1],b=way.points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<5)continue;
  const tx=dx/length,tz=dz/length;
  for(let distance=3+rand()*4;distance<length-1;distance+=10+rand()*5)for(const side of [-1,1]){
   const along=Math.min(length-1,distance+(side>0?3:0)),offset=10.4+rand()*2.6;
   candidate(a[0]+tx*along-tz*side*offset,a[1]+tz*along+tx*side*offset,'street',way.id);
  }
 }
 const priority=g=>g.tags.name==='Voorhees Mall'?5:['Bishop Beach','Rodkin Courtyard'].includes(g.tags.name)?4:g.tags.name==='Deiner Park'?1:g.tags.name==='Buccleuch Park'?0:2;
 const ordered=[...greens].sort((a,b)=>priority(b)-priority(a)||b.area-a.area);
 for(const green of ordered){
  // Jittered candidates cover the whole green; district allocation below stops
  // one huge park consuming the budget before arrival gardens are considered.
  const box=green.bounds,step=7.3;
  for(let x=Math.max(box.minX,bounds?.minX??box.minX);x<Math.min(box.maxX,bounds?.maxX??box.maxX);x+=step)for(let z=Math.max(box.minZ,bounds?.minZ??box.minZ);z<Math.min(box.maxZ,bounds?.maxZ??box.maxZ);z+=step){
   const px=x+(rand()-.5)*4.5,pz=z+(rand()-.5)*4.5;if(inside(px,pz,green.points))candidate(px,pz,'grove',green.id);
  }
 }
 for(const zone of authoredZones)for(const path of paths)for(let i=1;i<path.points.length;i++){
  const a=path.points[i-1],b=path.points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<6)continue;
  for(let along=4;along<length-2;along+=8.5+rand()*3)for(const side of [-1,1]){
   const offset=4.3+rand()*3.7,x=a[0]+dx*along/length-dz/length*side*offset,z=a[1]+dz*along/length+dx/length*side*offset;
   if(inside(x,z,zone.points)&&!greens.some(g=>inside(x,z,g.points)))candidate(x,z,'verge',zone.id);
  }
 }
 for(const d of districts)pools[d.id].sort((a,b)=>a.rank-b.rank);
 const cursors=Object.fromEntries(districts.map(d=>[d.id,0]));
 // Fair first pass reserves each district's share. A bounded second pass uses
 // leftover capacity without letting remote municipal greens dominate again.
 for(const extra of [0,12,24]){
  let progressed=true;while(progressed&&trees.length<maxTrees){progressed=false;
   for(const d of districts){if(districtCounts[d.id]>=Math.ceil(maxTrees*d.share)+extra)continue;
    const pool=pools[d.id];while(cursors[d.id]<pool.length){const p=pool[cursors[d.id]++];if(tree(p.x,p.z,p.kind,p.sourceId)){progressed=true;break;}}
   }
  }
 }
 // Ground texture detail remains strictly on mapped greens. Allocate it around
 // accepted trees round-robin so later districts are not starved by Mall grass.
 for(let round=0;round<10&&groundcover.length<2200;round++)for(const t of trees){
  const a=rand()*Math.PI*2,r=1.3+rand()*Math.min(8,t.r*1.6),x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r;
  if(!inBounds(x,z)||exclude(x,z)||restrictedAt(x,z,.2)||!greens.some(g=>inside(x,z,g.points))||nearBuildings(x,z,.8)||nearPaths(x,z,1.55)||nearRoads(x,z)||nearStart(x,z,3))continue;
  groundcover.push([x,z,.45+rand()*.7]);if(groundcover.length>=2200)break;
 }
 for(const feature of pointFeatures){if(feature.tags.amenity!=='bench')continue;const [x,z]=project(feature);if(!clear(x,z,{building:1,path:1,spacing:2.5}))continue;benches.push({x,z,rotation:0,sourceId:feature.id,source:'OSM node; orientation interpreted'});}
 // A small number of rest points beside paths, not in their walking corridor.
 // Their exact placement/design is interpretive and checked against source space.
 for(const green of ordered){
  let count=0;for(const path of paths){if(count>=4||benches.length>=24)break;for(let i=1;i<path.points.length;i++){
   const a=path.points[i-1],b=path.points[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<18)continue;
   const nx=-dz/l,nz=dx/l,x=(a[0]+b[0])/2+nx*3.0,z=(a[1]+b[1])/2+nz*3.0;
   if(!inside(x,z,green.points)||!clear(x,z,{building:3,path:2.6,spacing:3.1})||benches.some(p=>Math.hypot(x-p.x,z-p.z)<24))continue;
   benches.push({x,z,rotation:Math.atan2(-dz,dx),sourceGreenId:green.id,source:'Interpretive composition'});count++;break;
  }}
 }
 // One avenue banner sequence replaces the old off-sidewalk fixed offset and
 // the separate hardcoded row. Furniture occupies the curb strip; mapped
 // crossings, driveways, building approaches and the through route remain open.
 lamps.push(...planAvenueBanners({roads,paths,ways,blockedAt:(x,z,r)=>
  !inBounds(x,z,3)||exclude(x,z)||restrictedAt(x,z,r)||nearStart(x,z)||nearStudyApproach(x,z)||nearBuildings(x,z,1.7)||
  circles.some(c=>Math.hypot(x-c.x,z-c.z)<c.r+1)||obstacles.some(c=>Math.hypot(x-c.x,z-c.z)<c.r+1)||benches.some(b=>Math.hypot(x-b.x,z-b.z)<3)
 }));
 // Low planted islands sit beside real walking paths, inside mapped greens.
 // They are deliberately discontinuous: short drifts and open lawn, rather than
 // a uniform hedge tracing every facade. All species/designs are interpretive.
 const detailClear=(x,z)=>inBounds(x,z,3)&&!exclude(x,z)&&!restrictedAt(x,z,.5)&&!nearStart(x,z,6)&&!nearStudyApproach(x,z)&&!nearBuildings(x,z,1.1)&&!nearPaths(x,z,1.65)&&!nearRoads(x,z,.4)&&!obstacles.some(c=>Math.hypot(x-c.x,z-c.z)<c.r+1)&&!benches.some(b=>Math.hypot(x-b.x,z-b.z)<2.2)&&!lamps.some(l=>Math.hypot(x-l.x,z-l.z)<1);
 const bedDistrict=z=>z>70?'queens':z> -180?'mall':z> -360?'avenue':'library',bedCounts={};
 for(const path of paths){if(beds.length>=28)break;for(let i=1;i<path.points.length&&beds.length<28;i++){
  const a=path.points[i-1],b=path.points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<12)continue;
  const tx=dx/length,tz=dz/length;
  for(let along=8;along<length-4&&beds.length<28;along+=23+rand()*12){
   for(const side of [-1,1]){
    const offset=4.4+rand()*.8,x=a[0]+tx*along-tz*side*offset,z=a[1]+tz*along+tx*side*offset;
    const district=bedDistrict(z);if((bedCounts[district]||0)>=8)continue;
    if(Object.keys(places).length&&!Object.values(places).some(p=>Math.hypot(x-p.x,z-p.z)<100))continue;
    if(!detailClear(x,z)||beds.some(p=>Math.hypot(p.x-x,p.z-z)<17))continue;
    const green=greens.find(g=>inside(x,z,g.points));if(!green)continue;
    const long=2.4+rand()*1.1,wide=1.2+rand()*.45,points=[];
    for(let k=0;k<14;k++){const angle=k/14*Math.PI*2,scale=.89+rand()*.15,u=Math.cos(angle)*long*scale,v=Math.sin(angle)*wide*scale;points.push([x+tx*u-tz*v,z+tz*u+tx*v]);}
    if(!points.every(p=>inside(...p,green.points)&&detailClear(...p))||trees.some(t=>Math.hypot(t.x-x,t.z-z)<long+.8))continue;
    const bed={x,z,points,sourceGreenId:green.id,source:'Interpretive planting beside mapped path'};beds.push(bed);bedCounts[district]=(bedCounts[district]||0)+1;
    const count=5+Math.floor(rand()*4),palette=beds.length%3;
    for(let k=0;k<count&&shrubs.length<220;k++){
     const u=(k/(count-1)-.5)*long*1.45,v=(rand()-.5)*wide*.8;
     shrubs.push({x:x+tx*u-tz*v,z:z+tz*u+tx*v,height:.42+rand()*.35,width:.65+rand()*.35,rotation:rand()*Math.PI*2,palette});
    }
    for(let k=0;k<12&&perennials.length<360;k++){
     const angle=rand()*Math.PI*2,u=Math.cos(angle)*long*(.62+rand()*.25),v=Math.sin(angle)*wide*(.65+rand()*.18);
     perennials.push({x:x+tx*u-tz*v,z:z+tz*u+tx*v,height:.28+rand()*.36,rotation:rand()*Math.PI*2,palette:beds.length%4===0?1:0});
    }
   }
  }
 }}
 // Small shaded planting pockets soften grove edges around the heritage routes.
 // These are authored gardens inside source greens, not surveyed flower beds.
 const heritageCenters=[[64,-148],[64,14],[109,-52],[86,117],[52,114],[204,36]];
 for(const t of trees){
  if(beds.length>=42)break;
  if(!heritageCenters.some(p=>Math.hypot(t.x-p[0],t.z-p[1])<58))continue;
  for(let attempt=0;attempt<4;attempt++){
   const angle=rand()*Math.PI*2,radius=t.r*(.6+rand()*.35),x=t.x+Math.cos(angle)*radius,z=t.z+Math.sin(angle)*radius;
   if(!nearPaths(x,z,12)||!detailClear(x,z)||beds.some(b=>Math.hypot(b.x-x,b.z-z)<8))continue;
   const green=greens.find(g=>inside(x,z,g.points));if(!green)continue;
   const long=1.45+rand()*.75,wide=.85+rand()*.3,tx=Math.cos(angle),tz=Math.sin(angle),points=[];
   for(let k=0;k<16;k++){const theta=k*Math.PI/8,scale=.9+rand()*.09,u=Math.cos(theta)*long*scale,v=Math.sin(theta)*wide*scale;points.push([x+u*tx-v*tz,z+u*tz+v*tx]);}
   if(!points.every(p=>inside(...p,green.points)&&detailClear(...p))||trees.some(q=>Math.hypot(q.x-x,q.z-z)<long+1))continue;
   beds.push({x,z,points,sourceGreenId:green.id,source:'Authored understory pocket inside mapped green'});
   for(let j=0;j<4&&shrubs.length<280;j++){const u=(j/3-.5)*long*1.25;shrubs.push({x:x+tx*u,z:z+tz*u,height:.32+rand()*.28,width:.6+rand()*.3,rotation:rand()*Math.PI*2,palette:beds.length%3});}
   for(let j=0;j<10&&perennials.length<560;j++){const theta=j*2.4,u=Math.cos(theta)*long*.77,v=Math.sin(theta)*wide*.72;perennials.push({x:x+tx*u-tz*v,z:z+tz*u+tx*v,height:.22+rand()*.28,rotation:rand()*Math.PI*2,palette:beds.length%3===0?1:0});}
   break;
  }
 }
 // A few scattered leaf shapes under crowns add local ground scale without a
 // lawn-wide repeated carpet. They never spill onto pedestrian surfaces.
 for(const t of trees){if(leafLitter.length>=1100)break;for(let i=0;i<7&&leafLitter.length<1100;i++){
  const angle=rand()*Math.PI*2,radius=.8+rand()*t.r*1.1,x=t.x+Math.cos(angle)*radius,z=t.z+Math.sin(angle)*radius;
  if(!detailClear(x,z)||!greens.some(g=>inside(x,z,g.points)))continue;
  leafLitter.push({x,z,scale:.08+rand()*.06,rotation:rand()*Math.PI*2,palette:t.color===2?1:0});
 }}
 return {trees,circles,groundcover,benches,lamps,greens,beds,shrubs,perennials,leafLitter,authoredZones,districtCounts,attribution:'Mapped OSM points retained where inside the playable area; original interpretive planting/furniture constrained by OSM green, road and path geometry plus explicitly authored pedestrian-verge zones where landuse coverage is missing; not a tree inventory or surveyed design.'};
}

// Original fine leafy sprigs for low planting. These replace solid green lobes
// and wide triangular blades; foliage.js owns the separate tree canopies.
function plantingTexture(kind){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d');
 let seed=kind==='shrub'?475:932;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 c.lineCap='round';
 const stems=kind==='shrub'?7:5;
 for(let j=0;j<stems;j++){
  const endX=50+j*(156/(stems-1)),endY=20+random()*55;
  c.strokeStyle=kind==='shrub'?'#788765':'#a7ad79';c.lineWidth=kind==='shrub'?1.6:1;
  c.beginPath();c.moveTo(128,250);c.quadraticCurveTo(115+(endX-128)*.5,140,endX,endY);c.stroke();
  if(kind!=='shrub'&&j%2===0){
   for(let petal=0;petal<5;petal++){const a=petal*Math.PI*2/5;c.fillStyle='#eee4c4';c.beginPath();c.ellipse(endX+Math.cos(a)*3,endY+Math.sin(a)*3,2.2,3,a,0,Math.PI*2);c.fill();}
   c.fillStyle='#bca15c';c.beginPath();c.arc(endX,endY,1.7,0,Math.PI*2);c.fill();
  }
  const count=kind==='shrub'?12:7;
  for(let k=0;k<count;k++){
   const t=(k+1)/(count+1),x=128+(endX-128)*t,y=250+(endY-250)*t,side=k%2?1:-1;
   c.save();c.translate(x+side*(kind==='shrub'?5:3),y);c.rotate(side*(.65+random()*.4));
   c.fillStyle=['#ced9af','#aebe8f','#e1e4bf','#b7ca99'][k%4];c.beginPath();c.ellipse(0,-3,kind==='shrub'?4+random()*2:2,kind==='shrub'?7+random()*3:7,0,0,Math.PI*2);c.fill();
   c.strokeStyle='#78916455';c.lineWidth=.55;c.beginPath();c.moveTo(0,3);c.lineTo(0,-8);c.stroke();c.restore();
  }
 }
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;return texture;
}

// Shared alpha-cut sprigs preserve an airy, leafy silhouette at eye height.
// No extra blockers/lights; at most seven instanced batches and <25k triangles at the expanded garden budget.
export function addCampusLandscapeDetail(scene,plan,{add,mat,textureFactory=plantingTexture}){
 // A shallow opacity rim blends earth into grass instead of a hard dark disk.
 // Beds are authored star-shaped rings; feathering stays inside their clear bounds.
 if(mat){const earth=mat('@campusMulch');if(!earth.userData.gardenFeather){
  const original=earth.onBeforeCompile;earth.transparent=true;earth.depthWrite=false;
  earth.onBeforeCompile=shader=>{original?.(shader);shader.vertexShader='attribute float gardenOpacity; varying float vGardenOpacity;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGardenOpacity=gardenOpacity;');
   shader.fragmentShader='varying float vGardenOpacity;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>','#include <alphamap_fragment>\ndiffuseColor.a*=smoothstep(0.,.8,vGardenOpacity);');};
  earth.customProgramCacheKey=()=> 'campus-garden-feather-1';earth.userData.gardenFeather=true;
 }}
 for(const bed of plan.beds){
  const positions=[],uv=[],opacity=[],n=bed.points.length,inner=bed.points.map(p=>[bed.x+(p[0]-bed.x)*.76,bed.z+(p[1]-bed.z)*.76]);
  const triangle=(a,b,c,alpha)=>{for(const [i,p]of [a,b,c].entries()){positions.push(p[0],.016,p[1]);uv.push(p[0],p[1]);opacity.push(alpha[i]);}};
  // Reorder by polygon winding so the feather surface always faces upward.
  const winding=bed.points.reduce((s,a,i)=>{const b=bed.points[(i+1)%n];return s+a[0]*b[1]-b[0]*a[1];},0);
  for(let i=0;i<n;i++){const j=(i+1)%n,a=winding>0?j:i,b=winding>0?i:j;
   triangle([bed.x,bed.z],inner[a],inner[b],[1,1,1]);triangle(inner[a],bed.points[a],bed.points[b],[1,0,0]);triangle(inner[a],bed.points[b],inner[b],[1,0,1]);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('gardenOpacity',new THREE.Float32BufferAttribute(opacity,1));g.computeVertexNormals();add(g,'@campusMulch');
 }
 const dummy=new THREE.Object3D();
 function instances(geometry,items,material,transform){
  if(!items.length)return;const mesh=new THREE.InstancedMesh(geometry,material,items.length);
  items.forEach((p,i)=>{dummy.position.set(p.x,.025,p.z);dummy.rotation.set(0,p.rotation,0);dummy.scale.set(1,1,1);transform(p,dummy);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.castShadow=false;mesh.receiveShadow=true;addSpatialInstances(scene,mesh);
 }
 const shrubTexture=textureFactory('shrub'),herbTexture=textureFactory('herb'),card=new THREE.PlaneGeometry(1,1);
 const shrubCards=plan.shrubs.flatMap((p,i)=>Array.from({length:12},(_,j)=>{
  const angle=j*2.4+i*.37,radius=Math.sqrt(j/12)*p.width*.28,height=p.height*(.78+Math.abs(Math.sin(i*8.3+j))*.36);
  return {...p,x:p.x+Math.cos(angle)*radius,z:p.z+Math.sin(angle)*radius,height,width:p.width*.75,rotation:angle};
 }));
 for(let palette=0;palette<3;palette++)instances(card,shrubCards.filter(p=>p.palette===palette),new THREE.MeshStandardMaterial({map:shrubTexture,color:['#6f8656','#8b9c62','#647e5d'][palette],alphaTest:.32,side:THREE.DoubleSide,roughness:1}),
  (p,d)=>{d.position.y+=p.height*.5;d.scale.set(p.width,p.height,1);});
 const herbCards=plan.perennials.flatMap((p,i)=>Array.from({length:3},(_,j)=>({...p,rotation:j*Math.PI/3+i*.37})));
 for(let palette=0;palette<2;palette++)instances(card,herbCards.filter(p=>p.palette===palette),new THREE.MeshStandardMaterial({map:herbTexture,color:palette?'#a6a577':'#7c945e',alphaTest:.32,side:THREE.DoubleSide,roughness:1}),
  (p,d)=>{d.position.y+=p.height*.5;d.scale.set(.3,p.height,1);});
 const leafGeometry=new THREE.BufferGeometry();leafGeometry.setAttribute('position',new THREE.Float32BufferAttribute([-.45,0,0,0,0,-.8,.45,0,0,.45,0,0,0,0,.8,-.45,0,0],3));leafGeometry.computeVertexNormals();
 for(let palette=0;palette<2;palette++)instances(leafGeometry,plan.leafLitter.filter(p=>p.palette===palette),new THREE.MeshStandardMaterial({color:palette?'#9f8051':'#8d8b5c',side:THREE.DoubleSide,roughness:1}),
  (p,d)=>d.scale.setScalar(p.scale));
 return {beds:plan.beds.length,shrubs:plan.shrubs.length,perennials:plan.perennials.length,leafLitter:plan.leafLitter.length};
}

// Small original campus furnishings, batched through the world's box collector.
// Exact positions, orientation and designs are not surveyed installations.
export function addCollegeFurniture(plan,{box,circles,banner=()=>{},lampModel=null}) {
 function local(origin,rotation,x,y,z,w,h,d,material){
  const c=Math.cos(rotation),s=Math.sin(rotation);
  box(origin.x+x*c+z*s,y,origin.z-x*s+z*c,w,h,d,material,rotation);
 }
 for(const bench of plan.benches){
  const part=(...args)=>local(bench,bench.rotation,...args);
  for(let slat=0;slat<5;slat++)part(0,.52,-.27+slat*.135,2.05,.065,.105,'@campusWood');
  for(let slat=0;slat<4;slat++)part(0,.79+slat*.14,.34,2.05,.105,.065,'@campusWood');
  for(const side of [-1,1]){
   part(side*.72,.25,0,.085,.5,.52,'@campusIron');
   part(side*.72,.76,.34,.08,1.0,.08,'@campusIron');
   part(side*.92,.72,0,.06,.06,.57,'@campusIron');
   part(side*.92,.60,-.22,.06,.27,.06,'@campusIron');
  }
  circles.push({x:bench.x,z:bench.z,r:1.15});
 }
 for(const lamp of plan.lamps){
  const part=(...args)=>local(lamp,lamp.rotation,...args);
  if(lampModel)lampModel(lamp);
  else {part(0,2.7,0,.14,5.4,.14,'#35483f');part(0,5.5,0,.4,.6,.4,'#dfd6b8');}
  // Identifying scenery: R and RUTGERS are drawn by the shared banner helper.
  banner({x:lamp.x,z:lamp.z,y:3.83,rotation:lamp.rotation,offset:.43,width:.74,height:1.25});
  part(.44,4.49,0,.9,.045,.045,'#35483f');
  circles.push({x:lamp.x,z:lamp.z,r:.22});
 }
}
