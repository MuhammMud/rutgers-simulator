import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';

// Original photo-informed exterior. The Fall 2026 Rutgers map establishes
// location; 2013 FCA/Commons and a 2020-published entrance photo inform detail.
// Heights and internal partitions are estimates, not measured as-built data.
const ID=251381915;
const clean=p=>{const q=p.map(v=>[...v]);if(Math.hypot(q[0][0]-q.at(-1)[0],q[0][1]-q.at(-1)[1])<.01)q.pop();return q;};
function clip(p,fn){const out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],va=fn(a),vb=fn(b),ia=va>=-1e-8,ib=vb>=-1e-8;if(ia)out.push(a);if(ia!==ib){const t=va/(va-vb);out.push(a.map((v,k)=>v+(b[k]-v)*t));}}return out.filter((q,i)=>!i||Math.hypot(q[0]-out[i-1][0],q[1]-out[i-1][1])>1e-7);}
export function planHurtado(b){
 if(b.id!==ID)return null;
 const sourceOutline=clean(b.points),rear=createLandmarks({}).edge(sourceOutline,6),o=rear.point(0),t=rear.point(1),n=rear.point(0,1);
 const frame={at:(u,d=0)=>rear.point(u,d),local:q=>[(q[0]-o[0])*(t[0]-o[0])+(q[1]-o[1])*(t[1]-o[1]),(q[0]-o[0])*(n[0]-o[0])+(q[1]-o[1])*(n[1]-o[1])]};
 const local=sourceOutline.map(frame.local),solid=clip(local,q=>q[1]+41.2),canopyLocal=clip(local,q=>-41.2-q[1]);
 const world=p=>p.map(q=>frame.at(...q));
 const main=world(clip(clip(solid,q=>q[0]+.2),q=>14.4-q[0])),west=world(clip(solid,q=>-.2-q[0])),east=world(clip(solid,q=>q[0]-14.4));
 const volumes=[{kind:'main',points:main,height:10.95},{kind:'west-wing',points:west,height:3.75},{kind:'east-wing',points:east,height:3.75}];
 const frontPoints=[frame.at(14.4,-41.2),frame.at(-.2,-41.2),frame.at(-.2,-36),frame.at(14.4,-36)],front=createLandmarks({}).edge(frontPoints,0);
 const posts=[[1.3,-48.65],[12.1,-48.62],[1.3,-42.25],[12.1,-42.25]].map(([u,d])=>({point:frame.at(u,d),radius:.19}));
 const postFootprints=posts.map(p=>Array.from({length:8},(_,i)=>[p.point[0]+Math.cos(i*Math.PI/4)*p.radius,p.point[1]+Math.sin(i*Math.PI/4)*p.radius]));
 const frontU=front.length*.5,frontEntry={name:'main',frame:front,u:frontU,point:front.point(frontU,.16),threshold:.08,width:3.4,doorOffset:.16};
 const rearEntry={name:'rear',edgeIndex:6,frame:rear,u:rear.length*.49,point:rear.point(rear.length*.49,.15),threshold:.08,width:2.2,doorOffset:.15};
 return {sourceOutline,frame,volumes,frontPoints,canopy:{points:world(canopyLocal),roofBase:3.53,roofTop:3.79,clearance:3.53,posts,groundOpen:true},anchor:front.point(frontU,2),entry:frontEntry,entries:{front:frontEntry,rear:rearEntry},groundFootprints:[main,west,east,...postFootprints],reviewSpawn:frame.at(18,-49),accuracy:'Unchanged source XY. Building partitions, heights and entrance dimensions are photo-informed estimates; historical front screen and basement excavations deferred.'};
}
export function buildHurtado(b,api){
 const plan=planHurtado(b);if(!plan)return false;
 const {box,polygon,add,sign=()=>{}}=api,{edge}=createLandmarks(api),brick='@campusBrickWarm',glass='@campusGlass',pale='#ddd9c7',metal='#acb8b4',blue='#88aeb4',red='#884b3f',roof='#78817b';
 const front=edge(plan.frontPoints,0),rear=edge(plan.sourceOutline,6),at=plan.frame.at;
 // Foundation extends below the rigid first-floor datum. Terrain can expose
 // more brick at the rear without a manufactured whole-building platform.
 for(const v of plan.volumes){
  polygon(v.points,-2.5,2.58,brick);polygon(v.points,.08,v.height-.08,brick);
  polygon(v.points,v.height,.12,roof);
  for(let i=0;i<v.points.length;i++){
   const e=edge(v.points,i);if(e.length<.1)continue;
   e.block(e.length/2,v.height-.04,e.length+.08,.18,.38,pale,.10);
   e.block(e.length/2,v.height-.24,e.length,.075,.20,'#a5a997',.10);
  }
 }
 function ribbon(e,u,y,w,h=1.53,{panel=false}={}){
  e.block(u,y,w,h,.07,panel?blue:glass,.10);
  for(const side of[-1,1]){e.block(u+side*w/2,y,.055,h+.12,.13,metal,.15);e.block(u,y+side*h/2,w+.08,.055,.14,metal,.15);}
  if(!panel){e.block(u,y-.34,w,.045,.11,metal,.17);e.block(u,y,.045,h,.11,metal,.17);}
 }
 // Horizontal window bands on the high bar. The low wings obscure the ground
 // floor near its southern end; upper ribbons continue above those roofs.
 const main=plan.volumes[0].points;
 for(let i=0;i<main.length;i++){
  const e=edge(main,i),a=plan.frame.local(e.point(0)),c=plan.frame.local(e.point(e.length));
  if(e.length<4||Math.abs(a[1]-c[1])<5)continue;
  const count=Math.max(1,Math.round(e.length/2.85)),bay=(e.length-.56)/count;
  for(let k=0;k<count;k++){
   const u=.28+(k+.5)*bay,d=plan.frame.local(e.point(u))[1];
   for(const y of[2.05,5.5,8.95]){
    if(y<3&&d<-27.1)continue;
    ribbon(e,u,y,bay-.055,1.62);
    // Quiet pale blinds and occasional ventilation panels avoid identical bays.
    if((k+Math.round(y))%7===0)e.block(u+bay*.23,y+.22,bay*.38,.47,.04,'#b8c5bd',.19);
   }
  }
  // Vertical end glazing/spandrel panels are characteristic of this building.
  const end=a[1]>c[1]?.45:e.length-.45;
  for(const y of[3.75,7.2])e.block(end,y,.81,1.69,.08,blue,.12);
 }
 // The main south end has a broad upper window ribbon and an otherwise calm
 // brick field with small building lettering over the much lower canopy.
 const frontBays=8,bw=(front.length-1.0)/frontBays;
 for(let k=0;k<frontBays;k++)ribbon(front,.5+(k+.5)*bw,8.95,bw-.04,1.62);
 // Full front references place lettering on brick, not the canopy fascia.
 // Its higher authored position keeps it readable over the estimated canopy
 // depth from street level; 6.4m is a readability estimate, not surveyed height.
 const lettering=front.point(front.length*.5,.17);sign('THE HURTADO HEALTH CENTER',lettering[0],6.4,lettering[1],7.2,front.normal,null,'Arial','#eee8d7');
 function door(e,u,base,w,h=2.5){
  e.block(u,base+h/2,w+.22,h+.18,.11,'#424f4b',.10);
  e.block(u,base+h/2,w,h,.08,glass,.18);
  for(const side of[-1,1]){e.block(u+side*w/2,base+h/2,.085,h+.1,.16,pale,.22);e.block(u,base+(side+1)*h/2,w,.09,.16,pale,.22);}
  e.block(u,base+h/2,.08,h,.18,pale,.23);
  for(const side of[-1,1])e.block(u+side*w*.25,base+.95,w*.43,.055,.11,pale,.26);
 }
 door(front,plan.entries.front.u,.08,3.4);
 const nearDoor=front.point(plan.entries.front.u+2.15,.22);sign('MAIN ENTRANCE',nearDoor[0],1.65,nearDoor[1],1.15,front.normal,'#526653','Arial','#f0ebdc');
 // Open source canopy: roof and slender physical columns only. No wall or
 // basement extrusion spans its covered driveway. Historical screen deferred.
 polygon(plan.canopy.points,plan.canopy.roofBase,.26,pale);
 polygon(plan.canopy.points,plan.canopy.roofTop+.015,0,roof);
 for(let i=0;i<plan.canopy.points.length;i++){
  const e=edge(plan.canopy.points,i);if(e.length<.1)continue;
  e.block(e.length/2,3.69,e.length,.18,.14,pale,.01);
 }
 for(const p of plan.canopy.posts){
  const g=new THREE.CylinderGeometry(p.radius,p.radius,3.79,14);g.translate(p.point[0],1.635,p.point[1]);add(g,red);
  const collar=new THREE.CylinderGeometry(p.radius+.035,p.radius+.035,.1,14);collar.translate(p.point[0],.03,p.point[1]);add(collar,'#a7a99a');
 }
 for(const u of[1.3,12.1]){
  const a=at(u,-41.2),c=at(u,-48.5),e=edge([a,c,at(u+.2,-48.5),at(u+.2,-41.2)],0);
  e.block(e.length/2,3.32,e.length,.42,.25,red,0);
 }
 // Main end's restrained rear exit and tall blue end-panel bays. Its visible
 // stair/landing belongs to the shared approach planner, not decorative boxes.
 door(rear,plan.entries.rear.u,.08,2.2,2.4);
 for(const y of[5.5,8.95])ribbon(rear,plan.entries.rear.u,y,1.55,1.62);
 for(const u of[.62,rear.length-.62])for(const y of[2.05,5.5,8.95])ribbon(rear,u,y,.95,1.62);
 for(const u of[.62,rear.length-.62])for(const y of[3.75,7.2])ribbon(rear,u,y,.95,1.65,{panel:true});
 for(const y of[2.75,6.2,9.65]){
  const q=rear.point(plan.entries.rear.u,.38);box(q[0],y,q[1],1.75,.12,.8,pale,rear.normal);
 }
 // Lower wings retain their individual flat caps and window rhythm. Windows
 // on the shared internal bar boundary are omitted rather than shining through.
 for(const v of plan.volumes.slice(1))for(let i=0;i<v.points.length;i++){
  const e=edge(v.points,i),a=plan.frame.local(e.point(0)),c=plan.frame.local(e.point(e.length));
  if(e.length<2||Math.abs(a[0]-c[0])<.01&&(Math.abs(a[0]+.2)<.01||Math.abs(a[0]-14.4)<.01))continue;
  const count=Math.max(1,Math.round(e.length/2.4)),bay=(e.length-.8)/count;
  for(let k=0;k<count;k++)ribbon(e,.4+(k+.5)*bay,2.05,bay-.08,1.56);
 }
 // Modest rooftop service room/vents are original estimates from the full
 // historical roof image. Every element rests on an explicitly modeled roof.
 const topRoom=[at(3.2,-7.0),at(8.7,-7.0),at(8.7,-12.2),at(3.2,-12.2)];
 polygon(topRoom,11.07,1.36,brick);polygon(topRoom,12.43,.12,roof);
 for(let i=0;i<4;i++){const e=edge(topRoom,i);e.block(e.length/2,12.43,e.length+.1,.12,.19,pale,.04);}
 const ventFace=edge(topRoom,0);ventFace.block(ventFace.length/2,11.79,1.3,.8,.08,'#647d7c',.12);for(let y=11.5;y<12.15;y+=.12)ventFace.block(ventFace.length/2,y,1.24,.035,.1,'#879b95',.18);
 for(const[u,d]of[[3,-21],[10,-30],[7,-36]]){const q=at(u,d),g=new THREE.CylinderGeometry(.23,.3,.38,12);g.translate(q[0],11.25,q[1]);add(g,'#a3aaa1');}
 b.groundFootprints=plan.groundFootprints;
 return true;
}
