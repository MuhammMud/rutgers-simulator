import * as THREE from 'three';
import {inside,segmentDistance} from './physics.js';

// Source footprints and supplied heights remain the foundation. Facades,
// entrances, material families and unspecified roof forms are original urban
// context interpretations, not surveys of individual buildings or businesses.
const tones=['#b8aa8d','#ad9c82','#c4b89b','#a6aaa0','#b6b8a7'];
const trims=['#d6ceb9','#c9c5b1','#babda9'];
const hash=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return (n^(n>>>16))>>>0;};
function heightMetres(value){if(value===undefined)return null;const n=parseFloat(value);if(!(n>0))return null;return /ft|feet|'/i.test(String(value))?n*.3048:n;}
function ringArea(p){return Math.abs(p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-b[0]*a[1];},0))/2;}
function meshFace(points,add,material){
 const positions=[],uv=[];
 for(let i=1;i<points.length-1;i++)for(const p of [points[0],points[i],points[i+1]]){positions.push(...p);uv.push(p[0],p[2]);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,material);
}
function edgeOf(p,index,box){
 const a=p[index],b=p[(index+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),tx=dx/length,tz=dz/length;
 let nx=tz,nz=-tx;if(inside((a[0]+b[0])/2+nx*.08,(a[1]+b[1])/2+nz*.08,p)){nx=-nx;nz=-nz;}
 return {index,length,tx,tz,nx,nz,mid:[(a[0]+b[0])/2,(a[1]+b[1])/2],
  point(u,depth=0){return [a[0]+tx*u+nx*depth,a[1]+tz*u+nz*depth];},
  block(u,y,w,h,d,color,offset=.08){const q=this.point(u,offset);box(q[0],y,q[1],d,h,w,color,Math.atan2(dx,dz));}
 };
}
function nearestStreet(edges,roads){
 let choice=null;
 for(const e of edges)for(const road of roads)for(let i=1;i<road.points.length;i++){
  const a=road.points[i-1],b=road.points[i],dx=b[0]-a[0],dz=b[1]-a[1],den=dx*dx+dz*dz;
  if(den<.01)continue;
  const t=Math.max(0,Math.min(1,((e.mid[0]-a[0])*dx+(e.mid[1]-a[1])*dz)/den)),qx=a[0]+dx*t-e.mid[0],qz=a[1]+dz*t-e.mid[1];
  const distance=segmentDistance(...e.mid,a,b),outward=qx*e.nx+qz*e.nz;
  if(outward<-.2)continue;
  const facing=outward/Math.max(1,distance),score=distance+(1-facing)*16+(e.length<5?8:0);
  if(!choice||score<choice.score)choice={edge:e,road,distance,score};
 }
 return choice;
}

// Modest original gable/hip silhouettes only on small rectangular source bodies.
// Complicated notches keep their exact flat cap, never an invented bounding roof.
function smallRoof(p,h,residential,roofShape,variant,add,wall){
 const points=p.filter((a,i)=>i===0||Math.hypot(a[0]-p[i-1][0],a[1]-p[i-1][1])>.08);
 if(points.length!==4||roofShape==='flat'||!residential&&roofShape!=='gabled'&&roofShape!=='hipped')return false;
 const lengths=points.map((a,i)=>Math.hypot(a[0]-points[(i+1)%4][0],a[1]-points[(i+1)%4][1]));
 const axis=lengths.indexOf(Math.max(...lengths)),a=points[axis],b=points[(axis+1)%4],l=lengths[axis],tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;
 const center=[points.reduce((s,p)=>s+p[0],0)/4,points.reduce((s,p)=>s+p[1],0)/4],local=points.map(p=>[(p[0]-center[0])*tx+(p[1]-center[1])*tz,-(p[0]-center[0])*tz+(p[1]-center[1])*tx]);
 const u=Math.max(...local.map(p=>Math.abs(p[0]))),v=Math.max(...local.map(p=>Math.abs(p[1])));
 if(v<1||u>18||ringArea(points)/(4*u*v)<.995)return false;
 const rise=Math.min(3.1,Math.max(1.05,v*.48)),at=(x,y,z)=>[center[0]+tx*x-tz*z,y,center[1]+tz*x+tx*z],eave=h+.15;
 const hip=roofShape==='hipped'||!roofShape&&variant%3===0;
 const ridgeHalf=hip?Math.max(.3,u-v*.72):u;
 const cap=new THREE.CylinderGeometry(.055,.055,ridgeHalf*2,6);cap.rotateZ(Math.PI/2);cap.rotateY(-Math.atan2(tz,tx));cap.translate(center[0],eave+rise+.015,center[1]);add(cap,'@campusSlate');
 if(hip){
  const r0=at(-ridgeHalf,eave+rise,0),r1=at(ridgeHalf,eave+rise,0);
  const corners=[at(-u,eave,-v),at(u,eave,-v),at(u,eave,v),at(-u,eave,v)];
  for(const face of [[corners[0],r0,r1,corners[1]],[corners[1],r1,corners[2]],[corners[2],r1,r0,corners[3]],[corners[3],r0,corners[0]]])meshFace(face,add,'@campusSlate');
 }else{
  const r0=at(-u,eave+rise,0),r1=at(u,eave+rise,0),corners=[at(-u,eave,-v),at(u,eave,-v),at(u,eave,v),at(-u,eave,v)];
  for(const face of [[corners[0],r0,r1,corners[1]],[corners[2],r1,r0,corners[3]]])meshFace(face,add,'@campusSlate');
  for(const face of [[corners[3],r0,corners[0]],[corners[1],r1,corners[2]]])meshFace(face,add,wall);
 }
 return true;
}

export function buildContext(b,{polygon,box,add,roads=[]}){
 const source=b.points,p=source.slice(0,-1),tags=b.tags,kind=tags.building;
 if(p.length<3)return;
 const area=ringArea(p),variant=hash(Number(b.id)||0),institutional=!!tags['rutgers:building_no']||['university','school','hospital','dormitory','church','cathedral'].includes(kind);
 // OSM may call a multi-storey deck building=garage. Parking use takes
 // precedence over the small service-garage model; untagged decks retain the
 // existing provisional three-level fallback, not a surveyed height.
 const parking=kind==='parking'||tags.parking==='multi-storey';
 const service=!parking&&(['garage','garages','shed','roof','walkway','bridge'].includes(kind)||area<28);
 const residential=!service&&!institutional&&(['house','detached','residential','terrace','apartments'].includes(kind)||area<300&&!tags.shop&&!tags.amenity);
 const edges=p.map((_,i)=>edgeOf(p,i,box)).filter(e=>e.length>.08),street=nearestStreet(edges,roads);
 const front=street?.edge||edges.reduce((a,b)=>a.length>b.length?a:b),mainStreet=/Easton Avenue|George Street|Hamilton Street|French Street/.test(street?.road.tags?.name||'');
 const mixedUse=!service&&!institutional&&kind!=='house'&&(!!tags.shop||mainStreet&&street.distance<24&&area>100);
 const taggedLevels=parseFloat(tags['building:levels']),levels=Number.isFinite(taggedLevels)&&taggedLevels>0?taggedLevels:service?1:parking?3:kind==='apartments'?4:residential?(variant%5===0?3:2):institutional?3:area>1000?4:3;
 const taggedHeight=heightMetres(tags.height),h=taggedHeight??Math.max(2.8,levels*(residential?3:3.3)),floors=Math.max(1,Math.min(12,Math.round(levels))),floorHeight=h/floors;
 if(kind==='bridge'){
  // Elevated building links must not become ground-level sheds. OSM layer is
  // ordering, not metres; absent vertical measurements use a stated 3.3m
  // clearance and the existing estimated storey height. Height is total top
  // elevation above ground, whereas building:levels describes storey count.
  const minLevel=parseFloat(tags['building:min_level']);
  const base=heightMetres(tags.min_height)??(Number.isFinite(minLevel)&&minLevel>0?minLevel*3.3:3.3);
  const top=taggedHeight??base+Math.max(2.8,levels*3.3);
  polygon(source,base,Math.max(.3,top-base),'@campusBrick');
  polygon(source,Math.max(top,base+.3)+.015,0,'#626b65');
  return;
 }
 const plaster=residential&&variant%4<2,wall=parking?'#4d5956':institutional?'@campusBrick':mixedUse?(variant%3===0?'@campusBrickWarm':'@campusBrick'):plaster?tones[variant%tones.length]:residential?'@campusBrickWarm':variant%3===0?'@campusWhitewashedBrick':'@campusBrickWarm';
 const trim=trims[variant%trims.length],metal='#3e5150';
 polygon(source,.12,h,wall);polygon(source,h+.13,0,'#626b65');
 const pitched=!service&&taggedHeight===null&&smallRoof(p,h,residential,tags['roof:shape'],variant,add,wall);
 for(const e of edges){
  if(e.length<.4)continue;
  e.block(e.length/2,.29,e.length,.34,.14,'#8c8979',.055);
  e.block(e.length/2,h-.10,e.length,.15,.17,metal,.07);
  e.block(e.length/2,h+.08,e.length+.025,pitched?.17:.24,.26,trim,.10);
  if(!service)e.block(e.length/2,h-.32,e.length,.12,.20,plaster?trim:'#aaa48e',.075);
 }
 if(parking){
  for(const e of edges){if(e.length<1)continue;for(let level=1;level<floors;level++)e.block(e.length/2,level*floorHeight,e.length,.30,.30,'#a6aa9d',.13);const columns=Math.min(18,Math.max(1,Math.ceil(e.length/6.5)));for(let k=0;k<=columns;k++)e.block(k*e.length/columns,h/2,.42,h-.15,.32,'#9fa697',.14);}
  return;
 }
 if(service){
  if(front.length>2.4){front.block(front.length/2,1.15,Math.min(3,front.length-.8),2,.11,'#596961',.09);for(let y=.5;y<2;y+=.35)front.block(front.length/2,y,Math.min(2.9,front.length-.9),.035,.13,'#8e9786',.12);}
  return;
 }
 const detailedEdge=e=>e.index===front.index||e.length<front.length*1.1&&(e.tx*front.tx+e.tz*front.tz)**2<.2;
 function window(e,u,y,w,wh,detail=false,storefront=false){
  const shadow='#344544',frame=storefront?metal:trim;
  e.block(u,y,w+.12,wh+.12,.085,shadow,.045);
  e.block(u,y,w,wh,.06,'@campusGlass',.105);
  if(detail){
   for(const side of [-1,1])e.block(u+side*(w/2+.025),y,.065,wh+.17,.14,frame,.17);
   e.block(u,y-wh/2-.055,w+.25,.12,.30,trim,.15);
   e.block(u,y+wh/2+.06,w+.18,.12,.18,frame,.14);
   if(!storefront)e.block(u,y-wh*.05,w,.045,.10,trim,.18);
   if(institutional||w>1.6)e.block(u,y,.045,wh,.12,frame,.18);
  }
 }
 for(const e of edges){
  if(e.length<2.5)continue;
  const detail=detailedEdge(e),facade=e.index===front.index,spacing=residential?3.4:institutional?4.1:4.0,columns=Math.max(1,Math.min(24,Math.floor((e.length-.7)/spacing))),bay=(e.length-.7)/columns;
  const doorBay=variant%columns;
  for(let k=0;k<columns;k++)for(let floor=0;floor<floors;floor++){
   const u=.35+(k+.5)*bay,y=.22+(floor+.53)*floorHeight;
   if(facade&&floor===0&&k===doorBay)continue;
   const shop=facade&&floor===0&&mixedUse,w=Math.min(shop?2.9:residential?1.18:institutional?1.48:1.66,bay-.5),wh=Math.min(shop?2.45:residential?1.65:2.05,floorHeight-.8);
   if(w>.4&&wh>.5)window(e,u,y,w,wh,detail,shop);
   if(facade&&residential&&!plaster&&variant%7===0&&floor>0&&w>.8){for(const side of [-1,1])e.block(u+side*(w/2+.21),y,.26,wh,.075,'#576957',.11);}
  }
  if(facade){
   const u=.35+(doorBay+.5)*bay,doorW=Math.min(residential?1.04:1.52,bay-.25),doorH=Math.min(2.45,floorHeight-.5);
   e.block(u,doorH/2+.19,doorW+.27,doorH+.22,.10,'#334343',.06);
   e.block(u,doorH/2+.17,doorW,doorH,.07,residential?'@campusWood':'@campusGlass',.12);
   for(const side of [-1,1])e.block(u+side*(doorW/2+.065),doorH/2+.18,.11,doorH+.2,.20,trim,.18);
   e.block(u,doorH+.25,doorW+.35,.15,.25,trim,.16);
   if(residential){e.block(u,doorH*.7,doorW*.65,doorH*.28,.04,'@campusGlass',.17);e.block(u,.15,doorW+.6,.12,.58,'#b0ab97',.25);}
   else e.block(u,doorH*.46,.045,doorH*.45,.055,trim,.19);
   e.block(u+doorW*.28,1.06,.045,.14,.065,'#b2ae8f',.21);
   if(mixedUse){
    e.block(e.length/2,floorHeight-.13,e.length,.36,.29,variant%2?'#4b6258':'#7e5550',.17);
    if(variant%4===0)e.block(e.length/2,floorHeight-.40,Math.max(1,e.length-.3),.13,.75,'#4c645b',.36);
   }else if(institutional&&e.length>10){e.block(u,doorH+.55,doorW+1.15,.16,.85,'#8c9488',.38);}
   if(plaster){for(const end of [.12,e.length-.12])e.block(end,h/2,.20,h-.4,.12,trim,.11);}
  }
  if(facade&&h<20)e.block(Math.max(.24,e.length-.24),h/2,.065,h-.25,.08,'#65726a',.24);
 }
}
