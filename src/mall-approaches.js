import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
import {segmentDistance} from './physics.js';
import {planFordEducation} from './ford-education-landmarks.js';

// Section-02 photo-supported entry connections. OSM fixes walls and connecting
// footways; widths, local grading and handrail dimensions remain interpretations.
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{const t=clamp(v);return t*t*(3-2*t);};
const ring=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p;
function nearest(points,q){
 let best=null,distance=Infinity;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],run=dx*dx+dz*dz;
  if(run<1e-8)continue;const t=clamp(((q[0]-a[0])*dx+(q[1]-a[1])*dz)/run),p=[a[0]+dx*t,a[1]+dz*t],d=Math.hypot(p[0]-q[0],p[1]-q[1]);
  if(d<distance){best=p;distance=d;}
 }
 return best;
}
function triangle(points,heights,ground,kind,sourceId){
 const[a,b,c]=points,det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const local=(x,z)=>{const u=((x-a[0])*(c[1]-a[1])-(z-a[1])*(c[0]-a[0]))/det,v=((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]))/det;return u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7?[u,v]:[Infinity,Infinity];};
 const interp=(values,u,v)=>values[0]+(values[1]-values[0])*u+(values[2]-values[0])*v;
 return{kind,sourceId,u0:0,u1:1,d0:0,d1:1,local,at:(u,v)=>[a[0]+(b[0]-a[0])*u+(c[0]-a[0])*v,a[1]+(b[1]-a[1])*u+(c[1]-a[1])*v],height:(u,v)=>interp(heights,u,v),ground:(u,v)=>interp(ground,u,v),vertices:points.map((p,i)=>[p[0],heights[i],p[1]])};
}
export function planMallApproaches({ways,terrain}){
 const byId=new Map(ways.map(w=>[w.id,w])),base=terrain.heightAt,surfaces=[],paths=[],entries=[],forecourts=[];
 const quad=(points,heights,ground,kind,id)=>{for(const indices of[[0,1,2],[0,2,3]])surfaces.push(triangle(indices.map(i=>points[i]),indices.map(i=>heights[i]),indices.map(i=>ground[i]),kind,id));};
 function approach({id,buildingId,edgeIndex,start,sourcePathId,threshold,width=2.8,porch=0,rail=false,doorOffset=.3,doorPoint}){
  const building=byId.get(buildingId);if(!building?.points)return;
  const edge=createLandmarks({}).edge(ring(building.points),edgeIndex),origin=edge.point(0),unit=edge.point(1),outside=edge.point(0,1);
  const mid=doorPoint?(doorPoint[0]-origin[0])*(unit[0]-origin[0])+(doorPoint[1]-origin[1])*(unit[1]-origin[1]):edge.length/2;
  if(doorPoint)doorOffset=(doorPoint[0]-origin[0])*(outside[0]-origin[0])+(doorPoint[1]-origin[1])*(outside[1]-origin[1]);
  const door=edge.point(mid,doorOffset),end=edge.point(mid,Math.max(doorOffset,porch));
  const source=byId.get(sourcePathId),a=source?.points?nearest(source.points,end):start;
  if(!a)return;const length=Math.hypot(end[0]-a[0],end[1]-a[1]);if(length<.2)return;
  const tangent=[(end[0]-a[0])/length,(end[1]-a[1])/length],normal=[-tangent[1],tangent[0]],at=(u,d=0)=>[a[0]+tangent[0]*u+normal[0]*d,a[1]+tangent[1]*u+normal[1]*d];
  const top=terrain.baseHeightForBuilding(building)+threshold,shoulder=6;
  // A doorstep may nearly touch an existing sidewalk (Ford south). Grade the
  // surrounding lawn/sidewalk over several metres; never squeeze its residual
  // height difference into a one-metre ramp or add an unsupported stair flight.
  const blendRun=length<3?4:0,startStation=-blendRun,startTop=base(...at(startStation))+.1;
  // Zero endpoint derivative avoids the sharp crease made by a rigid plateau.
  // Longitudinal grading and lateral lawn falloff use the same sampled mesh.
  const centerTop=u=>startTop+(top-startTop)*smooth((u-startStation)/(length-startStation));
  const half=u=>1.2+(width/2-1.2)*smooth(u/length);
  const values=(u,d)=>{
   const q=at(u,d),influence=1-smooth((Math.abs(d)-half(u))/shoulder),entryBlend=smooth((u-startStation)/Math.min(2,(length-startStation)*.25)),weight=influence*entryBlend,grade=base(...q)*(1-weight)+(centerTop(u)-.1)*weight;
   return{q,ground:grade,height:grade+.1*influence};
  };
  const stations=[...Array.from({length:Math.ceil(blendRun/.65)},(_,i)=>startStation+blendRun*i/Math.ceil(blendRun/.65)),...Array.from({length:Math.ceil(length/.65)+1},(_,i)=>length*i/Math.ceil(length/.65))],bands=8;
  for(let j=0;j<stations.length-1;j++){
   const u0=stations[j],u1=stations[j+1];
   for(const zone of[-1,0,1]){
    const n=zone===0?4:bands;
    for(let k=0;k<n;k++){
     const d=(u,t)=>zone===0?half(u)*(2*t-1):zone*(half(u)+shoulder*t);
     const corners=[[u0,d(u0,k/n)],[u1,d(u1,k/n)],[u1,d(u1,(k+1)/n)],[u0,d(u0,(k+1)/n)]].map(v=>values(...v));
     quad(corners.map(v=>v.q),corners.map(v=>v.height),corners.map(v=>v.ground),zone===0&&u0>=0?'mall-entry-path':'mall-entry-lawn',id);
    }
   }
  }
  // Portico floor joins the approach with a level surface through its center.
  // It does not make a stair pedestal or alter the columns' collision objects.
  if(porch>doorOffset){
   const p=[edge.point(mid-width/2,doorOffset),edge.point(mid+width/2,doorOffset),edge.point(mid+width/2,porch),edge.point(mid-width/2,porch)];
   quad(p,p.map(()=>top),p.map(()=>top-.1),'mall-entry-porch',id);
  }
  paths.push({id,tags:{highway:'footway',source:'Photo-informed entrance connection; interpreted grading and width, not surveyed'},points:[a,end,...(porch>doorOffset?[door]:[])]});
  entries.push({id,buildingId,sourcePathId,edge,mid,a,end,door,at,length,width,shoulder,top,startTop,centerTop,half,rail,porch,startStation});
 }
 approach({id:'murray-entry',buildingId:251382144,edgeIndex:4,start:[66.14,-91.55],threshold:.22,width:3.0,rail:true});
 approach({id:'milledoler-entry',buildingId:251382139,edgeIndex:0,start:[41.74,-137.58],threshold:.22,width:3.05,rail:true});
 approach({id:'van-dyck-entry',buildingId:251382375,edgeIndex:7,sourcePathId:182887162,start:[-1.61,-122.84],threshold:.22,width:4.5,porch:2.12,rail:true});
 const ford=byId.get(251381699),education=byId.get(251381846);
 if(ford)for(const [i,entry]of planFordEducation(ford).entries.entries())approach({id:`ford-${i===0?'north':'south'}-entry`,buildingId:ford.id,edgeIndex:entry.edge,sourcePathId:i===0?442817383:182887218,threshold:entry.threshold,width:2.15,doorPoint:entry.point});
 if(education){const entry=planFordEducation(education).entries[0];approach({id:'education-entry',buildingId:education.id,edgeIndex:entry.edge,sourcePathId:688541177,threshold:entry.threshold,width:3.2,doorPoint:entry.point,porch:.05});}

 if(education){
  // The Rutgers FAQ photograph shows paving continuously along the Seminary-
  // facing glass/column frontage. Keep its 2.4m modeled canopy recess paved,
  // with an estimated 2m outside apron, following local grade rather than a
  // whole-building raised platform. The unmeasured width is explicit below.
  const edge=createLandmarks({}).edge(ring(education.points),3),origin=edge.point(0),unit=edge.point(1),outside=edge.point(0,1);
  const local=(x,z)=>[(x-origin[0])*(unit[0]-origin[0])+(z-origin[1])*(unit[1]-origin[1]),(x-origin[0])*(outside[0]-origin[0])+(z-origin[1])*(outside[1]-origin[1])];
  const u0=.15,u1=edge.length-.15,d0=-2.4,d1=2,original=surfaces.filter(s=>s.sourceId==='education-entry');
  const entry=entries.find(e=>e.id==='education-entry');
  const sample=(x,z)=>{
   let top=-Infinity;for(const s of original){const[u,v]=s.local(x,z);if(Number.isFinite(u))top=Math.max(top,s.height(u,v));}
   if(top===-Infinity)top=base(x,z)+.1;
   const[u,d]=local(x,z),weight=(1-smooth((Math.abs(u-entry.mid)-entry.width/2)/4))*(1-smooth((d-entry.porch)/1.5));
   return top*(1-weight)+entry.top*weight;
  };
  // Clip existing path/lawn triangles at the apron boundary. Simply laying a
  // second paved skin over them would leave grass or conflicting support above
  // the paving. Intersections preserve the original triangle interpolation.
  const planes=[p=>local(p.v[0],p.v[2])[0]-u0,p=>u1-local(p.v[0],p.v[2])[0],p=>local(p.v[0],p.v[2])[1]-d0,p=>d1-local(p.v[0],p.v[2])[1]];
  const clip=(polygon,plane,keepInside)=>{
   const result=[];
   for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length],da=plane(a),db=plane(b),ia=keepInside?da>=-1e-9:da<=1e-9,ib=keepInside?db>=-1e-9:db<=1e-9;
    if(ia)result.push(a);
    if(ia!==ib){const t=da/(da-db);result.push({v:a.v.map((v,j)=>v+(b.v[j]-v)*t),ground:a.ground+(b.ground-a.ground)*t});}
   }
   return result;
  };
  for(let i=surfaces.length-1;i>=0;i--)if(surfaces[i].sourceId==='education-entry')surfaces.splice(i,1);
  for(const s of original){
   let remaining=s.vertices.map(v=>{const[u,w]=s.local(v[0],v[2]);return{v,ground:s.ground(u,w)};});
   for(const plane of planes){
    if(!remaining.length)break;const pieces=clip(remaining,plane,false);remaining=clip(remaining,plane,true);
    for(let i=1;i<pieces.length-1;i++){
     const vertices=[pieces[0],pieces[i],pieces[i+1]],p=vertices.map(v=>[v.v[0],v.v[2]]),area=Math.abs((p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[1][1]-p[0][1])*(p[2][0]-p[0][0]));
     if(area>1e-8)surfaces.push(triangle(p,vertices.map(v=>v.v[1]),vertices.map(v=>v.ground),s.kind,s.sourceId));
    }
   }
  }
  const nu=Math.ceil((u1-u0)/.55),nd=Math.ceil((d1-d0)/.55);
  for(let i=0;i<nu;i++)for(let j=0;j<nd;j++){
   const a=u0+(u1-u0)*i/nu,b=u0+(u1-u0)*(i+1)/nu,c=d0+(d1-d0)*j/nd,d=d0+(d1-d0)*(j+1)/nd;
   const points=[[a,c],[b,c],[b,d],[a,d]].map(q=>edge.point(...q)),heights=points.map(q=>sample(...q));
   quad(points,heights,heights.map(h=>h-.1),'mall-education-forecourt','education-forecourt');
  }
  forecourts.push({id:'education-forecourt',edge,local,u0,u1,d0,d1,widthM:4.4,canopyRecessM:2.4,outsideApronM:2,dimensions:'Estimated from photo context; not measured or surveyed'});
  paths.push({id:'education-forecourt',tags:{highway:'footway',source:'Photo-supported continuous frontage paving; width estimated'},points:[edge.point(u0,-.2),edge.point(u1,-.2)]});
 }

 // Index the shared triangles for both terrain grading and walking support.
 const cells=new Map(),size=8,key=(x,z)=>`${x},${z}`;
 for(const s of surfaces){const xs=s.vertices.map(v=>v[0]),zs=s.vertices.map(v=>v[2]);for(let x=Math.floor(Math.min(...xs)/size);x<=Math.floor(Math.max(...xs)/size);x++)for(let z=Math.floor(Math.min(...zs)/size);z<=Math.floor(Math.max(...zs)/size);z++){const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s);}}
 const heightAt=(x,z)=>{
  let h=-Infinity;for(const s of cells.get(key(Math.floor(x/size),Math.floor(z/size)))||[]){const[u,v]=s.local(x,z);if(Number.isFinite(u))h=Math.max(h,s.ground(u,v));}
  return h===-Infinity?base(x,z):h;
 };
 // Keep new trees/shrubs clear of paving; softened lawns remain plantable.
 const exclude=(x,z,r=0)=>entries.some(e=>segmentDistance(x,z,e.a,e.door)<=e.width/2+r+.35)||forecourts.some(f=>{const[u,d]=f.local(x,z);return u>=f.u0-r&&u<=f.u1+r&&d>=f.d0-r&&d<=f.d1+r;});
 return{heightAt,surfaces,paths,entries,forecourts,exclude,stats:{entrances:entries.length,educationForecourtWidthM:forecourts[0]?.widthM??0,educationForecourtWidthAccuracy:'Estimated: 2.4m canopy recess plus 2m outside apron',accuracy:'Source footprints/footways and photo-supported entry arrangements; continuous local grading, widths and heights are modeled estimates.'}};
}
export function addMallApproaches(plan,{add,box,circles=[]}){
 for(const s of plan.surfaces){let[a,b,c]=s.vertices.map(v=>[...v]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([a[0],a[2],b[0],b[2],c[0],c[2]],2));g.computeVertexNormals();add(g,s.kind==='mall-entry-lawn'?'@grass':'@campusLimestone');}
 for(const e of plan.entries.filter(e=>e.rail))for(const side of[-1,1]){
  // Short rails at the doorway, where reference photos establish them. The
  // wider Mall connection remains open; there is no invented stair enclosure.
  const start=Math.max(0,e.length-3.4),end=e.length-.25,n=3;
  for(let i=0;i<n;i++){
   const u=start+(end-start)*i/n,v=start+(end-start)*(i+1)/n;
   const a=e.at(u,side*(e.half(u)-.13)),b=e.at(v,side*(e.half(v)-.13)),ha=e.centerTop(u),hb=e.centerTop(v);
   if(box)box(a[0],ha+.46,a[1],.045,.92,.045,'@campusMetal');circles.push({x:a[0],z:a[1],r:.045});
   for(const rise of[.5,.92]){const aa=new THREE.Vector3(a[0],ha+rise,a[1]),bb=new THREE.Vector3(b[0],hb+rise,b[1]),g=new THREE.CylinderGeometry(.022,.022,aa.distanceTo(bb),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),bb.clone().sub(aa).normalize()));g.translate(...aa.add(bb).multiplyScalar(.5).toArray());add(g,'@campusMetal');}
   if(i===n-1){if(box)box(b[0],hb+.46,b[1],.045,.92,.045,'@campusMetal');circles.push({x:b[0],z:b[1],r:.045});}
  }
 }
 return plan.stats;
}
