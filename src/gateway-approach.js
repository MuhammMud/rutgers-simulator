// Gateway: original approach geometry informed by the architect's entrance and
// cafe promenade photos. OSM centreline coordinates stay unchanged; deck widths,
// grade and guard details are interpretations, not a measured access survey.
import * as THREE from 'three';
import {planGateway} from './gateway-landmark.js';
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function frame(a,b){const length=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/length,tz=(b[1]-a[1])/length;return{length,at:(u,d)=>[a[0]+tx*u+tz*d,a[1]+tz*u-tx*d],local:(x,z)=>[(x-a[0])*tx+(z-a[1])*tz,(x-a[0])*tz-(z-a[1])*tx]};}
export function planGatewayApproach({ways,terrain,sourceFeatures=[],platformHeight=3.7}){
 const byId=new Map([...sourceFeatures,...ways].map(e=>[e.id,e])),b=byId.get(251381727),raw=terrain.heightAt,surfaces=[],paths=[],rails=[],furniture=[];
 const empty={heightAt:raw,surfaces,paths,rails,furniture,pathRenderOverrides:new Map(),modeledPathIds:new Set(),exclude:()=>false,stats:{surfaces:0}};
 if(!b)return empty;
 const model=planGateway(b),{front,promenade,entryAnchor}=model,base=terrain.baseHeightForBuilding(b),floor=base+model.floor;
 function rect(f,id,u0,u1,d0,d1,height,material='@paving'){
  const h=typeof height==='function'?height:()=>height,s={...f,id,kind:'gateway-'+id,u0,u1,d0,d1,height:h,material};
  s.vertices=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(([u,d])=>{const q=f.at(u,d);return[q[0],h(u,d),q[1]];});surfaces.push(s);return s;
 }
 // Near-grade main entrance, with no invented grand stair. Same floor as model.
 const center=front.point(front.length/2),unit=front.point(front.length/2+1),outside=front.point(front.length/2,1),f={at:(u,d)=>[center[0]+u*(unit[0]-center[0])+d*(outside[0]-center[0]),center[1]+u*(unit[1]-center[1])+d*(outside[1]-center[1])],local:(x,z)=>[(x-center[0])*(unit[0]-center[0])+(z-center[1])*(unit[1]-center[1]),(x-center[0])*(outside[0]-center[0])+(z-center[1])*(outside[1]-center[1])]};
 const apronWidth=front.length-.2,apronDepth=4.3,entryHeight=(u,d)=>floor+(raw(...f.at(u,apronDepth))+.085-floor)*smooth((d-.7)/(apronDepth-.7));
 for(let j=0;j<12;j++)for(let i=0;i<12;i++)rect(f,'entry-'+i+'-'+j,-apronWidth/2+apronWidth*i/12,-apronWidth/2+apronWidth*(i+1)/12,.05+(apronDepth-.05)*j/12,.05+(apronDepth-.05)*(j+1)/12,entryHeight,'@campusLimestone');
 paths.push({id:'gateway-main-entry',tags:{highway:'footway',source:'Photo-informed near-grade bookstore entry'},points:[f.at(0,apronDepth),f.at(0,.15)]});
 const cafe=model.entries.cafe,cf={at:(u,d)=>promenade.point(cafe.u+u,d),local:(x,z)=>{const q=promenade.local([x,z]);return[q[0]-cafe.u,q[1]];}};
 rect(cf,'cafe-threshold',-cafe.width/2,cafe.width/2,.06,1.05,floor,'@campusLimestone');
 paths.push({id:'gateway-cafe-entry',tags:{highway:'footway',source:'Photo-supported cafe doors; interpreted sill'},points:[cf.at(0,1.05),cf.at(0,.15)]});
 const sourceIds=[442698060,442698059,1316486021],source=sourceIds.map(id=>byId.get(id));
 if(source.some(e=>!e?.points?.length))return{...empty,surfaces,paths,entryAnchor,floor,stats:{surfaces:surfaces.length,missingPromenadeSources:true}};
 const route=[...source[0].points].reverse();
 for(const way of source.slice(1)){const points=way.points,previous=route.at(-1),reverse=Math.hypot(previous[0]-points.at(-1)[0],previous[1]-points.at(-1)[1])<Math.hypot(previous[0]-points[0][0],previous[1]-points[0][1]);route.push(...(reverse?[...points].reverse():points).slice(1));}
 const frames=[];let length=0;for(let i=1;i<route.length;i++){const fr=frame(route[i-1],route[i]);frames.push({...fr,start:length});length+=fr.length;}
 const at=(station,d=0)=>{const fr=frames.find(e=>station<=e.start+e.length+1e-8)||frames.at(-1);return fr.at(station-fr.start,d);};
 const width=s=>6-(6-3)*smooth((s-47)/19);
 const startHeight=raw(...route[0])+.085;
 // Cafe side doors share the main floor. Only the garage/bridge approach beyond
 // the cafe rises to the separately reviewed station platform estimate.
 const deckHeight=s=>s<8?startHeight+(floor-startHeight)*smooth(s/8):s<=48?floor:floor+(platformHeight-floor)*smooth((s-48)/(length-48));
 for(const fr of frames){const count=Math.ceil(fr.length/.7);for(let k=0;k<count;k++){
  const u0=fr.length*k/count,u1=fr.length*(k+1)/count,s0=fr.start+u0,s1=fr.start+u1,half0=width(s0)/2,half1=width(s1)/2;
  // Fixed-width sub-strips use the narrower end at tapered segments; adjacent
  // difference is centimetres and closed by a full-size outer coping below.
  const half=Math.min(half0,half1),bands=6;
  for(let j=0;j<bands;j++){const d0=-half+2*half*j/bands,d1=-half+2*half*(j+1)/bands;rect(fr,'deck-'+frames.indexOf(fr)+'-'+k+'-'+j,u0,u1,d0,d1,u=>deckHeight(fr.start+u),(Math.floor(s0/1.6)+j)%5===0?'#b48170':'#c9bda6');}
 }}
 // Continuous outer guard and low masonry upstand; leave Somerset mouth open.
 const railStations=[7];for(let s=8;s<length;s+=1)railStations.push(s);railStations.push(length);
 for(let i=1;i<railStations.length;i++){const a=railStations[i-1],c=railStations[i];rails.push({a:at(a,width(a)/2+.02),b:at(c,width(c)/2+.02),ha:deckHeight(a),hb:deckHeight(c),id:'outer-guard'});}
 for(let s=52;s<length;s+=1){const c=Math.min(length,s+1);rails.push({a:at(s,-width(s)/2-.02),b:at(c,-width(c)/2-.02),ha:deckHeight(s),hb:deckHeight(c),id:'bridge-inner-guard'});}
 // Photo-supported cafe seating sits beside the wall, keeping the middle clear.
 // Exact table positions are interpreted. No unsourced dense planting added.
 for(const s of[15,25])furniture.push({kind:'cafe-table',point:at(s,-2.0),height:deckHeight(s),radius:.4});
 paths.push({id:'gateway-promenade',tags:{highway:'footway',source:'Unchanged OSM route; authored elevated deck profile'},points:[...Array.from({length:Math.ceil(length/2)},(_,i)=>at(i*length/Math.ceil(length/2))),at(length)]});
 const bounds=surfaces.map(s=>{const xs=s.vertices.map(v=>v[0]),zs=s.vertices.map(v=>v[2]);return{minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs),s};});
 const cells=new Map(),size=8,key=(x,z)=>`${x},${z}`;for(const bb of bounds)for(let x=Math.floor((bb.minX-1)/size);x<=Math.floor((bb.maxX+1)/size);x++)for(let z=Math.floor((bb.minZ-1)/size);z<=Math.floor((bb.maxZ+1)/size);z++){const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(bb);}const nearby=(x,z)=>cells.get(key(Math.floor(x/size),Math.floor(z/size)))||[];
 const heightAt=(x,z)=>{let h=raw(x,z);for(const bb of nearby(x,z)){if(x<bb.minX-.7||x>bb.maxX+.7||z<bb.minZ-.7||z>bb.maxZ+.7)continue;const s=bb.s,[u,d]=s.local(x,z),gap=Math.hypot(Math.max(s.u0-u,0,u-s.u1),Math.max(s.d0-d,0,d-s.d1));if(gap>.7)continue;const target=s.height(clamp(u,s.u0,s.u1),clamp(d,s.d0,s.d1))-.2;h=Math.min(h,h+(target-h)*(1-smooth(gap/.7)));}return h;};
 const exclude=(x,z,r=0)=>bounds.some(bb=>{if(x<bb.minX-r||x>bb.maxX+r||z<bb.minZ-r||z>bb.maxZ+r)return false;const[u,d]=bb.s.local(x,z);return u>=bb.s.u0-r&&u<=bb.s.u1+r&&d>=bb.s.d0-r&&d<=bb.s.d1+r;});
 const pathRenderOverrides=new Map(sourceIds.map(id=>[id,[]]));
 return{heightAt,surfaces,paths,rails,furniture,entryAnchor,floor,platformHeight,route,frames,at,length,width,deckHeight,exclude,pathRenderOverrides,modeledPathIds:new Set(sourceIds),stats:{surfaces:surfaces.length,promenadeLengthM:length,playableBoundaryUnchanged:true,accuracy:'Exact OSM centreline and footprint, photo-informed6m cafe terrace tapering to3m bridge; entrance datum from local DEM, station platform+3.7m interpreted from embankment/photo relationship.'}};
}
export function addGatewayApproach(plan,{add,box,circles=[]}){
 for(const s of plan.surfaces){const v=[],uv=[];for(const ids of[[0,1,2],[0,2,3]]){let[a,b,c]=ids.map(i=>s.vertices[i]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const q of[a,b,c]){v.push(...q);uv.push(q[0],q[2]);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,s.material);}
 function beam(a,b,ha,hb,rise,radius,material){const av=new THREE.Vector3(a[0],ha+rise,a[1]),bv=new THREE.Vector3(b[0],hb+rise,b[1]),g=new THREE.CylinderGeometry(radius,radius,av.distanceTo(bv),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),bv.clone().sub(av).normalize()));g.translate(...av.add(bv).multiplyScalar(.5).toArray());add(g,material);}
 for(const r of plan.rails){const len=Math.hypot(r.b[0]-r.a[0],r.b[1]-r.a[1]),yaw=Math.atan2(r.b[0]-r.a[0],r.b[1]-r.a[1]),x=(r.a[0]+r.b[0])/2,z=(r.a[1]+r.b[1])/2,h=(r.ha+r.hb)/2;
  box(x,h-.12,z,.23,.44,len+.035,'@campusLimestone',yaw);box(r.a[0],r.ha+.48,r.a[1],.045,.96,.045,'@campusMetal');
  beam(r.a,r.b,r.ha,r.hb,.96,.027,'@campusMetal');beam(r.a,r.b,r.ha,r.hb,.18,.022,'@campusMetal');
  const n=Math.max(1,Math.ceil(len/.18));for(let i=0;i<=n;i++){const t=i/n,xx=r.a[0]+(r.b[0]-r.a[0])*t,zz=r.a[1]+(r.b[1]-r.a[1])*t,yy=r.ha+(r.hb-r.ha)*t;box(xx,yy+.56,zz,.016,.76,.016,'@campusMetal');circles.push({x:xx,z:zz,r:.04,kind:'gateway-guard'});}
 }
 // Thin deck fascia below the pavers expresses the elevated edge rather than
 // inventing a vertical terrain bank. Building-side support remains masonry.
 for(const fr of plan.frames||[]){const n=Math.ceil(fr.length/1.5);for(let k=0;k<n;k++){const u0=k*fr.length/n,u1=(k+1)*fr.length/n,s=fr.start+(u0+u1)/2,q=fr.at((u0+u1)/2,0);box(q[0],plan.deckHeight(s)-.23,q[1],plan.width(s),.28,u1-u0+.03,'#a4a295',Math.atan2(fr.at(1,0)[0]-fr.at(0,0)[0],fr.at(1,0)[1]-fr.at(0,0)[1]));}}
 for(const t of plan.furniture){const[x,z]=t.point,y=t.height,top=new THREE.CylinderGeometry(t.radius,t.radius,.06,20);top.translate(x,y+.72,z);add(top,'@campusMetal');box(x,y+.36,z,.07,.7,.07,'@campusMetal');circles.push({x,z,r:t.radius,kind:'gateway-cafe-table'});for(const side of[-1,1]){const sx=x+side*.65,seat=new THREE.CylinderGeometry(.21,.21,.045,14);seat.translate(sx,y+.43,z);add(seat,'@campusMetal');box(sx,y+.22,z,.045,.42,.045,'@campusMetal');box(sx,y+.66,z-.18,.4,.42,.04,'@campusMetal');circles.push({x:sx,z,r:.23,kind:'gateway-cafe-chair'});}}
 return plan.stats;
}
