import * as THREE from 'three';
import {addSpatialInstances} from './spatial-instances.js';

// Original procedural broadleaf trees. Crown forms and species-like variation
// are art direction, not a claim about Rutgers' current tree inventory.
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}

// A tree remains stable when the planting plan is reordered or expanded.
// The pure structure plan supports geometry-budget checks without a canvas.
export function planFoliageTree(t){
 if(t.pilot===true)return planPilotFoliageTree(t);
 const rand=random((Math.round(t.x*100)*73856093^Math.round(t.z*100)*19349663^410)>>>0);
 const r=t.r,h=t.h,form=Math.floor(rand()*3),angle=rand()*Math.PI*2;
 const spread=form===1?.87:form===2?1.04:1,vertical=form===1?1.15:form===2?.85:1;
 const lean=[(rand()-.5)*r*.13,(rand()-.5)*r*.13];
 const origin=[t.x,0,t.z],fork=[t.x+lean[0]*.7,h*.43,t.z+lean[1]*.7];
 const crown=[t.x+lean[0],h*.91,t.z+lean[1]],branches=[],lobes=[];
 const trunkRadius=Math.min(.34,.22+r*.018);
 branches.push({points:[origin,[t.x+lean[0]*.18,h*.2,t.z+lean[1]*.18],fork,[crown[0],h*.76,crown[2]],[crown[0]+r*.08,h*.99,crown[2]-r*.04]],radii:[trunkRadius*1.12,trunkRadius,trunkRadius*.76,.12,.025],sides:9});
 const count=5+Math.floor(rand()*2);
 for(let i=0;i<count;i++){
  const a=angle+i*2.399963+rand()*.45,reach=r*(.32+rand()*.15)*spread;
  const center=[crown[0]+Math.cos(a)*reach,crown[1]+(rand()-.47)*r*.48,crown[2]+Math.sin(a)*reach];
  const size=[r*(.44+rand()*.08)*spread,r*(.46+rand()*.1)*vertical,r*(.42+rand()*.1)*spread];
  lobes.push({center,size});
  const start=[fork[0],h*(.43+rand()*.17),fork[2]],bend=[t.x+Math.cos(a)*reach*.37,h*.73,t.z+Math.sin(a)*reach*.37];
  branches.push({points:[start,bend,center,[center[0]+Math.cos(a)*r*.18,center[1]+r*.2,center[2]+Math.sin(a)*r*.18]],radii:[.13+rand()*.035,.095,.042,.008],sides:7});
  const side=a+(rand()>.5?1:-1)*(.65+rand()*.4);
  branches.push({points:[bend,[center[0]+Math.cos(side)*r*.07,center[1]-r*.04,center[2]+Math.sin(side)*r*.07],[center[0]+Math.cos(side)*r*.31,center[1]+r*.1,center[2]+Math.sin(side)*r*.31]],radii:[.045,.023,.005],sides:5});
 }
 lobes.push({center:[crown[0],crown[1]+r*.22,crown[2]],size:[r*.52,r*.52*vertical,r*.5]});
 const leaves=[],leafCount=r<3.6?220:240;
 for(let i=0;i<leafCount;i++){
  const l=lobes[i%lobes.length],a=rand()*Math.PI*2,v=rand()*2-1,d=Math.cbrt(rand()),s=Math.sqrt(1-v*v);
  leaves.push({position:[l.center[0]+Math.cos(a)*s*d*l.size[0],l.center[1]+v*d*l.size[1],l.center[2]+Math.sin(a)*s*d*l.size[2]],rotation:[Math.acos(rand()*2-1),rand()*Math.PI*2,rand()*Math.PI*2],scale:r*(.44+rand()*.12),tint:.86+rand()*.23});
 }
 return {branches,leaves,form};
}

// The Mall study uses original spreading, upright and young broadleaf forms.
// All dimensions/species are interpreted; a mapped trunk coordinate is retained.
// Low trunks fit the existing .32m collision radius. Scaffold branches start
// above head height so the broader crowns can overhang the walking paths.
export function planPilotFoliageTree(t){
 const rand=random((Math.round(t.x*100)*73856093^Math.round(t.z*100)*19349663^91477)>>>0);
 const form=Math.floor(rand()*5),spreading=form<3,upright=form===3;
 const r=t.r*(spreading?1:upright?.79:.72),h=t.h*(spreading?.9:upright?1.04:.77),phase=rand()*Math.PI*2;
 const branches=[],lobes=[],leaves=[],crowns=[];
 const lean=[(rand()-.5)*r*.16,(rand()-.5)*r*.16],forkY=Math.max(2.65,h*(spreading?.27:.36));
 const fork=[t.x+lean[0]*.3,forkY,t.z+lean[1]*.3],leader=[t.x+lean[0],h*.82,t.z+lean[1]];
 branches.push({points:[[t.x,0,t.z],[t.x,.28,t.z],[t.x+lean[0]*.08,2.15,t.z+lean[1]*.08],fork,leader,[leader[0]+r*.07,h*.96,leader[2]-r*.04]],radii:[.285,.235,.205,.17,.062,.008],sides:12,smooth:true});
 const count=spreading?(form===2?6:5):5;
 for(let i=0;i<count;i++){
  const angle=phase+i*2.399963+(rand()-.5)*.45;
  const reach=r*(spreading?.52:upright?.43:.46)*( .82+rand()*.32 );
  const level=h*(spreading?.67:upright?.72:.71)+(i%3-1)*h*.085+(rand()-.5)*h*.06;
  const end=[t.x+lean[0]+Math.cos(angle)*reach,level,t.z+lean[1]+Math.sin(angle)*reach];
  const bend=[t.x+Math.cos(angle)*reach*.5,forkY+(level-forkY)*.49,t.z+Math.sin(angle)*reach*.5];
  const start=[fork[0],forkY+(i%3)*.31,fork[2]];
  branches.push({points:[start,bend,end,[end[0]+Math.cos(angle)*r*.18,end[1]+h*.085,end[2]+Math.sin(angle)*r*.18]],radii:[.145+rand()*.022,.105,.043,.007],sides:9,smooth:true});
  const side=angle+(i%2?-.74:.74),split=[end[0]+Math.cos(side)*r*.23,end[1]+h*.065,end[2]+Math.sin(side)*r*.23];
  branches.push({points:[bend,[end[0]-Math.cos(angle)*r*.1,end[1]-h*.015,end[2]-Math.sin(angle)*r*.1],split],radii:[.047,.022,.004],sides:7,smooth:true});
  // Separated terminal clusters expose the scaffold between masses. They are
  // elliptical in plan but irregular in height, rather than one opaque sphere.
  const mainLobe={center:end,size:[r*(.34+rand()*.10),h*(upright?.22:.17),r*(.31+rand()*.11)]};
  lobes.push(mainLobe);crowns.push({...mainLobe,rotation:[rand()*.3,rand()*Math.PI,rand()*.3],tint:.86+rand()*.18});
  if(i%2===0)lobes.push({center:split,size:[r*.24,h*.13,r*.25]});
 }
 const top={center:[leader[0],h*.94,leader[2]],size:[r*.35,h*.16,r*.32]};
 lobes.push(top);crowns.push({...top,rotation:[0,phase,0],tint:1.02});
 // Solid painted clusters carry the canopy volume. Fewer, quieter perimeter
 // sprays keep the silhouette leafy without layering hundreds of noisy cards.
 const leafCount=spreading?96:upright?84:72;
 for(let i=0;i<leafCount;i++){
  const l=lobes[i%lobes.length],a=rand()*Math.PI*2,v=rand()*2-1,d=.68+Math.cbrt(rand())*.32,s=Math.sqrt(1-v*v);
  const scale=t.r*(.14+rand()*.075);
  const position=[l.center[0]+Math.cos(a)*s*d*l.size[0],l.center[1]+v*d*l.size[1],l.center[2]+Math.sin(a)*s*d*l.size[2]];
  position[1]=Math.max(2.6+scale*.71,position[1]);
  // Surface-aligned sprays follow each terminal cluster instead of sticking
  // randomly through it. Their local tangent softens the visible crown edge.
  const normal=new THREE.Vector3(Math.cos(a)*s,v*.8+.22,Math.sin(a)*s).normalize();
  const rotation=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),normal));
  rotation.z+=(rand()-.5)*.7;
  leaves.push({position,rotation:[rotation.x,rotation.y,rotation.z],scale,tint:.9+rand()*.15});
 }
 // Each terminal volume is an open cluster of actual curved leaf surfaces.
 // There is no opaque ellipsoid skin underneath the foliage.
 const clusteredCrowns=crowns.map((c,index)=>({...c,size:[c.size[0]*.93,c.size[1]*.79,c.size[2]*.93],tint:c.tint*(.97+index%3*.02)}));
 return {branches,leaves,crowns:clusteredCrowns,form,pilot:true};
}

// Tapered tubes follow a bent axis instead of repeated straight six-pronged forks.
function limbGeometry({points,radii,sides,smooth=false}){
 const vertices=[],uv=[],indices=[],up=new THREE.Vector3(0,1,0);
 let p=points.map(v=>new THREE.Vector3(...v)),widths=radii;
 if(smooth){
  const curve=new THREE.CatmullRomCurve3(p,false,'centripetal'),steps=(p.length-1)*2;
  p=curve.getPoints(steps);for(const v of p)v.y=Math.max(points[0][1],v.y);
  widths=p.map((_,i)=>{const t=i/steps*(radii.length-1),j=Math.min(radii.length-2,Math.floor(t));return THREE.MathUtils.lerp(radii[j],radii[j+1],t-j);});
 }
 for(let i=0;i<p.length;i++){
  const tangent=p[Math.min(i+1,p.length-1)].clone().sub(p[Math.max(0,i-1)]).normalize();
  const turn=new THREE.Quaternion().setFromUnitVectors(up,tangent);
  for(let j=0;j<=sides;j++){
   const a=j/sides*Math.PI*2,v=new THREE.Vector3(Math.cos(a)*widths[i],0,Math.sin(a)*widths[i]).applyQuaternion(turn).add(p[i]);
   vertices.push(...v.toArray());uv.push(j/sides,i/(p.length-1));
   if(i&&j){const n=i*(sides+1)+j;indices.push(n,n-sides-2,n-1,n,n-sides-1,n-sides-2);}
  }
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
 if(smooth){const n=geometry.attributes.normal;for(let i=0;i<p.length;i++){const a=i*(sides+1),b=a+sides,v=new THREE.Vector3().fromBufferAttribute(n,a).add(new THREE.Vector3().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);}}
 return geometry;
}

function leafSprayTexture(kind,pilot=false){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),rand=random(9137+kind*1147);
 const paints=pilot?['#e4ecd1','#dce8c5','#edf0dc','#d5e4bd','#dce7c7']:['#dce4c6','#b9c99e','#edf0d9','#cad7b2','#aaba93'];
 const leaf=(x,y,a,length)=>{
  g.save();g.translate(x,y);g.rotate(a);g.fillStyle=paints[Math.floor(rand()*paints.length)];g.beginPath();
  if(kind===2){
   g.moveTo(0,-length*.6);g.lineTo(length*.2,-length*.22);g.lineTo(length*.42,-length*.26);g.quadraticCurveTo(length*.5,0,length*.25,length*.17);g.quadraticCurveTo(length*.23,length*.45,0,length*.53);g.quadraticCurveTo(-length*.27,length*.3,-length*.3,length*.09);g.lineTo(-length*.43,-length*.21);g.lineTo(-length*.17,-length*.23);
  }else{const w=kind===1?.31:.39;g.moveTo(0,-length*.6);g.bezierCurveTo(length*w,-length*.45,length*w,length*.23,0,length*.55);g.bezierCurveTo(-length*w,length*.24,-length*w,-length*.38,0,-length*.6);}
  g.closePath();g.fill();g.strokeStyle=pilot?'#7e976228':'#6d805653';g.lineWidth=.8;g.beginPath();g.moveTo(0,-length*.43);g.lineTo(0,length*.42);g.stroke();g.restore();
 };
 // Overlapping, irregular broadleaf clusters rather than paired leaf rows on
 // a long stem: the latter read as feather/comb silhouettes at grazing angles.
 // Short internal twigs stay translucent and are covered by the leaf masses.
 const clusters=[
  {x:241,y:256,rx:129,ry:163,count:43},
  {x:338,y:190,rx:94,ry:116,count:32},
  {x:158,y:157,rx:93,ry:102,count:31},
  {x:304,y:365,rx:104,ry:83,count:30},
  {x:150,y:338,rx:76,ry:87,count:22}
 ];
 for(const cluster of clusters){
  g.strokeStyle='#929c7033';g.lineWidth=.8;g.beginPath();g.moveTo(cluster.x-12,cluster.y+18);g.quadraticCurveTo(cluster.x+5,cluster.y,cluster.x+13,cluster.y-18);g.stroke();
  for(let i=0;i<Math.ceil(cluster.count*(pilot?.35:1));i++){
   const a=rand()*Math.PI*2,r=Math.sqrt(rand()),x=cluster.x+Math.cos(a)*r*cluster.rx,y=cluster.y+Math.sin(a)*r*cluster.ry;
   const size=pilot?56+rand()*22:28+rand()*17;leaf(x,y,a+(rand()-.5)*2,size);
  }
 }
 const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;return texture;
}

// Original open leaf-cluster geometry. Overlapping bowed leaves carry the
// crown silhouette itself, rather than painting leaves onto an opaque balloon.
// One shared mesh serves all terminal volumes, keeping draw calls bounded.
function pilotCrownGeometry(){
 const vertices=[],colors=[],indices=[],rand=random(51087),color=new THREE.Color();
 const leafCount=176;
 for(let i=0;i<leafCount;i++){
  const y=1-2*(i+.5)/leafCount,a=i*2.399963+(rand()-.5)*.35,ring=Math.sqrt(1-y*y),radius=.52+Math.cbrt(rand())*.56;
  const radial=new THREE.Vector3(Math.cos(a)*ring,y,Math.sin(a)*ring),center=radial.clone().multiplyScalar(radius);
  center.x*=1+.15*Math.sin(a*3+y*2);center.z*=1+.14*Math.cos(a*4-y*3);
  const normal=radial.clone().add(new THREE.Vector3((rand()-.5)*.9,.22+(rand()-.5)*.8,(rand()-.5)*.9)).normalize();
  const side=new THREE.Vector3().crossVectors(normal,new THREE.Vector3(.15,1,.08)).normalize(),up=new THREE.Vector3().crossVectors(normal,side).normalize();
  const width=.115+rand()*.055,length=width*(1.03+rand()*.37),base=vertices.length/3;
  const shade=.76+rand()*.35+Math.max(0,y)*.045;
  color.setRGB(shade*.98,shade,shade*.94);
  vertices.push(...center.clone().addScaledVector(normal,.036).toArray());colors.push(color.r,color.g,color.b);
  for(let j=0;j<6;j++){
   const theta=j*Math.PI/3,edge=center.clone().addScaledVector(side,Math.cos(theta)*width).addScaledVector(up,Math.sin(theta)*length).addScaledVector(normal,-.018);
   vertices.push(...edge.toArray());colors.push(color.r*.96,color.g*.96,color.b*.96);
   indices.push(base,base+1+j,base+1+(j+1)%6);
  }
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

// One cache per world: chunking must not repaint the same leaf atlases or
// rebuild the sculpted crown geometry for each spatial cell. The world owns
// these resources; streamed chunks must not individually dispose them.
export function createFoliageResources(){
 return {leafGeometry:null,crownGeometry:null,textures:new Map(),leafMaterials:new Map(),crownMaterials:new Map()};
}

export function addFoliage(scene,trees,mat,add,heightAt=()=>0,resources=createFoliageResources()){
 const palettes=['#a1b17c','#b9b580','#bca06d','#99ae7d'],pilotPalettes=['#a7bd85','#b8c388','#c4ac77','#9ebd8c'],dummy=new THREE.Object3D(),tint=new THREE.Color();
 const groups=Array.from({length:8},()=>[]),crowns=Array.from({length:4},()=>[]);
 for(const t of trees){
  if(!Number.isFinite(t.h)||t.h<1||!Number.isFinite(t.r)||t.r<=0)continue;
  const plan=planFoliageTree(t),col=((t.color??3)%4+4)%4,sampledHeight=heightAt(t.x,t.z),groundHeight=Number.isFinite(sampledHeight)?sampledHeight:0;
  // The whole tree rests at its trunk elevation. Sampling each crown/leaf on
  // a slope would distort its silhouette or detach foliage from the branches.
  for(const branch of plan.branches){const g=limbGeometry(branch);g.translate(0,groundHeight,0);g.userData.grounded=true;add(g,'@bark');}
  groups[col+(plan.pilot?4:0)].push(...plan.leaves.map(leaf=>({...leaf,position:[leaf.position[0],leaf.position[1]+groundHeight,leaf.position[2]]})));
  if(plan.pilot)crowns[col].push(...plan.crowns.map(c=>({...c,center:[c.center[0],c.center[1]+groundHeight,c.center[2]]})));
 }
 const geometry=resources.leafGeometry??=new THREE.PlaneGeometry(1,1),textures=resources.textures;
 for(let group=0;group<8;group++){
  if(!groups[group].length)continue;
  const pilot=group>=4,col=group%4,kind=col%3,key=kind+(pilot?3:0);
  if(!textures.has(key))textures.set(key,leafSprayTexture(kind,pilot));
  if(!resources.leafMaterials.has(group))resources.leafMaterials.set(group,new THREE.MeshStandardMaterial({map:textures.get(key),color:(pilot?pilotPalettes:palettes)[col],alphaTest:pilot?.44:.42,side:THREE.DoubleSide,roughness:1,emissive:pilot?'#8b9b67':'#72805a',emissiveIntensity:pilot?.055:.09}));
  const material=resources.leafMaterials.get(group);
  const leaves=new THREE.InstancedMesh(geometry,material,groups[group].length);leaves.name=(pilot?'Mall pilot broadleaf canopy ':'Campus broadleaf canopy ')+col;
  groups[group].forEach((leaf,i)=>{dummy.position.set(...leaf.position);dummy.rotation.set(...leaf.rotation);dummy.scale.setScalar(leaf.scale);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);tint.setRGB(leaf.tint,leaf.tint,leaf.tint);leaves.setColorAt(i,tint);});
  leaves.castShadow=true;leaves.receiveShadow=true;leaves.userData.grounded=true;addSpatialInstances(scene,leaves);
 }
 if(crowns.some(c=>c.length)){
  const core=resources.crownGeometry??=pilotCrownGeometry();
  for(let col=0;col<4;col++){
   if(!crowns[col].length)continue;
   if(!resources.crownMaterials.has(col))resources.crownMaterials.set(col,new THREE.MeshStandardMaterial({vertexColors:true,color:pilotPalettes[col],side:THREE.DoubleSide,roughness:1}));
   const material=resources.crownMaterials.get(col);
   const mesh=new THREE.InstancedMesh(core,material,crowns[col].length);mesh.name='Mall pilot sculpted crown '+col;
   crowns[col].forEach((c,i)=>{dummy.position.set(...c.center);dummy.rotation.set(...c.rotation);dummy.scale.set(c.size[0]*.94,c.size[1]*.94,c.size[2]*.94);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);tint.setRGB(c.tint,c.tint,c.tint);mesh.setColorAt(i,tint);});
   mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.grounded=true;addSpatialInstances(scene,mesh);
  }
 }
}
