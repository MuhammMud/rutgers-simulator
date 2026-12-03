import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {inside,segmentDistance} from './physics.js';
// Source-aligned streets/lots; widths, joinery, parked vehicles and occupation
// are original scenery interpretations, not surveyed dimensions or live traffic.
export function streetWidth(way){const tagged=parseFloat(way.tags.width);return Number.isFinite(tagged)?Math.max(4,Math.min(24,tagged)):way.tags.name==='College Avenue'?12:way.tags.name==='Hamilton Street'?10:way.tags.highway==='residential'?7.2:8;}
export function addCityStreets({ways,roads,paths,buildings,places,lot30Plan=null,lot35Parking=null},{box,polygon,add,circles}){
 const segments=list=>list.flatMap(w=>w.points.slice(1).map((b,i)=>({a:w.points[i],b,w})));
 const roadSegments=segments(roads),pathSegments=segments(paths),drives=segments(ways.filter(w=>w.tags.highway==='service'));
 const near=(x,z,list,r)=>list.some(s=>segmentDistance(x,z,s.a,s.b)<r);
 const walls=buildings.map(b=>({p:b.points,x0:Math.min(...b.points.map(p=>p[0])),x1:Math.max(...b.points.map(p=>p[0])),z0:Math.min(...b.points.map(p=>p[1])),z1:Math.max(...b.points.map(p=>p[1]))}));
 const wallClear=(x,z,r)=>!walls.some(b=>x>=b.x0-r&&x<=b.x1+r&&z>=b.z0-r&&z<=b.z1+r&&(inside(x,z,b.p)||b.p.some((a,i)=>segmentDistance(x,z,a,b.p[(i+1)%b.p.length])<r)));
 const startClear=(x,z,r)=>Object.values(places).every(p=>Math.hypot(x-p.x,z-p.z)>r);
 let curbs=0,lamps=0,lots=0,cars=0;
 // Individual curb runs leave mapped junctions and crossing paths open.
 for(const w of roads){if(['motorway','motorway_link','trunk','trunk_link','construction'].includes(w.tags.highway))continue;const width=streetWidth(w);
  for(let i=1;i<w.points.length;i++){const a=w.points[i-1],b=w.points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);if(length<7)continue;
   for(let d=3;d<length-3;d+=3.2)for(const side of [-1,1]){const x=a[0]+dx*d/length-dz/length*side*(width/2+.12),z=a[1]+dz*d/length+dx/length*side*(width/2+.12);
    if(!wallClear(x,z,.3)||!startClear(x,z,2)||near(x,z,pathSegments,1.8)||roadSegments.some(s=>s.w!==w&&segmentDistance(x,z,s.a,s.b)<streetWidth(s.w)/2+.8)||near(x,z,drives,2.5))continue;
    box(x,.12,z,.22,.16,3.14,'#b5b4a5',yaw);curbs++;
   }
   if(!w.tags.name||w.tags.name==='College Avenue'||lamps>=48)continue;
   for(let d=18;d<length-8&&lamps<48;d+=48){const side=lamps%2?1:-1,x=a[0]+dx*d/length-dz/length*side*(width/2+1.25),z=a[1]+dz*d/length+dx/length*side*(width/2+1.25);
    if(!wallClear(x,z,1)||!startClear(x,z,5)||near(x,z,pathSegments,1.6)||near(x,z,drives,3)||circles.some(c=>Math.hypot(c.x-x,c.z-z)<c.r+.8))continue;
    box(x,3.25,z,.12,6.4,.12,'#555e59');box(x,6.45,z,.18,.16,1.1,'#555e59',yaw);box(x,6.35,z,.38,.09,.85,'#ddd9b9',yaw);box(x,.19,z,.27,.38,.27,'#676e64');circles.push({x,z,r:.18});lamps++;
   }
  }
 }
 const paint=['#8c4245','#d7d0be','#53666c','#747a6e','#bbb5a6','#3f4b51'];
 function car(x,z,yaw,index){const local=(u,v)=>[x+Math.cos(yaw)*u+Math.sin(yaw)*v,z-Math.sin(yaw)*u+Math.cos(yaw)*v];
  const rounded=(u,y,v,w,h,d,color,r=.12)=>{const p=local(u,v),g=new RoundedBoxGeometry(w,h,d,2,r);g.rotateY(yaw);g.translate(p[0],y,p[1]);add(g,color);};
  rounded(0,.52,0,1.72,.59,4.05,paint[index%paint.length]);rounded(0,.95,-.13,1.43,.63,2.0,'#526b70',.16);rounded(0,1.28,-.16,1.45,.10,1.70,paint[index%paint.length],.04);
  for(const side of [-1,1]){for(const v of [-1.24,1.25]){const p=local(side*.80,v),g=new THREE.CylinderGeometry(.31,.31,.17,10);g.rotateZ(Math.PI/2);g.rotateY(yaw);g.translate(p[0],.32,p[1]);add(g,'#343c3b');}for(const v of [-1.99,1.99]){const p=local(side*.56,v);box(p[0],.56,p[1],.38,.14,.06,v>0?'#e2ddc2':'#953f39',yaw);}}
  for(const v of [-.95,.95]){const p=local(0,v);circles.push({x:p[0],z:p[1],r:1.0});}
 }
 for(const lot of ways.filter(w=>w.tags.amenity==='parking'&&!w.tags.building&&w.tags.parking!=='underground'&&w.points.length>=4)){
  const p=lot.points;if(Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])>.1)continue;polygon(p,.065,0,'@asphalt');lots++;
  let edge=null;for(let i=1;i<p.length;i++){const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(!edge||l>edge.l)edge={a:p[i-1],b:p[i],l};}if(!edge||edge.l<9)continue;
  const yaw=Math.atan2(edge.b[0]-edge.a[0],edge.b[1]-edge.a[1]),cx=p.slice(0,-1).reduce((s,q)=>s+q[0],0)/(p.length-1),cz=p.slice(0,-1).reduce((s,q)=>s+q[1],0)/(p.length-1),c=Math.cos(yaw),s=Math.sin(yaw),q=p.map(([x,z])=>[(x-cx)*c-(z-cz)*s,(x-cx)*s+(z-cz)*c]);
  const at=(u,v)=>[cx+c*u+s*v,cz-s*u+c*v],candidates=[];
  const solarLot=lot30Plan?.lotId===lot.id&&lot30Plan.canopies.length;
  const residenceLot=lot.id===182587762&&Array.isArray(lot35Parking);
  if(solarLot){
   // Parking rows share the source-aligned canopy axis; cars face across each
   // parking band, not along the mapped circulation aisle. Occupancy is fictional.
   for(const row of lot30Plan.canopies){
    if(row.width<8)continue;
    const co=Math.cos(row.rotation),si=Math.sin(row.rotation);
    for(let u=-row.length/2+1.6;u<row.length/2-1.2;u+=2.9)for(const v of [-2.7,2.7])
     candidates.push({x:row.x+co*u+si*v,z:row.z-si*u+co*v,yaw:row.rotation+(v<0?Math.PI:0)});
   }
  }else if(residenceLot){
   // Stall rectangles follow the mapped aisles, not a generic polygon grid.
   candidates.push(...lot35Parking);
  }else{
   for(let u=Math.min(...q.map(q=>q[0]))+2;u<Math.max(...q.map(q=>q[0]))-2;u+=2.9)for(let v=Math.min(...q.map(q=>q[1]))+3;v<Math.max(...q.map(q=>q[1]))-3;v+=10.5){const [x,z]=at(u,v);candidates.push({x,z,yaw});}
  }
  if(solarLot){const rank=p=>{const q=Math.sin(p.x*12.9898+p.z*78.233)*43758.5453;return q-Math.floor(q);};candidates.sort((a,b)=>rank(a)-rank(b));}
  let slots=0,lotCars=0;
  for(const candidate of candidates){
   if(slots>=(solarLot?110:34))break;const {x,z,yaw:angle}=candidate,co=Math.cos(angle),si=Math.sin(angle);
   const atSlot=(u,v)=>[x+co*u+si*v,z-si*u+co*v];
   const corners=[[-1.3,-2.6],[1.3,-2.6],[1.3,2.6],[-1.3,2.6]].map(([u,v])=>atSlot(u,v));
   if(!inside(x,z,p)||!corners.every(q=>inside(...q,p)&&wallClear(...q,.3))||near(x,z,drives,solarLot||residenceLot?3.2:4.3)||(!residenceLot&&near(x,z,pathSegments,4))||near(x,z,roadSegments,7)||!startClear(x,z,7))continue;
   for(const side of [-1,1]){const q=atSlot(side*1.4,0);box(q[0],.096,q[1],.08,.009,4.9,'#d9d3b8',angle);}slots++;
   // Real body clearance matters under a canopy: the former 3m blanket radius
   // rejected every car beside a central column, despite the car fitting.
   const occupied=solarLot||residenceLot?circles.some(o=>{
    const dx=o.x-x,dz=o.z-z,u=dx*co-dz*si,v=dx*si+dz*co;
    return Math.hypot(Math.max(0,Math.abs(u)-.91),Math.max(0,Math.abs(v)-2.08))<o.r+.16;
   }):circles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+3);
   if((solarLot?lotCars>=18:cars>=64)||(slots+lot.id)%3===0||occupied)continue;
   car(x,z,angle,cars+lot.id);cars++;lotCars++;
  }
 }
 return {curbRuns:curbs,streetLights:lamps,mappedParkingLots:lots,fictionalParkedCars:cars};
}
