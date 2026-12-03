// Yard shelter867545723: original photo-informed geometry, not photo textures.
// Exact OSM roof XY; 2018 Senate / 2024 Rutgers guide establish open structure.
import * as THREE from 'three';
import {inside,segmentDistance} from './physics.js';
export const YARD_TRANSIT_SHELTER_ID=867545723;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function planYardTransitShelter(b,{heightAt=()=>0}={}){
 if(b?.id!==YARD_TRANSIT_SHELTER_ID)return null;
 const roof=b.points.slice(0,-1),a=roof[0].map((v,i)=>(v+roof[1][i])/2),end=roof[3].map((v,i)=>(v+roof[4][i])/2),length=Math.hypot(end[0]-a[0],end[1]-a[1]),u=[(end[0]-a[0])/length,(end[1]-a[1])/length],v=[-u[1],u[0]];
 const point=(along,across)=>[a[0]+u[0]*along+v[0]*across,a[1]+u[1]*along+v[1]*across],local=(x,z)=>[(x-a[0])*u[0]+(z-a[1])*u[1],(x-a[0])*v[0]+(z-a[1])*v[1]];
 const width=(Math.hypot(roof[0][0]-roof[1][0],roof[0][1]-roof[1][1])+Math.hypot(roof[3][0]-roof[4][0],roof[3][1]-roof[4][1]))/2;
 const posts=Array.from({length:4},(_,i)=>({along:.8+(length-1.6)*i/3,across:-.92}));
 // Lower curved stems occupy a narrow landward strip; keep the broad curbside
 // lane clear. Upper cantilevers are above the player's head.
 const groundFootprints=posts.map(s=>[[s.along-.2,-1.13],[s.along+.2,-1.13],[s.along+.2,-.43],[s.along-.2,-.43]].map(p=>point(...p)));
 const anchor=point(length/2,0),base=heightAt(...anchor),surfaces=[];
 // The mapped roof stands ~11m from College Ave centerline. Its curbside edge
 // stops short of the rendered 8m sidewalk radius; continue the photo-supported
 // pale forecourt to across3.25, overlapping that sidewalk without touching road.
 const pad={u0:-.35,u1:length+.35,d0:-width/2-.35,d1:3.25};
 const lift=d=>d>width/2?.17+(.0325-.17)*clamp((d-width/2)/(3.1-width/2),0,1):.17;
 const h=(along,across)=>heightAt(...point(along,across))+lift(across);
 const nu=Math.ceil((pad.u1-pad.u0)/1.1),nd=Math.ceil((pad.d1-pad.d0)/.9);
 for(let i=0;i<nu;i++)for(let j=0;j<nd;j++){
  const u0=pad.u0+(pad.u1-pad.u0)*i/nu,u1=pad.u0+(pad.u1-pad.u0)*(i+1)/nu,d0=pad.d0+(pad.d1-pad.d0)*j/nd,d1=pad.d0+(pad.d1-pad.d0)*(j+1)/nd;
  const coords=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]],hh=coords.map(p=>h(...p));
  // Cache the sampled plane. Do not call a live world support closure here:
  // these surfaces are themselves subsequently included in walking support.
  for(const ids of [[0,1,2],[0,2,3]]){
   const poly=ids.map(k=>point(...coords[k])),heights=ids.map(k=>hh[k]);
   const [A,B,C]=poly,den=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);
   const height=(x,z)=>{const aa=((B[1]-C[1])*(x-C[0])+(C[0]-B[0])*(z-C[1]))/den,bb=((C[1]-A[1])*(x-C[0])+(A[0]-C[0])*(z-C[1]))/den;return aa*heights[0]+bb*heights[1]+(1-aa-bb)*heights[2];};
   surfaces.push({id:'yard-waiting-'+surfaces.length,kind:'yard-shelter-paving',u0:Math.min(...poly.map(p=>p[0])),u1:Math.max(...poly.map(p=>p[0])),d0:Math.min(...poly.map(p=>p[1])),d1:Math.max(...poly.map(p=>p[1])),local:(x,z)=>(inside(x,z,poly)||poly.some((p,i)=>segmentDistance(x,z,p,poly[(i+1)%3])<1e-7))?[x,z]:[Infinity,Infinity],height,vertices:poly.map((p,k)=>[p[0],heights[k],p[1]]),material:(d0+d1)/2<width/2?((i+j)%7===0?'#af7567':'#bf8b7a'):'@paving'});
  }
 }
 return {roof,length,width,point,local,anchor,posts,groundFootprints,base,surfaces,pad,roofHeight:3.72,exclude:(x,z,r=0)=>{const[along,across]=local(x,z);return along>=pad.u0-r&&along<=pad.u1+r&&across>=pad.d0-r&&across<=pad.d1+r;}};
}
export function buildYardTransitShelter(b,api){
 if(b?.id!==YARD_TRANSIT_SHELTER_ID)return false;
 const p=api.yardShelterPlan||planYardTransitShelter(b,{heightAt:api.heightAt||(()=>api.baseHeight||0)}),{point,length,width,base}=p;
 b.groundFootprints=p.groundFootprints;
 const add=(g,color)=>{g.userData.grounded=true;api.add(g,color);};
 const box=(along,across,y,w,h,d,color)=>{const g=new THREE.BoxGeometry(w,h,d);g.rotateY(Math.atan2(-p.point(1,0)[1]+p.point(0,0)[1],p.point(1,0)[0]-p.point(0,0)[0]));const q=point(along,across);g.translate(q[0],base+y,q[1]);add(g,color);};
 const steel='#343b3a',red='#af302f';
 // Source projection is retained exactly; small red pane variations suggest
 // the observed translucent canopy without a copied photograph or shader cost.
 const outline=p.roof.map(q=>new THREE.Vector2(q[0],-q[1]));
 const roof=new THREE.ShapeGeometry(new THREE.Shape(outline));roof.rotateX(-Math.PI/2);roof.translate(0,base+p.roofHeight,0);add(roof,'#ce5950');
 const underside=roof.clone();underside.translate(0,-.035,0);for(let i=0;i<underside.index.count;i+=3){const a=underside.index.getX(i);underside.index.setX(i,underside.index.getX(i+2));underside.index.setX(i+2,a);}underside.computeVertexNormals();add(underside,'#a44e42');
 for(let i=0;i<p.roof.length;i++){
  const a=p.roof[i],b=p.roof[(i+1)%p.roof.length],dx=b[0]-a[0],dz=b[1]-a[1],g=new THREE.BoxGeometry(.1,.12,Math.hypot(dx,dz));g.rotateY(Math.atan2(dx,dz));g.translate((a[0]+b[0])/2,base+p.roofHeight+.025,(a[1]+b[1])/2);add(g,red);
 }
 for(let s=.25;s<length;s+=1.05)box(s,0,p.roofHeight-.09,.08,.13,width-.12,red);
 for(const across of[-.67,.67])box(length/2,across,p.roofHeight-.07,length-.15,.1,.065,red);
 for(const station of p.posts){
  const q=point(station.along,station.across),floor=(api.heightAt?.(...q)??base)-base;
  // Curved I-section-like support: thin outer flanges with a central web.
  // Lower rise stays almost upright; cantilever curls curbward above head height.
  const curve=Array.from({length:18},(_,i)=>{const t=i/17;return[-.92+2.1*t*t*t,floor+(p.roofHeight-.27-floor)*t];});
  for(const alongShift of[-.13,.13,0]){
   const radius=alongShift===0?.085:.12,shape=new THREE.Shape();
   curve.forEach(([x,y],i)=>i?shape.lineTo(x-radius,y):shape.moveTo(x-radius,y));
   for(const[x,y]of[...curve].reverse())shape.lineTo(x+radius,y);shape.closePath();
   const g=new THREE.ExtrudeGeometry(shape,{depth:alongShift===0?.19:.035,bevelEnabled:false,steps:1});const a=g.attributes.position;
   for(let k=0;k<a.count;k++){const xy=point(station.along+alongShift+a.getZ(k)-(alongShift===0?.095:.0175),a.getX(k));a.setXYZ(k,xy[0],base+a.getY(k),xy[1]);}g.computeVertexNormals();add(g,steel);
  }
  box(station.along,0,p.roofHeight-.24,.27,.24,width-.2,steel);
  box(station.along,-.92,floor+.065,.42,.13,.48,steel);
 }
 for(const s of p.surfaces){const g=new THREE.BufferGeometry(),a=s.vertices;g.setAttribute('position',new THREE.Float32BufferAttribute([...a[0],...a[2],...a[1]],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([a[0][0],a[0][2],a[2][0],a[2][2],a[1][0],a[1][2]],2));g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){g.setAttribute('position',new THREE.Float32BufferAttribute(a.flat(),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(a.flatMap(q=>[q[0],q[2]]),2));g.computeVertexNormals();}add(g,s.material);}
 return true;
}
