import * as THREE from 'three';
import {inside} from './physics.js';
const BRICK='@campusBrickWarm',GLASS='@campusGlass',PALE='@campusLimestone',METAL='#a4afac',RED='#a6293d';
// User-supplied close-up: letters are hour markers, clockwise from12 o'clock.
// Authored type, frame and hands only; the reference image is not a texture.
export function planGatewayClock(){
 const sequence=['G','E','R','S','R','E','G','T','U','R','U','T'];
 return {centerY:9.04,radius:2.52,letters:sequence.map((letter,i)=>({letter,hour:i||12,x:Math.sin(i*Math.PI/6)*2.52,y:Math.cos(i*Math.PI/6)*2.52})),verticals:[-1.62,-.6,.6,1.62],horizontals:[.56,-.76],hands:[{tip:[-1.1,1.23],counter:[.58,-.66],width:.22},{tip:[-1.48,-2.02],counter:[.55,.70],width:.18}]};
}
const ring=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
function frame(p,i){const a=p[i],b=p[(i+1)%p.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/length,tz=(b[1]-a[1])/length;let nx=tz,nz=-tx;if(inside(a[0]+tx*length/2+nx*.1,a[1]+tz*length/2+nz*.1,p)){nx=-nx;nz=-nz;}return{length,tx,tz,nx,nz,normal:Math.atan2(nx,nz),point:(u,d=0)=>[a[0]+tx*u+nx*d,a[1]+tz*u+nz*d],local:q=>[(q[0]-a[0])*tx+(q[1]-a[1])*tz,(q[0]-a[0])*nx+(q[1]-a[1])*nz]};}
function clip(p,fn){const out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=fn(a),db=fn(b),ia=da>=-1e-8,ib=db>=-1e-8;if(ia)out.push(a);if(ia!==ib){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}return out;}
// Only the outer horizontal outline is mapped. Interior massing partitions,
// 77m tower height, floor levels and facade spacing are photo-informed estimates.
export function planGateway(b){
 if(b.id!==251381727)return null;
 const points=ring(b.points),front=frame(points,3),promenade=frame(points,4),floor=.08;
 const local=points.map(q=>{const a=front.local(q);return[a[0],-a[1]];}),world=p=>p.map(q=>front.point(q[0],-q[1]));
 const officeLocal=clip(clip(clip(clip(local,q=>q[1]-5),q=>34-q[1]),q=>q[0]+49),q=>5-q[0]);
 const garageLocal=clip(local,q=>q[1]-34),bookstore=world(clip(local,q=>34-q[1]));
 // The residential wing bends around the Somerset/Easton corner. Its narrower
 // rear bar follows the long oblique side, leaving real podium roof setbacks.
 const towerLocal=[[-46,7],[2,7],[2,23],[-23,23],[-.5,72],[-17,79],[-46,14]];
 const tower=world(towerLocal),office=world(officeLocal),garage=world(garageLocal);
 const entry=(e,u,name)=>({name,edge:e,u,point:e.point(u,.1),threshold:floor,width:3.6,normal:[e.nx,e.nz]});
 return{points,front,promenade,entryAnchor:front.point(front.length/2,.8),floor,entries:{front:entry(front,front.length/2,'Barnes & Noble main doors'),cafe:entry(promenade,14,'Bookstore promenade doors')},bookstore,office,garage,tower,heights:{bookstore:10.4,clock:13.2,office:28,garage:29,tower:77,penthouse:80.2},shellBase:-6,groundFootprints:[points],interpretation:'OSM251381727 outline retained; stepped podium, tower partitions, height and facade proportions authored from 11 inspected exterior photographs, not a measured building survey.'};
}
export function buildGateway(b,api){
 const p=planGateway(b);if(!p)return false;
 const {add,polygon,sign}=api;b.groundFootprints=p.groundFootprints;
 function box(e,u,y,w,h,d,key=BRICK,out=.04){const g=new THREE.BoxGeometry(w,h,d),a=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<a.count;i++)uv.setXY(i,Math.abs(n.getX(i))>.5?a.getZ(i):a.getX(i)+u,Math.abs(n.getY(i))>.5?a.getZ(i):a.getY(i)+y);g.rotateY(e.normal);const q=e.point(u,out);g.translate(q[0],y,q[1]);add(g,key);}
 function label(e,u,y,text,w,{color='#fff3df',bg=null,out=.25,font='Georgia'}={}){const q=e.point(u,out);sign?.(text,q[0],y,q[1],w,e.normal,bg,font,color);}
 function rim(poly,y,key=METAL){for(let i=0;i<poly.length;i++){const e=frame(poly,i);box(e,e.length/2,y,e.length+.06,.2,.32,key,.03);}}
 function window(e,u,y,w,h,{door=false,out=.08}={}){box(e,u,y,w+.18,h+.18,.16,'#3d5357',out);box(e,u,y,w,h,.07,GLASS,out+.1);box(e,u,y,w,.065,.12,METAL,out+.17);box(e,u,y,.065,h,.12,METAL,out+.17);if(door){for(const side of[-1,1])box(e,u+side*.22,y-.15,.035,.45,.12,'#c8c9b7',out+.28);box(e,u,y-h/2+.15,w,.12,.12,METAL,out+.18);}}
 // Exact source ground shell, with rear basement depth for the sloping streets.
 polygon(p.bookstore,p.shellBase,p.heights.bookstore-p.shellBase,BRICK);
 polygon(p.points,p.heights.bookstore,.15,'#6d7874');rim(p.points,p.heights.bookstore+.2);
 polygon(p.office,10.5,p.heights.office-10.5,BRICK);polygon(p.office,28,.12,'#69746f');rim(p.office,28.35);
 polygon(p.garage,p.shellBase,p.heights.garage-p.shellBase,PALE);polygon(p.garage,29,.14,'#69736c');rim(p.garage,29.3,PALE);
 polygon(p.tower,28,49,BRICK);polygon(p.tower,77,.15,'#69736f');rim(p.tower,77.28);
 const pent=p.tower.slice(0,4).map(q=>{const c=p.front.local(q);return p.front.point(c[0]*.42-7,c[1]*.45-4);});polygon(pent,77.15,3.05,'#b4b4a4');rim(pent,80.25);
 // Glazed, horizontally banded office front; separate from the open garage.
 for(let i=0;i<p.office.length;i++){const e=frame(p.office,i);for(let row=0;row<5;row++){const y=12.3+row*3.1;box(e,e.length/2,y,e.length-.45,2.12,.12,GLASS,.06);box(e,e.length/2,y-1.15,e.length,.14,.23,METAL,.13);box(e,e.length/2,y+1.15,e.length,.14,.23,METAL,.13);for(let u=1.5;u<e.length;u+=2.35)box(e,u,y,.065,2.25,.17,METAL,.13);}}
 // Recessed dark parking openings, pale precast spandrels and slender rails.
 for(let i=0;i<p.garage.length;i++){const e=frame(p.garage,i);if(e.length<2)continue;for(let row=0;row<9;row++){const y=1.25+row*2.95;if(y>28)continue;box(e,e.length/2,y,e.length-.65,1.3,.13,'#303f3e',.04);box(e,e.length/2,y-.25,e.length-.7,.04,.09,'#78887e',.21);box(e,e.length/2,y-.55,e.length-.7,.04,.09,'#78887e',.21);for(let u=2;u<e.length;u+=5.5)box(e,u,y,.28,1.45,.4,PALE,.13);}}
 // The rear glass stair/elevator shaft breaks the wide precast elevation.
 const rear=frame(p.points,13);if(rear.length>1){const e=frame(p.garage,Math.max(0,p.garage.length-3));box(e,e.length/2,14.2,3.3,28.1,.4,GLASS,.32);for(let y=1;y<28;y+=2.95)box(e,e.length/2,y,3.5,.11,.55,METAL,.46);for(const du of[-1.7,1.7])box(e,e.length/2+du,14.2,.17,28.3,.6,METAL,.45);}
 // Fifteen residential levels: inset punched windows below, pale panel groups
 // near the roof and corner bays. No full-footprint extruded high-rise block.
 for(let i=0;i<p.tower.length;i++){const e=frame(p.tower,i),n=Math.max(1,Math.floor((e.length-1.2)/2.8)),spacing=(e.length-1.2)/n;for(let row=0;row<15;row++){const y=30.1+row*3.08;for(let k=0;k<n;k++){const u=.6+(k+.5)*spacing,w=Math.min(1.75,spacing-.4),paneled=row>10||k===0||k===n-1||e.length<19;if(paneled)box(e,u,y-.25,w+.42,2.92,.08,'#c1c6bd',.07);box(e,u,y,w+.12,1.52,.12,'#7d8e8b',paneled?.17:.08);box(e,u,y,w,1.4,.07,GLASS,paneled?.25:.16);if(paneled)box(e,u+.2,y-.96,w*.48,.19,.08,'#465a5b',.27);}}}
 // Two-storey storefront fronts retain source facade directions and brick piers.
 for(const index of[1,4,5]){const e=frame(p.points,index),n=Math.max(1,Math.round(e.length/5.3));box(e,e.length/2,.45,e.length,.7,.3,PALE,.12);box(e,e.length/2,5.2,e.length,.24,.3,PALE,.13);box(e,e.length/2,9.95,e.length,.2,.4,PALE,.16);
  for(let k=0;k<n;k++){const u=(k+.5)*e.length/n,w=e.length/n-1.0;window(e,u,2.05,w,3.35,{door:index===4&&Math.abs(u-14)<3});window(e,u,7.15,w,2.9);box(e,k*e.length/n,4.95,.45,9.7,.25,BRICK,.11);
   // Shallow red fabric wedge, valance and metal supports over each window bay.
   const shape=new THREE.Shape([new THREE.Vector2(-w/2,0),new THREE.Vector2(w/2,0),new THREE.Vector2(w/2,.12),new THREE.Vector2(-w/2,.12)]),g=new THREE.ExtrudeGeometry(shape,{depth:1.25,bevelEnabled:false});g.rotateX(.30);g.rotateY(e.normal);const q=e.point(u,.18);g.translate(q[0],3.91,q[1]);add(g,RED);box(e,u,3.65,w,.22,.14,RED,1.35);label(e,u,3.68,'BARNES & NOBLE',Math.min(3.2,w-.3),{font:'Arial',out:1.43});
   // Projecting banner with visible lettering, anchored above pedestrian heads.
   const bu=k*e.length/n+.48;box(e,bu,8.9,.08,.09,1.7,METAL,.7);box(e,bu,7.55,.09,2.65,1.03,RED,.93);const bf={...e,normal:Math.atan2(e.tx,e.tz),point:(_u,d)=>{const q=e.point(bu,.95);return[q[0]+e.tx*d,q[1]+e.tz*d];}};label(bf,0,7.65,k%2?'B&N':'R',5.5,{font:'Georgia',out:.07});label(bf,0,7.13,'RUTGERS',3.1,{font:'Georgia',out:.07});const reverse={...bf,normal:bf.normal+Math.PI,point:(_u,d)=>bf.point(0,-d)};label(reverse,0,7.65,k%2?'B&N':'R',5.5,{font:'Georgia',out:.07});label(reverse,0,7.13,'RUTGERS',3.1,{font:'Georgia',out:.07});
  }
 }
 // Main clock portal at the mapped corner: square glass face and original
 // letter/hour composition, rather than copying any source photograph texture.
 const e=p.front,u=e.length/2;box(e,u,6.6,7.9,13.2,.42,METAL,.18);box(e,u,7.45,6.9,9.55,.18,'#526c70',.46);
 for(const du of[-3.55,3.55])box(e,u+du,6.65,.3,13.3,.58,METAL,.45);box(e,u,13.18,7.6,.27,.58,METAL,.45);
 window(e,u,1.65,5.8,3.15,{door:true,out:.55});for(const du of[-1.5,1.5])box(e,u+du,1.65,.09,3.2,.19,METAL,.78);
 box(e,u,4.03,7.6,.42,.7,RED,.85);label(e,u,4.11,'AT RUTGERS',5.2,{out:1.23});label(e,u,4.77,'BARNES & NOBLE',7.1,{out:.75,font:'Georgia'});
 const clock=planGatewayClock(),cy=clock.centerY,faceRight=Math.sign(e.tx*Math.cos(e.normal)-e.tz*Math.sin(e.normal));
 box(e,u,cy,6.2,6.3,.08,GLASS,.61);
 // Photo has four inner vertical mullions and two horizontal transoms; the
 // earlier evenly spaced five-by-five grid cut through the letter composition.
 for(const du of clock.verticals)box(e,u+du,cy,.065,6.3,.11,'#647574',.72);
 for(const dy of clock.horizontals)box(e,u,cy+dy,6.2,.075,.11,'#647574',.72);
 for(const du of[-3.13,3.13])box(e,u+du,cy,.12,6.38,.15,METAL,.75);
 for(const dy of[-3.17,3.17])box(e,u,cy+dy,6.38,.12,.15,METAL,.75);
 const cq=e.point(u,.79),dial=new THREE.TorusGeometry(2.40,.026,6,96);dial.rotateY(e.normal);dial.translate(cq[0],cy,cq[1]);add(dial,'#b2bbb8');
 for(const mark of clock.letters){
  // A small offset dark silhouette suggests the raised metal letter edges.
  label(e,u+faceRight*(mark.x+.035),cy+mark.y-.04,mark.letter,11.2,{color:'#4b4e49',out:.85,font:'Times New Roman, Georgia, serif'});
  label(e,u+faceRight*mark.x,cy+mark.y,mark.letter,11.2,{color:'#d91c3a',out:.90,font:'Times New Roman, Georgia, serif'});
 }
 function clockArm(tip,width,material,out,depth){
  const length=Math.hypot(...tip),g=new THREE.BoxGeometry(width,length,depth);
  g.rotateZ(-Math.atan2(tip[0],tip[1]));g.translate(tip[0]/2,tip[1]/2,0);g.rotateY(e.normal);
  const q=e.point(u,out);g.translate(q[0],cy,q[1]);add(g,material);
 }
 // Static pose follows the supplied photograph: shorter red hand upper-left,
 // longer red hand lower-left, with muted gray counterweights on the right.
 for(const hand of clock.hands){clockArm(hand.counter,hand.width+.035,'#667075',.99,.10);clockArm(hand.tip,hand.width,'#657075',.99,.10);clockArm(hand.tip,hand.width*.46,'#e11b3a',1.052,.026);}
 const hub=new THREE.CylinderGeometry(.18,.18,.13,24);hub.rotateX(Math.PI/2);hub.rotateY(e.normal);const q=e.point(u,1.075);hub.translate(q[0],cy,q[1]);add(hub,'#6d777a');
 for(let i=0;i<3;i++){const a=i*Math.PI*2/3,bq=e.point(u+faceRight*Math.cos(a)*.105,1.15),bolt=new THREE.SphereGeometry(.018,6,5);bolt.translate(bq[0],cy+Math.sin(a)*.105,bq[1]);add(bolt,'#b1b7b3');}

 return p;
}
