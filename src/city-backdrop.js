import * as THREE from 'three';
import {isUnderground} from './map-semantics.js';
import {project,inside,segmentDistance} from './physics.js';

// Non-playable surrounding New Brunswick context. Every building body, road
// and water/woodland outline comes from preserved OSM data; heights, window
// rhythms and tree forms remain original interpretations, not photogrammetry.
const extent=p=>({minX:Math.min(...p.map(q=>q[0])),maxX:Math.max(...p.map(q=>q[0])),minZ:Math.min(...p.map(q=>q[1])),maxZ:Math.max(...p.map(q=>q[1]))});
const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const isClosed=p=>p.length>3&&Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.05;
const parsedHeight=t=>{const raw=String(t.height||''),value=parseFloat(raw);return Number.isFinite(value)?value*(/ft|feet|'/.test(raw)?.3048:1):null;};
const convex=p=>{const v=p.slice(0,-1);let sign=0;for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length],c=v[(i+2)%v.length],cross=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(Math.abs(cross)<.01)continue;const next=Math.sign(cross);if(sign&&next!==sign)return false;sign=next;}return !!sign;};
// Clip the complete source river relation to this displayed context before
// triangulation; upstream rings can extend kilometres beyond the terrain crop.
export function clipContextRing(ring,b){
 let p=ring.map(q=>[...q]);if(p.length>1&&Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01)p.pop();
 for(const [axis,value,greater]of [[0,b.minX,true],[0,b.maxX,false],[1,b.minZ,true],[1,b.maxZ,false]]){
  const out=[],inside=q=>greater?q[axis]>=value:q[axis]<=value;
  for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length],ia=inside(a),ic=inside(c);if(ia)out.push(a);if(ia!==ic){const t=(value-a[axis])/(c[axis]-a[axis]);out.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);}}
  p=out;if(p.length<3)return [];
 }
 return [...p,p[0]];
}
export function addCityBackdrop({add,box,polygon,withGroundFrame=(_,fn)=>fn(),heightAt=()=>0,surfaceStrip=null},{data,existingWays=[],bounds}){
 const present=new Set(existingWays.map(e=>e.id));
 const southwest=project({lon:data.bounds[0],lat:data.bounds[1]}),northeast=project({lon:data.bounds[2],lat:data.bounds[3]});
 const envelope={minX:southwest[0],maxX:northeast[0],minZ:northeast[1],maxZ:southwest[1]};
 const ways=data.elements.map(e=>({...e,points:e.points||e.geometry.map(project)}));
 const buildings=ways.filter(e=>e.tags.building&&e.tags.building!=='roof'&&isClosed(e.points));
 const roads=ways.filter(e=>e.tags.highway&&!isUnderground(e)),water=data.waterAreas||[];
 const stats={buildings:0,roads:0,waterAreas:0,trees:0,source:'OpenStreetMap surrounding context; authored heights/materials/planting; no new playable campus'};
 // Mapped water preserves any inner rings present inside the context crop.
 // Slightly above flat ground so grass cannot incorrectly cover the water.
 for(const area of water){
  for(const sourceOuter of area.outers){
   if(!isClosed(sourceOuter))continue;const outer=clipContextRing(sourceOuter,envelope);if(outer.length<4)continue;
   const shape=new THREE.Shape(outer.map(p=>new THREE.Vector2(p[0],-p[1])));
   for(const sourceHole of area.inners||[]){const hole=clipContextRing(sourceHole,envelope);if(hole.length>3&&inside(hole[0][0],hole[0][1],sourceOuter))shape.holes.push(new THREE.Path(hole.map(p=>new THREE.Vector2(p[0],-p[1]))));}
   const g=new THREE.ShapeGeometry(shape);g.rotateX(-Math.PI/2);g.translate(0,.025,0);add(g,'#6f9995');stats.waterAreas++;
  }
 }
 for(const b of buildings){
  if(present.has(b.id))continue;
  const p=b.points,t=b.tags,bb=extent(p),width=bb.maxX-bb.minX,depth=bb.maxZ-bb.minZ;if(width<2||depth<2)continue;
  let area=0;for(let i=1;i<p.length;i++)area+=p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1];area=Math.abs(area)/2;
  const residential=['house','detached','terrace','residential'].includes(t.building)||area<230;
  const floors=Math.max(1,Math.min(40,parseFloat(t['building:levels'])||(residential?2:area>1800?5:3)));
  const height=Math.max(2.4,Math.min(180,parsedHeight(t)||floors*3.15));
  const shade=hash(b.id),wall=residential?['#a18c75','#a79c83','#9e806c','#9b9680'][Math.floor(shade*4)]:['#a4957d','#988e7d','#a99c87','#948a7d'][Math.floor(shade*4)];
  withGroundFrame(heightAt((bb.minX+bb.maxX)/2,(bb.minZ+bb.maxZ)/2),()=>{
  polygon(p,.06,height,wall);polygon(p,height+.07,0,'#626b65');const windowVertices=[];
  for(let i=1;i<p.length;i++){
   const a=p[i-1],c=p[i],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);if(len<2)continue;
   const yaw=Math.atan2(dx,dz),cx=(a[0]+c[0])/2,cz=(a[1]+c[1])/2;
   box(cx,height-.12,cz,.19,.28,len+.04,'#c0b7a0',yaw);
   // Broad window groups remain readable at distance without per-pane objects.
   const columns=Math.min(16,Math.max(1,Math.floor(len/4.2))),rows=Math.min(floors,12);
   for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
    const q=(col+.5)/columns,y=.55+(row+.52)*height/rows;
    const halfH=Math.min(1.8,height/rows*.52)/2,halfW=Math.min(1.45,len/columns*.42)/2,outsideLeft=!inside(cx-dz/len*.2,cz+dx/len*.2,p),sign=outsideLeft?1:-1,wx=a[0]+dx*q-dz/len*.065*sign,wz=a[1]+dz*q+dx/len*.065*sign;
    const A=[wx-dx/len*halfW,y-halfH,wz-dz/len*halfW],B=[wx+dx/len*halfW,y-halfH,wz+dz/len*halfW],C=[B[0],y+halfH,B[2]],D=[A[0],y+halfH,A[2]];
    windowVertices.push(...(outsideLeft?[...A,...B,...C,...A,...C,...D]:[...A,...C,...B,...A,...D,...C]));
   }
  }
  if(windowVertices.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(windowVertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(windowVertices.length/3*2),2));g.computeVertexNormals();add(g,'#687d7c');}
  // Convex outlines keep the small hip fan inside the mapped footprint.
  if(residential&&p.length<=7&&convex(p)){const v=p.slice(0,-1),cx=v.reduce((s,q)=>s+q[0],0)/v.length,cz=v.reduce((s,q)=>s+q[1],0)/v.length;if(inside(cx,cz,p)){
   const positions=[];for(let i=0;i<v.length;i++){let a=v[i],c=v[(i+1)%v.length];if((c[1]-a[1])*(cx-a[0])-(c[0]-a[0])*(cz-a[1])<0)[a,c]=[c,a];positions.push(a[0],height+.1,a[1],c[0],height+.1,c[1],cx,height+Math.min(2.8,Math.min(width,depth)*.26),cz);}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(positions.flatMap((_,i)=>i%3===0?[positions[i]*.2,positions[i+2]*.2]:[]),2));g.computeVertexNormals();add(g,shade>.5?'#62685f':'#716c60');
  }}
  });
  stats.buildings++;
 }
 for(const road of roads){
  if(present.has(road.id))continue;const width=['primary','secondary'].includes(road.tags.highway)?10:road.tags.highway==='tertiary'?8:6.5;
  for(let i=1;i<road.points.length;i++){const a=road.points[i-1],b=road.points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.1||len>1400||(a[0]+b[0])/2<envelope.minX-30||(a[0]+b[0])/2>envelope.maxX+30||(a[1]+b[1])/2<envelope.minZ-30||(a[1]+b[1])/2>envelope.maxZ+30)continue;const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,yaw=Math.atan2(dx,dz);if(surfaceStrip){surfaceStrip([a,b],width+2.8,.02,'#aaa998');surfaceStrip([a,b],width,.045,'#747a70');}else{box(x,.02,z,width+2.8,.025,len+.5,'#aaa998',yaw);box(x,.045,z,width,.025,len+.5,'#747a70',yaw);}}
  stats.roads++;
 }
 const forest=ways.filter(e=>isClosed(e.points)&&(e.tags.natural==='wood'||e.tags.landuse==='forest'||e.tags.leisure==='park'));
 const occupiedTrees=new Set();
 const buildingBounds=buildings.map(b=>({p:b.points,b:extent(b.points)}));
 for(const zone of forest){
  const raw=extent(zone.points),b={minX:Math.max(raw.minX,envelope.minX),maxX:Math.min(raw.maxX,envelope.maxX),minZ:Math.max(raw.minZ,envelope.minZ),maxZ:Math.min(raw.maxZ,envelope.maxZ)},park=zone.tags.leisure==='park',step=park?33:24;
  for(let x=b.minX+step*.5;x<b.maxX;x+=step)for(let z=b.minZ+step*.5;z<b.maxZ;z+=step){
   if(stats.trees>=1100)break;const seed=zone.id+x*13+z*7,px=x+(hash(seed)-.5)*step*.65,pz=z+(hash(seed+4)-.5)*step*.65;
   // Backdrop planting stays beyond the detailed playable area's envelope.
   if(px>bounds.minX-40&&px<bounds.maxX+40&&pz>bounds.minZ-40&&pz<bounds.maxZ+40)continue;
   const treeCell=Math.round(px/15)+','+Math.round(pz/15);if(occupiedTrees.has(treeCell)||!inside(px,pz,zone.points))continue;
   if(park&&zone.points.every((p,i)=>segmentDistance(px,pz,p,zone.points[(i+1)%zone.points.length])>40))continue;
   if(buildingBounds.some(q=>px>q.b.minX-5&&px<q.b.maxX+5&&pz>q.b.minZ-5&&pz<q.b.maxZ+5&&inside(px,pz,q.p)))continue;
   if(water.some(a=>a.outers.some(o=>inside(px,pz,o))&&!a.inners.some(o=>inside(px,pz,o))))continue;
   if(roads.some(r=>r.points.some((p,i)=>i&&segmentDistance(px,pz,r.points[i-1],p)<9)))continue;
   const height=8+hash(seed+1)*7,radius=3.1+hash(seed+2)*2.4;
   withGroundFrame(heightAt(px,pz),()=>{
   const trunk=new THREE.CylinderGeometry(.19,.32,height*.62,5);trunk.translate(px,height*.31,pz);add(trunk,'#777664');
   for(let k=0;k<3;k++){const g=new THREE.SphereGeometry(radius*(k===0?1:.72),7,5);g.scale(1,.85,1);g.translate(px+Math.cos(k*2.4)*radius*.38,height*.64+k*.8,pz+Math.sin(k*2.4)*radius*.38);add(g,['#71856a','#7e9071','#8b9875'][Math.floor(hash(seed+3)*3)]);}
   });
   occupiedTrees.add(treeCell);stats.trees++;
  }
 }
 return stats;
}
