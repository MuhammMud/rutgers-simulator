import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { blocked, segmentDistance } from './physics.js';
import survey from '../public/data/scott-survey.json' with {type:'json'};

// Ground-level interpretation of the reviewed H-shaped Rutgers outline. The
// connector remains part of the overhead GIS/roof outline but is open below.
// Soffit/door values are photo-informed estimates, not LiDAR measurements.
export function scottGroundLayout(points=survey.selectedRuntimeFootprint.points){
 const p=points.map(q=>[...q]),front=p.slice(19,29),rear=[p[29],...p.slice(0,19)],passage=[p[18],p[19],p[28],p[29]];
 const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const columns=[];
 for(const t of [.12,.5,.88])for(const side of [0,1]){
  const a=lerp(p[19],p[18],t),b=lerp(p[28],p[29],t),q=lerp(a,b,side?.96:.04);columns.push({x:q[0],z:q[1],r:.25,kind:'architecture-column'});
 }
 return {front,rear,passage,columns,soffit:3.1,shellBase:-3.6,rearDoorBase:-2.15,
  passageAxis:[lerp(p[19],p[18],.31),lerp(p[28],p[29],.31)],
  interpretation:'Original GIS vertices partitioned at wing joins; opening and vertical clearances are photo-informed estimates.'};
}

// Scott pilot: Rutgers footprint and historical USGS roof measurements beneath
// original authored facade/landscape art. Facade/underpass heights remain
// interpretations; see REFERENCES.md and the source comparison in the review.
export function buildScott(b, api) {
 const {polygon,add,sign,edge}=api, p=b.points, e=edge(p,survey.selectedRuntimeFootprint.frontEdgeIndex), mid=9.3;
 const roof=survey.roofs, deck=roof.front.heightAboveEntranceM, height=deck+.22;
 const core=p.map(q=>[...q]),frontIndex=survey.selectedRuntimeFootprint.frontEdgeIndex;
 core[frontIndex]=e.point(0,-1.05);core[frontIndex+1]=e.point(e.length,-1.05);
 const origin=e.point(0,0),outward=[Math.sin(e.normal),Math.cos(e.normal)];
 const depth=q=>(q[0]-origin[0])*outward[0]+(q[1]-origin[1])*outward[1];
 // Clip the concave source outline into the front bar, connector and rear bar.
 // These partitions retain its exterior rather than replacing it with boxes.
 function clip(points,cut,keepFront){
  const result=[];for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length],da=depth(a)-cut,db=depth(b)-cut,ina=keepFront?da>=0:da<=0,inb=keepFront?db>=0:db<=0;
   if(ina)result.push(a);if(ina!==inb){const t=da/(da-db);result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
  }return result;
 }
 const {frontRearD:frontCut,connectorRearD:rearCut}=survey.runtimePartitions;
 const ground=scottGroundLayout(core);
 const sections=[{points:clip(core,frontCut,true),h:deck},
  {points:clip(clip(core,frontCut,false),rearCut,true),h:roof.connector.heightAboveEntranceM},
  {points:clip(core,rearCut,false),h:roof.rear.heightAboveEntranceM}];
 // Keep the three measured roof surfaces. Only their ground walls change:
 // the middle passage is clear, and both wings meet the independently graded site.
 const curves=[];
 for(const [start,c1,c2,end]of [[3,4,5,6],[13,14,15,16]]){
  const a=core[start],b=core[c1],c=core[c2],d=core[end];
  const curve=new THREE.CubicBezierCurve3(new THREE.Vector3(a[0],0,a[1]),new THREE.Vector3(b[0],0,b[1]),new THREE.Vector3(c[0],0,c[1]),new THREE.Vector3(d[0],0,d[1]));
  curves.push({start,end,points:curve.getPoints(16).map(q=>[q.x,q.z])});
 }
 const rearBody=[core[29]];
 for(let i=0;i<=18;i++){const c=curves.find(c=>c.start===i);if(c){rearBody.push(...c.points);i=c.end;}else rearBody.push(core[i]);}
 const piecesFor=points=>[
  {points:clip(points,frontCut,true),h:deck},
  {points:clip(clip(points,frontCut,false),rearCut,true),h:roof.connector.heightAboveEntranceM},
  {points:clip(points,rearCut,false),h:roof.rear.heightAboveEntranceM}];
 for(const body of [ground.front,rearBody])for(const part of piecesFor(body))if(part.points.length>=3)polygon(part.points,ground.shellBase,part.h-ground.shellBase,'@brickScott');
 for(const part of piecesFor(ground.passage))if(part.points.length>=3)polygon(part.points,ground.soffit,part.h-ground.soffit,'@brickScott');
 for(const part of sections)polygon(part.points,part.h+.012,0,'#55594f');
 for(const c of ground.columns){
  const g=new THREE.BoxGeometry(.34,ground.soffit-ground.shellBase,.34);g.translate(c.x,(ground.soffit+ground.shellBase)/2,c.z);add(g,'@scottStone');api.circles?.push(c);
 }
 // Paired lecture-hall ends are pale, smoothly rounded concrete, not glazing.
 // The faceted GIS boundary and measured roof remain intact above these returns.
 for(const curve of curves){
  const positions=[],uv=[];
  for(let j=1;j<curve.points.length;j++){
   const a0=curve.points[j-1],b0=curve.points[j],dx=b0[0]-a0[0],dz=b0[1]-a0[1],len=Math.hypot(dx,dz),a=[a0[0]+dz/len*.014,a0[1]-dx/len*.014],b=[b0[0]+dz/len*.014,b0[1]-dx/len*.014],y0=ground.shellBase,y1=roof.rear.heightAboveEntranceM;
   positions.push(a[0],y0,a[1],b[0],y1,b[1],b[0],y0,b[1],a[0],y0,a[1],a[0],y1,a[1],b[0],y1,b[1]);uv.push(j-1,0,j,y1-y0,j,0,j-1,0,j-1,y1-y0,j,y1-y0);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,'@scottStone');
 }

 const upper=survey.runtimeUpperVolume;
 const upperPoints=[e.point(upper.uMin,upper.dMax),e.point(upper.uMax,upper.dMax),e.point(upper.uMax,upper.dMin),e.point(upper.uMin,upper.dMin)];
 const upperHeight=roof.upper.heightAboveEntranceM;
 polygon(upperPoints,deck,upperHeight-deck,'@brickScott');polygon(upperPoints,upperHeight+.012,0,'#55594f');
 // Use local metre UVs so courses remain horizontal on this rotated facade.
 function block(u,y,w,h,depth,key,offset=0,target=e){
  const rounded=key==='@scottStone'&&Math.min(w,h,depth)>.1;
  const g=rounded?new RoundedBoxGeometry(w,h,depth,2,.018):new THREE.BoxGeometry(w,h,depth),pos=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal;
  for(let i=0;i<pos.count;i++)uv.setXY(i,Math.abs(n.getX(i))>.5?pos.getZ(i):pos.getX(i)+u,Math.abs(n.getY(i))>.5?pos.getZ(i)+offset:pos.getY(i)+y);
  if(key==='@scottMasonry'){
   const colors=[];for(let i=0;i<pos.count;i++){const altitude=pos.getY(i)+y,shade=.84+.16*Math.min(1,Math.max(0,altitude/2.4));colors.push(shade,shade,shade);}g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  }
  g.rotateY(target.normal);const q=target.point(u,offset);g.translate(q[0],y,q[1]);add(g,key);
 }
 const metal='@scottMetal', stone='@scottStone', glass='@scottGlass', brick='@scottMasonry';
 function frame(u,y,w,h){
  block(u,y,w+.13,h+.12,.08,'#292d29',-.14);
  block(u,y,w,h,.07,glass,-.09);
  for(const side of [-1,1]){
   block(u+side*(w/2+.035),y,.065,h+.14,.12,metal,-.035);
   block(u,y+side*(h/2+.035),w+.14,.065,.12,metal,-.035);
  }
  // Reference has horizontal lower opening lights, not the generic vertical grid.
  block(u,y-h*.24,w,.045,.13,metal,-.02);
  block(u,y-h/2-.10,w+.18,.10,.38,stone,.08);
 }
 const bays=[{u:6.2,w:1.52},{u:12.4,w:1.52},{u:16.5,w:1.52},
  ...[22.3,27.6,32.9,38.2,43.5].map(u=>({u,w:1.12}))];
 function pier(left,right){
  const cuts=[left,...[mid-4.1,mid+4.1].filter(x=>x>left&&x<right),right];
  for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1],b=cuts[i],u=(a+b)/2,entry=Math.abs(u-mid)<4.1,top=height,bottom=entry?3.48:.12;
   block(u,(top+bottom)/2,b-a,top-bottom,.66,brick,.12);
   block(u,top+.04,b-a+.04,.18,.53,'#777966',.21);
  }
 }
 let cursor=0;
 for(const {u,w:width} of bays){
  const left=u-width/2,right=u+width/2,tall=u>=18.6,top=height,inner=Math.abs(u-mid)<4.2,bottom=inner?3.48:.19;
  if(left>cursor)pier(cursor,left);
  block(u,(top-.18+bottom)/2,width,top-.18-bottom,.15,stone,-.25);
  if(tall){for(const y of [1.42,3.72,6.02])frame(u,y,width-.13,1.64);}
  else{frame(u,5.28,width-.13,2.40);if(!inner)frame(u,2.10,width-.13,2.42);}
  block(u,top-.1,width,.14,.22,'#646658',.15);
  cursor=right;
 }
 if(cursor<e.length)pier(cursor,e.length);
 // The measured upper roof sits behind the frontage. Its walls remain an
 // authored, restrained brick enclosure; the scan does not identify windows.
 for(let i=0;i<upperPoints.length;i++){
  const side=edge(upperPoints,i);side.block(side.length/2,upperHeight+.07,side.length+.12,.18,.34,'#777966',.06);
  for(let u=1.5;u<side.length-1;u+=6)block(u,(upperHeight+deck)/2,.20,upperHeight-deck,.12,brick,.035,side);
 }
 // Entrance overlay: two pairs of aluminium doors with a fixed central bay,
 // transom, push bars, handles and a dark soffit. Surface stays behind the jambs.
 const doorWidth=8.0, entranceHeight=3.05, recess=-1.08;
 block(mid,1.62,doorWidth+.16,entranceHeight+.2,.07,'#27362f',.44+recess);
 block(mid,3.32,doorWidth+.45,.18,1.55,'#66675b',-.25);
 for(let k=0;k<6;k++){
  const u=mid-doorWidth/2+(k+.5)*doorWidth/6, w=doorWidth/6;
  block(u,1.43,w-.08,2.48,.06,glass,.49+recess);
  for(const side of [-1,1])block(u+side*(w/2-.025),1.44,.052,2.68,.11,metal,.54+recess);
  block(u,2.79,w,.065,.11,metal,.54+recess);block(u,.12,w,.20,.13,metal,.54+recess);
  block(u,3.03,w-.08,.38,.055,glass,.48+recess);
  if(k<2||k>3){block(u,1.07,w-.06,.058,.16,metal,.6+recess);block(u+(k%2?-.42:.42),1.20,.035,.35,.18,metal,.64+recess);}
  block(u,3.25,w,.06,.12,metal,.53+recess);
 }
 // Conceal the source core only with opaque glazing; no fabricated interior.
 // A reference-specific center brick panel and serif building lettering.
 block(mid,(height+3.48)/2,4.68,height-3.48,.66,brick,.12);
 for(const side of [-1,1])block(mid+side*4.1,1.7,.18,3.2,1.5,brick,-.25);
 // Recessed circular soffit fixtures visible in the close reference photograph.
 for(const u of [mid-2.4,mid+2.4]){const fixture=new THREE.CylinderGeometry(.16,.16,.03,20);const q=e.point(u,-.25);fixture.translate(q[0],3.20,q[1]);add(fixture,'#3c4038');}

 const q=e.point(mid,.48);sign('SCOTT HALL',q[0],4.43,q[1],3.7,e.normal,null,'Georgia');
 const directory=e.point(mid+5.28,.48);sign('SCOTT HALL  /  RUTGERS',directory[0],2.31,directory[1],1.55,e.normal,'#783a37');
 // Side/rear facade patterns follow the 2013 FCA photo log. The historical
 // roof datum is unchanged; rear walls now extend below it to meet local terrain.
 for(let i=0;i<p.length-1;i++){
  if(i===frontIndex)continue;const side=edge(p,i);if(side.length<3)continue;
  const d=depth(side.point(side.length/2)),top=d>frontCut?deck:d>rearCut?roof.connector.heightAboveEntranceM:roof.rear.heightAboveEntranceM;
  side.block(side.length/2,top+.07,side.length,.18,.36,'#777969',.15);
  if(i<=17||i===29){
   // Lecture wings: quiet brick planes, deep piers and a few service doors.
   if([0,7,11,17].includes(i)){
    const count=Math.max(1,Math.round(side.length/5.5));
    for(let j=1;j<count;j++)block(j*side.length/count,(top+ground.shellBase)/2,.23,top-ground.shellBase,.22,brick,.1,side);
   }
   continue;
  }
  if(i===18||i===28){
   const count=4;
   for(let j=0;j<count;j++){
    const u=(j+.5)*side.length/count;
    side.block(u,(top+ground.soffit)/2,1.55,top-ground.soffit-.24,.14,'#c0ae8b',.1);
    for(const y of [4.85,8.15])api.window(side,u,y,1.38,2.3,'modern',.2);
   }
   continue;
  }
  if(i===frontIndex-2){block(side.length/2,top/2,side.length,top,.14,brick,.08,side);continue;}
  const count=Math.max(1,Math.floor(side.length/4.7)),levels=top<5?1:top<9?2:3;
  for(let j=0;j<count;j++){
   const u=(j+.5)*side.length/count;
   if(i===27&&Math.abs(u-3.3)<2.3)continue;
   side.block(u,top/2,1.5,top-.45,.14,'#c0ae8b',.1);
   for(let f=0;f<levels;f++)api.window(side,u,(f+.5)*top/levels,1.38,Math.min(2.1,top/levels-.8),'modern',.2);
  }
 }
 // Mall-facing lecture entrance: pale flat canopy with a louvered fascia above.
 // Positions use the central rear projection; height/ornament are authored.
 const rear=edge(p,9),rearMid=rear.length/2,rearBase=ground.rearDoorBase;
 const rearBlock=(u,y,w,h,d,key,offset=.2)=>block(u,y,w,h,d,key,offset,rear);
 rearBlock(rearMid,rearBase+1.43,9.5,2.86,.09,glass,.15);
 for(let j=0;j<=6;j++)rearBlock(rearMid-4.75+j*9.5/6,rearBase+1.43,.065,2.86,.14,metal,.24);
 for(const yy of [rearBase+.12,rearBase+2.35,rearBase+2.86])rearBlock(rearMid,yy,9.55,.065,.15,metal,.25);
 for(let j=0;j<6;j++){
  const u=rearMid-4.75+(j+.5)*9.5/6;
  rearBlock(u,rearBase+1.08,1.5,.06,.15,metal,.31);
 }
 rearBlock(rearMid,.94,10.9,.18,2.5,stone,1.05);
 rearBlock(rearMid,1.09,11.1,.09,2.62,'#777969',1.05);
 rearBlock(rearMid,1.65,10.55,.96,.13,stone,.19);
 for(let j=0;j<5;j++)rearBlock(rearMid,1.3+j*.16,10.1,.055,.18,'#7c8177',.31);
 for(const u of [rearMid-4.75,rearMid+4.75]){
  rearBlock(u,(.85+ground.shellBase)/2,.22,.85-ground.shellBase,.22,stone,2.05);
  const q=rear.point(u,2.05);api.circles?.push({x:q[0],z:q[1],r:.2,kind:'architecture-column'});
 }
 for(const u of [rearMid-3.2,rearMid,rearMid+3.2]){const g=new THREE.CylinderGeometry(.12,.12,.025,16),q=rear.point(u,1.05);g.translate(q[0],.835,q[1]);add(g,'#3c4038');}
 const rearSign=rear.point(rear.length-1.1,.48);sign('SCOTT HALL',rearSign[0],2.75,rearSign[1],1.9,rear.normal,null,'Georgia');
 for(const index of [6,16]){
  const end=edge(p,index),u=end.length/2;
  block(u,-1.2,1.25,2.3,.06,'#343c38',.14,end);
  block(u,.13,1.42,.12,.14,stone,.2,end);
  block(u,.5,.24,.16,.22,metal,.26,end);
 }
 // Secondary entrance at the rear corner of the front wing. The door is at the
 // front datum; the terrain module owns its localized stairs/ramp connection.
 const sideEntry=edge(p,27),sideU=3.3;
 block(sideU,1.48,3.25,2.96,.08,glass,.18,sideEntry);
 for(const u of [sideU-1.65,sideU,sideU+1.65])block(u,1.48,.07,3.02,.14,metal,.26,sideEntry);
 for(const yy of [.12,2.48,2.98])block(sideU,yy,3.35,.07,.14,metal,.26,sideEntry);
 block(sideU,1.08,3.2,.06,.16,metal,.31,sideEntry);
 block(sideU,3.15,3.7,.16,.6,stone,.3,sideEntry);
 // Quiet local roof finish: low parapets, a roof access strip and compact vents.
 // None exceed the existing measured upper-volume height.
 for(let u=3;u<e.length-3;u+=2.1)block(u,deck+.045,1.85,.055,.65,'#666a60',-3.3);
 for(const [u,d]of [[4,-56],[16,-59],[31,-55]]){
  const q=e.point(u,d);if(!insideScott(q))continue;
  const vent=new THREE.CylinderGeometry(.32,.24,.38,12);vent.translate(q[0],roof.rear.heightAboveEntranceM+.2,q[1]);add(vent,metal);
  const cap=new THREE.CylinderGeometry(.42,.42,.07,12);cap.translate(q[0],roof.rear.heightAboveEntranceM+.43,q[1]);add(cap,metal);
 }
 function insideScott(q){
  // Existing source outline is the roof-detail placement boundary.
  let yes=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>q[1])!==(p[j][1]>q[1])&&q[0]<(p[j][0]-p[i][0])*(q[1]-p[i][1])/(p[j][1]-p[i][1])+p[i][0])yes=!yes;return yes;
 }
 return {edge:e,mid,block,groundLayout:scottGroundLayout(p),rearEntry:{edge:9,u:rearMid,threshold:rearBase,canopyDepth:2.36,width:9.5},sideEntry:{edge:27,u:sideU,threshold:.08}};
}

export function landscapeScott(study,api){
 const {scene,add,mat,polygon,circles,polys,paths}=api,{edge:e,mid,block}=study;
 let seed=2214;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const point=(u,y,d)=>{const q=e.point(u,d);return new THREE.Vector3(q[0],y,q[1]);};
 const rect=(a,b,d1,d2,y,key)=>polygon([e.point(a,d1),e.point(b,d1),e.point(b,d2),e.point(a,d2)],y,0,key);
 // Broad entry connects to the mapped sidewalk. Joint spacing and planting are
 // an original landscape study, not a traced construction or accessibility plan.
 rect(mid-4.35,mid+4.35,-.75,12.6,.12,'#77786b');
 for(let row=0;row<8;row++)for(let col=0;col<3;col++){
  const u=mid-2.9+col*2.9,d=.10+row*1.66;
  block(u,.135,2.884,.055,1.644,(row+col)%3===0?'@scottConcreteWarm':'@scottConcrete',d);
 }

 // Decorative frontage projects beyond the source wall. Keep the camera outside
 // that physical surface without changing the preserved OSM building data.
 polys.push([e.point(0,-.05),e.point(e.length,-.05),e.point(e.length,.6),e.point(0,.6)]);
 const beds=[[1.0,mid-4.65],[mid+4.65,e.length-1.0]];
 const bedEdge=u=>2.9+.36*Math.sin(u*.36)+.18*Math.sin(u*1.05+.8);
 const nearPath=(q,r)=>paths.some(path=>path.points.some((p,j)=>j&&segmentDistance(q.x,q.z,path.points[j-1],p)<r));
 for(const [a,b] of beds){
  const outline=[e.point(a,.65),e.point(b,.65)];
  for(let u=b;u>a;u-=.35)outline.push(e.point(u,bedEdge(u)));outline.push(e.point(a,bedEdge(a)));
  polygon(outline,.055,0,'@scottMulch');
 }
 // One continuous lawn surface: broad color drift and a faded transition to the
 // existing grass, rather than a rectangular patch of uniformly spaced needles.
 const turfCanvas=document.createElement('canvas');turfCanvas.width=1024;turfCanvas.height=256;const tc=turfCanvas.getContext('2d');
 const turf=tc.createLinearGradient(0,0,0,256);turf.addColorStop(0,'#687a55');turf.addColorStop(.65,'#7f9063');turf.addColorStop(1,'#87966b');tc.fillStyle=turf;tc.fillRect(0,0,1024,256);
 for(let i=0;i<160;i++){const x=rand()*1024,y=rand()*256,r=10+rand()*80,g=tc.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%3?'#c1b67b10':'#3e644d18');g.addColorStop(1,'#ffffff00');tc.fillStyle=g;tc.fillRect(x-r,y-r,r*2,r*2);}
 const turfMap=new THREE.CanvasTexture(turfCanvas);turfMap.colorSpace=THREE.SRGBColorSpace;turfMap.anisotropy=8;
 const turfMaterial=new THREE.MeshStandardMaterial({map:turfMap,transparent:true,depthWrite:false,roughness:1});
 turfMaterial.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a *= smoothstep(0.,.025,vMapUv.x)*smoothstep(0.,.025,1.-vMapUv.x)*(1.-smoothstep(.65,1.,vMapUv.y));');};
 for(const [a,b] of beds){
  const positions=[],uvs=[],indices=[],cols=Math.ceil((b-a)*3),rows=15;
  for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
   const u=a+(b-a)*col/cols,edge=bedEdge(u),d=edge+(10.6-edge)*row/rows,q=point(u,.026,d);positions.push(q.x,q.y,q.z);uvs.push(col/cols,row/rows);
  }
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
   const k=row*(cols+1)+col,u=a+(b-a)*(col+.5)/cols,d=bedEdge(u)+(10.6-bedEdge(u))*(row+.5)/rows;
   if(nearPath(point(u,0,d),1.35))continue;indices.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,turfMaterial);mesh.material.side=THREE.DoubleSide;mesh.receiveShadow=true;scene.add(mesh);
 }
 const blade=new THREE.BufferGeometry();blade.setAttribute('position',new THREE.Float32BufferAttribute([-.012,0,0,.012,0,0,.006,.055,.014,-.006,.055,.014,.015,.10,.04],3));blade.setIndex([0,1,2,0,2,3,3,2,4]);blade.computeVertexNormals();
 const grass=new THREE.InstancedMesh(blade,new THREE.MeshStandardMaterial({color:'#99a17d',roughness:1,side:THREE.DoubleSide}),6000),grassDummy=new THREE.Object3D();let gi=0;
 for(let i=0;i<6000;i++){
  const bed=rand()<(beds[0][1]-beds[0][0])/beds.reduce((sum,[a,b])=>sum+b-a,0)?beds[0]:beds[1],u=bed[0]+rand()*(bed[1]-bed[0]),d=bedEdge(u)+rand()*5.2,q=point(u,.03,d);
  // Most blades belong to soft clumps at the bed edge, with sparse mown turf.
  if(nearPath(q,1.5)||rand()>.28+.55*Math.exp(-(d-bedEdge(u))*2))continue;
  grassDummy.position.copy(q);grassDummy.rotation.y=rand()*6.28;grassDummy.scale.setScalar(.35+rand()*.65);grassDummy.updateMatrix();grass.setMatrixAt(gi,grassDummy.matrix);grass.setColorAt(gi,new THREE.Color().setHSL(.19+rand()*.035,.16,.43+rand()*.1));gi++;
 }
 grass.count=gi;grass.receiveShadow=true;scene.add(grass);
 // Curved branches and small leaf sprays replace the pilot area's rigid forks.
 let plantGround=0;
 function branch(a,b,c,r){
  const curve=new THREE.QuadraticBezierCurve3(a,b,c),segments=r>.1?12:6,sides=r>.1?10:6,vertices=[],uv=[],indices=[];
  for(let i=0;i<=segments;i++){
   const t=i/segments,pos=curve.getPoint(t),direction=curve.getTangent(t).normalize();
   const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction),radius=r*(1-.87*t);
   for(let j=0;j<=sides;j++){
    const a=j/sides*Math.PI*2,v=new THREE.Vector3(Math.cos(a)*radius,0,Math.sin(a)*radius).applyQuaternion(q).add(pos);vertices.push(...v.toArray());uv.push(j/sides,t*3);
    if(i<segments&&j<sides){const k=i*(sides+1)+j;indices.push(k,k+sides+1,k+1,k+1,k+sides+1,k+sides+2);}
   }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.translate(0,plantGround,0);g.userData.grounded=true;add(g,'@bark');return curve;
 }
 // Three authored leaf-spray shapes, shared by instanced canopy cards. Larger
 // coherent sprays replace the old cloud of tiny isolated ellipses.
 const textures=[];
 for(let variant=0;variant<3;variant++){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');
  for(let twig=0;twig<5;twig++){
   const angle=twig*1.5+variant*.6,startX=128+(rand()-.5)*40,startY=128+(rand()-.5)*30;
   const endX=128+Math.cos(angle)*95,endY=128+Math.sin(angle)*95;
   ctx.strokeStyle='#777e6244';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(startX,startY);ctx.quadraticCurveTo(startX+35,endY,endX,endY);ctx.stroke();
   for(let leaf=0;leaf<7;leaf++){
    const t=.14+leaf*.12,x=startX+(endX-startX)*t+(leaf%2?11:-11),y=startY+(endY-startY)*t+(rand()-.5)*12;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle+(leaf%2?.65:-.65));
    const w=variant===1?6:8,h=variant===2?10:13;
    ctx.fillStyle=['#c6c9ac','#b6c0a0','#cdd0b5'][Math.floor(rand()*3)];ctx.beginPath();ctx.moveTo(0,-h);ctx.bezierCurveTo(w,-h*.4,w,h*.35,0,h);ctx.bezierCurveTo(-w,h*.2,-w,-h*.5,0,-h);ctx.fill();ctx.restore();
   }
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;textures.push(texture);
 }
 const cards=[],contacts=[],colors=['#adad72','#85936b','#b09864','#64795b','#9ba37a'];
 function crown(center,rx,ry,rz,count,size,color=0){
  for(let i=0;i<count;i++){
   const a=rand()*6.28,z=rand()*2-1,r=Math.cbrt(rand()),s=Math.sqrt(1-z*z);
   cards.push({p:center.clone().add(new THREE.Vector3(Math.cos(a)*s*r*rx,z*r*ry+plantGround,Math.sin(a)*s*r*rz)),normal:new THREE.Vector3(Math.cos(a)*s,z+.3,Math.sin(a)*s).normalize(),size:size*(.65+rand()*.65),rot:[rand()*Math.PI,rand()*6.28,rand()*Math.PI],shade:.80+.16*(z+1)/2+rand()*.035,color});
  }
 }
 // Historical canopy clusters guide scale and street-side spacing. Trunks and
 // full leafy crowns are authored interpretations, not inventory measurements.
 for(const {u,d,heightM:h,radiusM:r} of survey.canopyCandidates){
  const base=point(u,.13,d);if(blocked(base.x,base.z,polys,circles,.65))continue;
  if(paths.some(path=>path.points.some((p,i)=>i&&segmentDistance(base.x,base.z,path.points[i-1],p)<1.7)))continue;
  plantGround=api.heightAt?.(base.x,base.z)||0;
  circles.push({x:base.x,z:base.z,r:.31});
  const lean=new THREE.Vector3(Math.sin(u*.47)*.55,0,Math.cos(u*.31)*.42);
  const trunkTop=base.clone().add(lean).add(new THREE.Vector3(0,h*(.5+.07*rand()),0));
  const trunkCurve=branch(base,base.clone().addScaledVector(lean,-.3).add(new THREE.Vector3(0,h*.28,0)),trunkTop,.27+r*.026);
  for(let root=0;root<5;root++){
   const angle=root*1.26+u,tip=base.clone().add(new THREE.Vector3(Math.cos(angle)*.7,-.04,Math.sin(angle)*.7));
   branch(base.clone().add(new THREE.Vector3(0,.18,0)),base.clone().lerp(tip,.65),tip,.12);
  }
  for(let j=0;j<8;j++){
   const a=j*2.399+rand()*.65,start=trunkCurve.getPoint(.35+j*.075),spread=r*(.45+rand()*.42);
   const end=base.clone().add(new THREE.Vector3(Math.cos(a)*spread,h*(.66+rand()*.27),Math.sin(a)*spread));
   branch(start,start.clone().lerp(end,.45).add(new THREE.Vector3(-.25,-.4,.25)),end,.16-j*.012);
   for(let k=0;k<3;k++){
    const tip=end.clone().add(new THREE.Vector3(Math.cos(a+k)*1.2,.25+rand()*.65,Math.sin(a+k)*1.2));branch(end,end.clone().lerp(tip,.5),tip,.033);
   }
   const color=u<mid?0:1;
   crown(end,r*(.32+rand()*.18),.85+rand()*.6,r*.40,64,1.5,j===3?2:color);
  }
  crown(trunkTop.clone().add(new THREE.Vector3(.4,h*.37,-.2)),r*.6,1.35,r*.62,115,1.5,u<mid?0:1);
  contacts.push({p:base,rx:1.65,rz:1.4,y:.045+plantGround});
  // Mulch ring: low detail, clear collider for the physical trunk.
  const ringPoints=[];for(let k=0;k<28;k++){const a=k/28*Math.PI*2,r=.85+rand()*.18;ringPoints.push([base.x+Math.cos(a)*r,base.z+Math.sin(a)*r]);}polygon(ringPoints,.035,0,'@scottMulch');
 }
 // Deliberate drifts with gaps: low spreading forms, taller loose shrubs and
 // small companion clumps. Spacing is composed rather than a repeated hedge.
 for(const [u,d,rx,h,color] of [[2.0,1.6,.9,.5,3],[3.4,2.0,.7,.28,4],[15.0,1.45,1.0,.5,3],[18.8,1.6,1.4,.74,3],[21.4,2.1,.85,.38,4],[27.3,1.7,1.7,.5,3],[30.1,1.4,1.0,.34,4],[34.4,1.6,1.25,.65,3],[40.5,1.5,1.5,.72,3],[44.0,1.6,.9,.38,4]]){
  const base=point(u,.06,d);plantGround=api.heightAt?.(base.x,base.z)||0;
  for(let lobe=0;lobe<4;lobe++){
   const a=lobe*2.4,center=base.clone().add(new THREE.Vector3(Math.cos(a)*rx*.42,h*(.6+rand()*.3),Math.sin(a)*.3));
   crown(center,rx*.65,h*.65,.55,28,.54,color);
  }
  contacts.push({p:base,rx:rx*1.1,rz:.85,y:.065+plantGround});
 }
 // Loose, multi-stem deciduous planting echoes the entrance reference's shrubs.
 for(const u of [2.3,17.0,35.0]){
  const base=point(u,.06,1.7),h=u<mid?2.5:u<25?2.9:2.1;plantGround=api.heightAt?.(base.x,base.z)||0;
  for(let stem=0;stem<5;stem++){
   const a=stem*2.4,end=base.clone().add(new THREE.Vector3(Math.cos(a)*.8,h*(.72+rand()*.3),Math.sin(a)*.65));
   branch(base,base.clone().lerp(end,.55).add(new THREE.Vector3(Math.cos(a)*.3,-.3,0)),end,.048);
   for(let k=0;k<3;k++){const tip=end.clone().add(new THREE.Vector3(Math.cos(a+k)*.5,.25+rand()*.4,Math.sin(a+k)*.5));branch(end,end.clone().lerp(tip,.5),tip,.014);}
   crown(end,.65,.58,.7,23,.70,u<mid?2:4);
  }
  contacts.push({p:base,rx:1.3,rz:1.15,y:.065+plantGround});
 }
 // Groundcover blades and sparse fallen leaves gather near planting and the
 // soil edge, leaving the central route clear. All are batched by material.
 const groundcover=[],litter=[];
 for(const [a,b] of beds)for(let i=0;i<190;i++){
  const u=a+rand()*(b-a),d=.8+rand()*(bedEdge(u)-.9),q=point(u,.07,d);q.y+=api.heightAt?.(q.x,q.z)||0;
  const size=.025+rand()*.04,angle=rand()*6.28;
  litter.push(q.x-size,q.y,q.z,q.x+size,q.y,q.z,q.x+Math.sin(angle)*size,q.y+.008,q.z+size*1.5);
  if(i%4===0){for(let blade=0;blade<7;blade++){
   const a=angle+blade*.9,h=.16+rand()*.22,tip=q.clone().add(new THREE.Vector3(Math.cos(a)*h*.7,h,Math.sin(a)*h*.7)),w=.022;
   groundcover.push(q.x-w,q.y,q.z,q.x+w,q.y,q.z,tip.x,tip.y,tip.z);
  }}
 }
 for(const [vertices,key] of [[litter,'#94805c'],[groundcover,'#798365']]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.computeVertexNormals();g.userData.grounded=true;add(g,key);}
 const dummy=new THREE.Object3D();
 for(let variant=0;variant<3;variant++){
  const group=cards.filter(c=>c.color%3===variant),material=new THREE.MeshStandardMaterial({map:textures[variant],alphaTest:.4,alphaToCoverage:true,side:THREE.DoubleSide,roughness:1});
  // Smooth crown-level normals give each canopy a continuous light gradient.
  material.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec3 leafNormal;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal = leafNormal;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  const geometry=new THREE.PlaneGeometry(1,1),leafNormals=new Float32Array(group.length*3),mesh=new THREE.InstancedMesh(geometry,material,group.length);
  group.forEach((c,i)=>{dummy.position.copy(c.p);dummy.rotation.set(...c.rot);dummy.scale.setScalar(c.size);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);c.normal.clone().applyQuaternion(dummy.quaternion.clone().invert()).toArray(leafNormals,i*3);mesh.setColorAt(i,new THREE.Color(colors[c.color]).multiplyScalar(c.shade));});geometry.setAttribute('leafNormal',new THREE.InstancedBufferAttribute(leafNormals,3));mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.grounded=true;scene.add(mesh);
 }
 // Soft, static contact shade grounds planting without a screen-space AO pass.
 const contactCanvas=document.createElement('canvas');contactCanvas.width=contactCanvas.height=128;
 const cc=contactCanvas.getContext('2d'),fade=cc.createRadialGradient(64,64,8,64,64,64);fade.addColorStop(0,'rgba(29,34,22,.5)');fade.addColorStop(.4,'rgba(29,34,22,.25)');fade.addColorStop(1,'rgba(29,34,22,0)');cc.fillStyle=fade;cc.fillRect(0,0,128,128);
 const contactMap=new THREE.CanvasTexture(contactCanvas);contactMap.colorSpace=THREE.SRGBColorSpace;
 const shadow=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:contactMap,transparent:true,depthWrite:false,toneMapped:false}),contacts.length);
 contacts.forEach((c,i)=>{dummy.position.set(c.p.x,c.y,c.p.z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(c.rx,c.rz,1);dummy.updateMatrix();shadow.setMatrixAt(i,dummy.matrix);});shadow.renderOrder=2;shadow.userData.grounded=true;scene.add(shadow);
 // Local reflection capture includes this scene's trees and opposite buildings.
 // It is generated once; no recurring reflection render cost while walking.
 return renderer=>{
  const target=new THREE.WebGLCubeRenderTarget(128,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const camera=new THREE.CubeCamera(.3,160,target);camera.position.copy(point(mid,4,5));camera.position.y+=api.heightAt?.(camera.position.x,camera.position.z)||0;
  const hidden=[];scene.traverse(o=>{if(o.isMesh&&o.material===mat('@scottGlass')){hidden.push(o);o.visible=false;}});
  camera.update(renderer,scene);hidden.forEach(o=>o.visible=true);mat('@scottGlass').envMap=target.texture;mat('@scottGlass').envMapIntensity=1.15;mat('@scottGlass').needsUpdate=true;
 };
}
