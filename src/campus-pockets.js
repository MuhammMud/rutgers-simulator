import {inside,blocked,segmentDistance} from './physics.js';
import {createLandmarks} from './landmarks.js';
import {planWinants} from './winants-landmark.js';
import {planJohnston} from './johnston-landmark.js';
import {planWestFrontage} from './west-frontage.js';
import {streetWidth} from './city-streets.js';

// Original, bounded landscape composition. Building/street XY remains the
// Rutgers-map-reconciled source. Exact planting and furniture are not a survey.
export function planCampusPockets({ways,buildings,roads,paths,places,obstacles=[],protectedAt=()=>false,heightAt=()=>0}){
 const trees=[],beds=[],plants=[],furniture=[],reserved=[],rejected=[];
 const restricted=ways.filter(w=>w.points.length>3&&(w.tags.amenity==='parking'||w.tags.natural==='water'||w.tags.landuse==='construction'||w.tags.leisure==='pitch'));
 const polys=buildings.map(b=>b.groundFootprints||[b.points]).flat();
 const segments=[...roads.map(w=>({w,width:streetWidth(w)/2+1.5})),...paths.map(w=>({w,width:w.tags.highway==='pedestrian'?2:1.25})),...ways.filter(w=>w.tags.highway==='service').map(w=>({w,width:2.2}))].flatMap(({w,width})=>w.points.slice(1).map((b,i)=>({a:w.points[i],b,width})));
 const clear=(x,z,r=.4)=>!blocked(x,z,polys,obstacles,r)&&!protectedAt(x,z,r)&&!restricted.some(w=>inside(x,z,w.points)||w.points.some((a,i)=>segmentDistance(x,z,a,w.points[(i+1)%w.points.length])<r))&&!segments.some(s=>segmentDistance(x,z,s.a,s.b)<s.width+r)&&!Object.values(places).some(p=>Math.hypot(p.x-x,p.z-z)<2.2+r);
 const stable=(x,z,r)=>{const h=heightAt(x,z);return [[r,0],[-r,0],[0,r],[0,-r]].every(([a,b])=>Math.abs(heightAt(x+a,z+b)-h)<.22);};
 function tree(q,h,r,color=2){const[x,z]=q;if(!clear(x,z,.6)||reserved.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+1.8)){rejected.push('tree');return;}trees.push({x,z,h,r,color,pilot:true,kind:'section6-canopy',source:'Photo-informed canopy composition; exact trunks/species interpreted'});reserved.push({x,z,r:1.6});}
 function bed(q,angle,rx=2.6,rz=1.25){const[x,z]=q,c=Math.cos(angle),s=Math.sin(angle),at=(u,v)=>[x+c*u+s*v,z-s*u+c*v];const points=Array.from({length:12},(_,i)=>{const a=i*Math.PI/6,rad=1+.07*Math.sin(i*2.3);return at(Math.cos(a)*rx*rad,Math.sin(a)*rz*rad);});if(!points.every(q=>clear(...q,.12))||!clear(x,z,.15)){rejected.push('bed');return;}
  beds.push({x,z,points});for(let i=0;i<17;i++){const a=i*2.39996,r=Math.sqrt((i+.5)/17)*.86,q=at(Math.cos(a)*rx*r,Math.sin(a)*rz*r),kind=i%5===0?'shrub':i%3===0?'fern':i%3===1?'hosta':'sedge';plants.push({x:q[0],z:q[1],kind,scale:kind==='shrub'?.76:.6+(i%4)*.08,radius:kind==='shrub'?.8:.45,rotation:i*1.7,tint:.84+(i%5)*.045,district:'queens'});}reserved.push({x,z,r:Math.max(rx,rz)+.3});}
 function item(q,angle,kind){const[x,z]=q,r=kind==='bike-rack'?1.6:kind==='bench'?1.2:.8;if(!clear(x,z,r)||!stable(x,z,r)||reserved.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+r)){rejected.push(kind);return;}furniture.push({x,z,angle,kind});reserved.push({x,z,r:r+.25});}
 const find=id=>buildings.find(b=>b.id===id),edge=createLandmarks({}).edge;
 const w=find(251382394);if(w){const f=planWinants(w).front,at=(u,d)=>f.point(f.length/2+u,d),a=f.normal;
  for(const[u,d,h,r]of[[-18,11,12.5,3.8],[18,12,10.8,3.3],[-23,17,9.6,3.1]])tree(at(u,d),h,r);
  for(const[u,d]of[[-13,4.4],[13,4.4],[-15,11],[16,16],[-21,18]])bed(at(u,d),a,2.4,1.1);
  for(const[u,d,kind]of[[-18,7,'bike-rack'],[19,8,'bike-rack'],[-15,17,'bench'],[14,19,'bench'],[-19,19,'bins']])item(at(u,d),a,kind);
 }
 const j=find(251381214);if(j){const m=planJohnston(j);for(const index of[4,9]){const e=edge(m.points,index),a=e.normal;tree(e.point(e.length*.25,4.8),9.5,3.0,index===4?2:3);tree(e.point(e.length*.82,7.0),10.2,3.4);for(const u of[e.length*.25,e.length*.72])bed(e.point(u,1.8),a,2.0,.8);}const e=m.somerset;item(e.point(e.length+3,5.5),e.normal,'bike-rack');}
 const b=find(251381274);if(b){const m=planWestFrontage(b),f=m.front;tree(f.point(f.length*.14,5.6),11,3.4);tree(f.point(f.length*.86,6),10,3.2);for(const index of[16,22]){const e=edge(m.points,index);bed(e.point(e.length/2,1.2),e.normal,2.2,.75);}item(f.point(f.length+3.8,6),f.normal,'bench');item(f.point(-4.5,5.8),f.normal,'bike-rack');}
 // A few seating-side beds beside the existing Somerset gateway, away from its
 // opening. Positions interpreted, never represented as mapped planting beds.
 const gate=ways.find(w=>w.id===320418403);if(gate?.points.length>1){const a=gate.points[0],b=gate.points[1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[0]-a[0])/l,nz=(b[1]-a[1])/l,at=(u,d)=>[a[0]+nz*u+nx*d,a[1]-nx*u+nz*d],angle=Math.atan2(nx,nz);for(const u of[-11,11]){bed(at(u,4),angle,2.3,1.1);item(at(u,8),angle,'bench');}item(at(-14,9),angle,'bins');}
 for(const p of furniture.filter(p=>p.kind==='bike-rack'))item([p.x+Math.cos(p.angle)*2.8,p.z-Math.sin(p.angle)*2.8],p.angle,'bins');
 return{trees,beds,plants,furniture,rejected,counts:{queens:beds.length},exclude:(x,z)=>reserved.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+.7),attribution:'Section6 photo-informed trees/foundation planting plus authored furniture pockets; exact positions, species, occupancy and bed extents are interpretations. Source buildings, routes and lot outlines unchanged.'};
}
