import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';

// Section08 original exterior study. Rutgers FCA architectural photographs are
// dated October2013; the newer published front is in the2023 Rutgers booklet.
// Exact heights, roof partitions and fenestration remain interpreted.
const ID=251382382;
const clean=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1).map(q=>[...q]):p.map(q=>[...q]);
function cut(poly,axis,limit,keepGreater){
 const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=(a[axis]-limit)*(keepGreater?1:-1),db=(b[axis]-limit)*(keepGreater?1:-1);if(da>=-1e-7)out.push(a);if((da>=0)!==(db>=0)){const t=da/(da-db);out.push(a.map((v,k)=>v+(b[k]-v)*t));}}
 return out;
}
function clippedFacets(facets,boundary){
 const tris=THREE.ShapeUtils.triangulateShape(boundary.map(p=>new THREE.Vector2(...p)),[]),out=[];
 const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 for(const f of facets){const a=new THREE.Vector3(...f[0]),n=new THREE.Vector3(...f[1]).sub(a).cross(new THREE.Vector3(...f[2]).sub(a));
  for(const ids of tris){const tri=ids.map(i=>boundary[i]),sgn=Math.sign(cross(tri[0],tri[1],tri[2]));let part=f.map(p=>[p[0],p[2]]);
   for(let j=0;j<3;j++){const c=tri[j],d=tri[(j+1)%3],next=[];for(let k=0;k<part.length;k++){const p=part[k],q=part[(k+1)%part.length],dp=cross(c,d,p)*sgn,dq=cross(c,d,q)*sgn;if(dp>=-1e-7)next.push(p);if((dp>=0)!==(dq>=0)){const t=dp/(dp-dq);next.push(p.map((v,i)=>v+(q[i]-v)*t));}}part=next;if(part.length<3)break;}
   if(part.length>=3){const area=Math.abs(part.reduce((s,p,i)=>{const q=part[(i+1)%part.length];return s+p[0]*q[1]-q[0]*p[1];},0));if(area>.00001)out.push(part.map(p=>[p[0],a.y-(n.x*(p[0]-a.x)+n.z*(p[1]-a.z))/n.y,p[1]]));}
  }
 }return out;
}
export function planVoorhees(b){
 if(b.id!==ID)return null;
 const p=clean(b.points),front=createLandmarks({}).edge(p,30),o=front.point(0),a=front.point(1),n=front.point(0,1),ux=a[0]-o[0],uz=a[1]-o[1],dx=n[0]-o[0],dz=n[1]-o[1];
 const local=(q)=>[(q[0]-o[0])*ux+(q[1]-o[1])*uz,(q[0]-o[0])*dx+(q[1]-o[1])*dz],sourceLocal=p.map(local);
 const historical=cut(sourceLocal,1,-36,true).map(q=>front.point(...q)),library=cut(sourceLocal,1,-36,false).map(q=>front.point(...q));
 const volumes=[{name:'historic-hall',points:historical,height:7.95,material:'@campusBrownstone'},{name:'art-library',points:library,height:9.45,material:'@campusBrickWarm'}];
 const roofs=[];
 function hip(u0,u1,d0,d1,h,rise,boundary,name,material){const at=(u,d,y=h)=>{const q=front.point(u,d);return[q[0],y,q[1]];},a=at(u0,d0),b=at(u1,d0),c=at(u1,d1),d=at(u0,d1),inset=Math.min((u1-u0)*.28,Math.abs(d1-d0)*.48),r0=at(u0+inset,(d0+d1)/2,h+rise),r1=at(u1-inset,(d0+d1)/2,h+rise);for(const points of clippedFacets([[a,b,r1,r0],[b,c,r1],[c,d,r0,r1],[d,a,r0]],boundary))roofs.push({points,name,material,eave:h});}
 hip(-6.7,24.2,-8.55,-36,8.07,2.4,historical,'historic-cross-wing','#8a9d94');
 hip(.05,18.05,-.05,-10.5,8.08,1.1,historical,'historic-front','#8fa29a');
 hip(-1.35,24,-44.9,-78.3,9.57,3.15,library,'library-hip','@campusSlate');
 const lantern=[front.point(6.2,-56.9),front.point(15.9,-56.9),front.point(15.9,-64.9),front.point(6.2,-64.9)];
 hip(6.1,16,-56.8,-65,13.12,.65,library,'library-clerestory','@campusSlate');
 const roofClosures=[],boundaryEdges=new Map(),key=q=>q.map(v=>v.toFixed(5)).join(',');
 for(const f of roofs)for(let i=0;i<f.points.length;i++){
  const a=f.points[i],b=f.points[(i+1)%f.points.length],k=f.name+':'+[key(a),key(b)].sort().join('|');
  const prev=boundaryEdges.get(k);if(prev)prev.count++;else boundaryEdges.set(k,{count:1,a,b,f});
 }
 for(const {count,a,b,f}of boundaryEdges.values())if(count===1&&Math.max(a[1],b[1])-f.eave>.02){
  roofClosures.push({points:[a,b,[b[0],f.eave,b[2]],[a[0],f.eave,a[2]]],material:f.material});
 }
 return {sourceOutline:p,volumes,roofFacets:roofs,roofClosures,front,local,lantern,anchor:front.point(front.length/2,4.5),groundFootprints:[p],entry:{edge:30,u:front.length/2,threshold:.85,width:12.3,doorOffset:.30},heightStatus:'Original photo-informed estimates; no surveyed roof/threshold dimensions'};
}
export function buildVoorhees(b,api){
 const plan=planVoorhees(b);if(!plan)return false;
 const {box,polygon,add,sign}=api,{edge}=createLandmarks(api),stone='@campusBrownstone',pale='@campusLimestone',dark='#3f4035',glass='@campusGlass',trim='#75634e',roofColor='#8fa29a';
 const p=plan.sourceOutline,front=edge(p,plan.entry.edge),mid=plan.entry.u;
 for(const v of plan.volumes){polygon(v.points,-1.8,2.62,v.name==='historic-hall'?stone:'#7c7665');polygon(v.points,.82,v.height-.82,v.material);polygon(v.points,v.height+.04,0,v.name==='historic-hall'?roofColor:'#777b70');}
 function facet(points,material){const tris=THREE.ShapeUtils.triangulateShape(points.map(q=>new THREE.Vector2(q[0],q[2])),[]),v=[],uv=[];for(const t of tris){let[a,b,c]=t.map(i=>points[i]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const q of[a,b,c]){v.push(...q);uv.push(q[0],q[2]);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,material);}
 for(const f of plan.roofFacets)facet(f.points,f.material);
 // Vertical cut ends need real 3D triangles: horizontal footprint triangulation
 // would collapse these faces and leave a visible gap below the roof.
 for(const f of plan.roofClosures){
  const v=[],uv=[];for(const ids of[[0,1,2],[0,2,3]]){const [a,b,c]=ids.map(i=>new THREE.Vector3(...f.points[i]));if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-10)continue;for(const i of ids){const q=f.points[i];v.push(...q);uv.push(i===0||i===3?0:Math.hypot(f.points[1][0]-f.points[0][0],f.points[1][2]-f.points[0][2]),q[1]);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,f.material);
 }
 function face(e,u,y,coords,material,offset=.2,depth=.07){const shape=new THREE.Shape(coords.map(q=>new THREE.Vector2(...q))),g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),q=e.point(u,offset);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,material);}
 function beam(e,u,y,a,b,r,material,offset=.3){const q=e.point(u,offset),av=new THREE.Vector3(a[0],a[1],0),bv=new THREE.Vector3(b[0],b[1],0),delta=bv.clone().sub(av),g=new THREE.CylinderGeometry(r,r,delta.length(),7);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));g.translate(...av.add(bv).multiplyScalar(.5).toArray());g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,material);}
 function cornice(e,h){for(const[dy,hh,d]of[[-.30,.16,.18],[-.08,.25,.33],[.13,.13,.48]])e.block(e.length/2,h+dy,e.length+.06,hh,d,stone,.12);}
 for(let i=0;i<p.length;i++){
  const e=edge(p,i);if(e.length<.3)continue;const d=(plan.local(p[i])[1]+plan.local(p[(i+1)%p.length])[1])/2,historic=d>-36,h=historic?7.95:9.45;
  if(historic){cornice(e,h);for(const yy of[.85,1.55])e.block(e.length/2,yy,e.length,.17,.18,stone,.09);}
  else{for(const yy of[.88,6.5,9.4])e.block(e.length/2,yy,e.length,.15,.20,'#9c8d73',.09);e.block(e.length/2,9.52,e.length,.18,.30,'#5e665d',.12);}
  if(historic&&[27,33].includes(i)){
   const bays=Math.max(1,Math.round(e.length/5.7));for(let k=0;k<bays;k++){const u=(k+.5)*e.length/bays;for(const du of[-.62,.62]){e.block(u+du,4.37,.98,2.72,.07,'#b39578',.12);for(const side of[-1,1])e.block(u+du+side*.54,4.37,.09,2.95,.18,stone,.19);e.block(u+du,5.82,1.23,.19,.23,stone,.20);e.block(u+du,2.93,1.23,.15,.23,stone,.20);}}
  }
  if(!historic&&e.length>8){const bays=Math.max(2,Math.floor(e.length/4.8));for(let k=0;k<bays;k++){const u=(k+.5)*e.length/bays;e.block(u,6.95,1.13,1.58,.08,glass,.13);for(const side of[-1,1]){e.block(u+side*.6,6.95,.09,1.75,.15,'#6f6c55',.20);e.block(u,6.95+side*.83,1.28,.09,.15,'#a39579',.19);}e.block(u,6.95,.05,1.6,.11,'#6f6c55',.23);}}
 }
 // Smooth entrance center contrasts with the rough blocks of the flanking arms.
 front.block(mid,4.66,10.5,6.70,.12,'#b1977e',.18);
 for(const side of[-1,1]){
  const u=mid+side*5.45;for(let y=1.14;y<7.7;y+=.61)front.block(u,y,.62,.54,.28,stone,.22);
  const pu=mid+side*6.65;
  face(front,pu,8.0,[[-2.43,0],[2.43,0],[0,1.72]],stone,.18,.16);
  front.block(pu,8.0,5.03,.18,.45,stone,.22);
  for(const s of[-1,1])beam(front,pu,8.0,[s*2.5,0],[0,1.78],.09,stone,.39);
  for(const du of[-.54,.54]){front.block(pu+du,4.47,.87,2.35,.07,'#b79b7e',.26);front.block(pu+du,5.73,1.08,.18,.20,stone,.29);}
 }
 function arch(u,door){
  const base=.85,w=2.45,h=3.65,r=w/2,spring=base+h-r;
  const shape=new THREE.Shape();shape.moveTo(-r,base);shape.lineTo(r,base);shape.lineTo(r,spring);shape.absarc(0,spring,r,0,Math.PI,false);shape.closePath();
  const q=front.point(u,.32),g=new THREE.ExtrudeGeometry(shape,{depth:.05,bevelEnabled:false,curveSegments:24});g.rotateY(front.normal);g.translate(q[0],0,q[1]);add(g,glass);
  const arch=new THREE.TorusGeometry(r+.07,.08,6,32,Math.PI);arch.rotateY(front.normal);const aq=front.point(u,.43);arch.translate(aq[0],spring,aq[1]);add(arch,trim);
  for(const side of[-1,1])front.block(u+side*(r+.07),(base+spring)/2,.15,spring-base,.17,trim,.43);
  front.block(u,spring,w,.10,.16,trim,.44);
  if(door){for(const side of[-1,1]){front.block(u+side*.58,base+1.22,1.10,2.35,.08,trim,.42);front.block(u+side*.58,base+1.33,.76,1.84,.04,glass,.48);front.block(u+side*.10,base+1.15,.045,.23,.06,'#c0aa73',.54);front.block(u+side*.58,base+1.27,.72,.035,.045,'#bca576',.53);}}
  else{for(const du of[-.58,0,.58])front.block(u+du,(base+spring)/2,.07,spring-base,.13,trim,.45);front.block(u,base+1.1,w,.08,.13,trim,.45);}
  for(const a of[Math.PI/4,Math.PI/2,Math.PI*.75])beam(front,u,spring,[0,0],[Math.cos(a)*r,Math.sin(a)*r],.033,trim,.47);
  const mq=front.point(u,.39);
  for(const [rr,t]of[[.47,.07],[.30,.055]]){const ring=new THREE.TorusGeometry(rr,t,7,28);ring.rotateY(front.normal);ring.translate(mq[0],5.42,mq[1]);add(ring,pale);}
  const disc=new THREE.CircleGeometry(.19,24);disc.rotateY(front.normal);disc.translate(mq[0],5.42,mq[1]);add(disc,pale);
 }
 for(const du of[-3.3,0,3.3])arch(mid+du,du!==0);
 for(const du of[-1.66,1.66]){front.block(mid+du,4.75,.30,1.04,.14,'#303b35',.43);const q=front.point(mid+du,.56),g=new THREE.SphereGeometry(.14,12,8);g.translate(q[0],5.07,q[1]);add(g,'#dfdfca');}
 const name=front.point(mid,.35);sign?.('V O O R H E E S   H A L L',name[0],6.65,name[1],9.9,front.normal,null,'Georgia','#544a3e');
 // Modern Art Library rises separately behind the historic arms. Its visible
 // clerestory and hip roof are photo-informed, not a reconstructed roof survey.
 polygon(plan.lantern,11.85,1.22,'@campusBrickWarm');
 for(let i=0;i<4;i++){const e=edge(plan.lantern,i);e.block(e.length/2,12.57,e.length-.4,.53,.06,glass,.09);for(let u=.4;u<e.length;u+=.8)e.block(u,12.57,.055,.56,.12,'#67664f',.15);e.block(e.length/2,13.09,e.length+.12,.15,.29,'#776a56',.09);}
 // Light standing seams on the two pale historic roof fields. Restrict them
 // to accepted roof facets so no seam spans an exterior gap or floats in space.
 for(const f of plan.roofFacets.filter(f=>f.name.startsWith('historic'))){
  const us=f.points.map(q=>plan.local([q[0],q[2]])[0]);
  for(let u=Math.ceil(Math.min(...us)/.95)*.95;u<Math.max(...us)-.001;u+=.95){
   const hits=[];
   for(let i=0;i<f.points.length;i++){
    const j=(i+1)%f.points.length,span=us[j]-us[i];if(Math.abs(span)<1e-6)continue;
    const t=(u-us[i])/span;if(t<0||t>1)continue;
    const q=f.points[i].map((v,k)=>v+(f.points[j][k]-v)*t);q[1]+=.015;
    if(!hits.some(p=>Math.hypot(...p.map((v,k)=>v-q[k]))<1e-5))hits.push(q);
   }
   if(hits.length<2)continue;
   const av=new THREE.Vector3(...hits[0]),bv=new THREE.Vector3(...hits[1]),delta=bv.clone().sub(av);if(delta.length()<.1)continue;
   const g=new THREE.CylinderGeometry(.012,.012,delta.length(),5);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));g.translate(...av.add(bv).multiplyScalar(.5).toArray());add(g,'#9aa9a0');
  }
 }
 b.groundFootprints=plan.groundFootprints;
 return true;
}
