// NBTS's 2014 building, not historic Sage Library. Source XY is unchanged.
// Multi-view NBTS/DEVCO study: source outline is retained; roof subdivisions
// and facade dimensions are interpretations, not measured construction drawings.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';

export const SEMINARY_ID=372376846;
export function buildSeminary(b,api){
 if(b.id!==SEMINARY_ID)return false;
 const {polygon,box,add,sign}=api,{edge}=createLandmarks(api);
 const points=b.points, p=Math.hypot(points[0][0]-points.at(-1)[0],points[0][1]-points.at(-1)[1])<.01?points.slice(0,-1):points;
 const brick='@campusBrickWarm',metal='@campusMetal',dark='#34403f';
 // The source's southeast chapel projection is separate from the two-storey
 // teaching/office wing. This shared cut preserves the exact union of the outline.
 const chapel=p.slice(7,15),main=[...p.slice(0,8),p[14]];
 polygon(p,-3.5,3.62,brick); // Buried foundation; never a new footprint plateau.
 polygon(main,.12,7.0,brick);polygon(main,7.12,1.48,dark);
 polygon(chapel,.12,7.48,brick);polygon(chapel,7.6,.8,dark);
 function glass(e,u,y,w,h,cols=3,rows=3,offset=.16){
  e.block(u,y,w+.16,h+.16,.12,dark,offset);
  e.block(u,y,w,h,.06,'@campusGlass',offset+.08);
  for(let k=0;k<=cols;k++)e.block(u-w/2+k*w/cols,y,.075,h+.14,.18,dark,offset+.15);
  for(let k=0;k<=rows;k++)e.block(u,y-h/2+k*h/rows,w+.12,.075,.18,dark,offset+.15);
 }
 for(let i=0;i<p.length;i++){
  const e=edge(p,i);if(e.length<.2)continue;
  const chapelEdge=i>=7&&i<14,h=chapelEdge?7.6:8.6;
  e.block(e.length/2,.35,e.length,.48,.16,'#b4a48c',.09);
  e.block(e.length/2,h-.1,e.length+.08,.2,.36,dark,.12);
  if(chapelEdge){
   // Tall chapel glazing and a continuous low clerestory below its hip roof.
   if(e.length>6.3){
    const slots=i===12?[.12,.88]:[.5];
    for(const f of slots)glass(e,e.length*f,3.95,1.12,6.15,1,8);
   }
   if(e.length>2)glass(e,e.length*.5,7.98,e.length-.7,.58,Math.max(1,Math.floor(e.length/2.7)),1,.1);
  }else if([4,5,6].includes(i)){
   // Broad curtain wall belongs to the courtyard connector, not College Avenue.
   const w=e.length-.85;glass(e,e.length/2,4.2,w,7.8,Math.max(2,Math.round(w/2.3)),8);
   e.block(e.length/2,4.35,w,.38,.22,metal,.32);
  }else if(e.length>4){
   // A gray continuous clerestory above brick piers is the street signature.
   glass(e,e.length/2,7.85,e.length-.55,1.22,Math.max(2,Math.round(e.length/1.7)),1,.09);
   const n=Math.max(1,Math.floor(e.length/7.3)),bay=Math.min(3.15,e.length/n-1.6);
   for(let k=0;k<n;k++){
    const u=(k+.5)*e.length/n;
    glass(e,u,2.35,bay,3.85,3,3,.03);
    // Deep masonry cheeks make openings read as recesses without moving the
    // source wall/collision polygon; warm coping catches the storybook light.
    for(const side of[-1,1])e.block(u+side*(bay/2+.28),3.15,.55,6.15,.62,brick,.28);
    e.block(u,4.55,bay+1.1,.56,.62,brick,.28);
    e.block(u,.36,bay+.1,.18,.5,'@campusLimestone',.23);
   }
  }
 }
 // Recessed-looking entrance frames stay at mapped access endpoints. Actual
 // thresholds are supplied by the parent terrain pass, not decorative steps.
 for(const [idx,u] of [[5,.8],[14,.9]]){
  const e=edge(p,idx),at=Math.min(e.length-1.5,Math.max(1.5,u));
  e.block(at,1.75,2.7,3.4,.24,metal,.34);glass(e,at,1.68,2.4,3.1,2,2,.5);
  for(const du of [-.14,.14])e.block(at+du,1.5,.04,.58,.08,'#c6c2ad',.73);
  e.block(at,3.46,3.3,.16,1.1,dark,.64);
 }
 // Sloping perimeter roof around the recessed mechanical well. The inset
 // distance/rise is photo-informed; the source outline itself never moves.
 const rim=insetRing(main,3.25),eave=8.68,ridge=10.65,well=8.92;
 polygon(rim,well,0,'#727b79');
 for(let i=0;i<main.length;i++){
  const a=main[i],b=main[(i+1)%main.length],c=rim[(i+1)%rim.length],d=rim[i];
  add(facet([[a[0],eave,a[1]],[b[0],eave,b[1]],[c[0],ridge,c[1]],[d[0],ridge,d[1]]]),'@campusSlate');
  add(facet([[c[0],well,c[1]],[d[0],well,d[1]],[d[0],ridge,d[1]],[c[0],ridge,c[1]]]),'#677170');
  const e=edge(main,i);e.block(e.length/2,eave-.08,e.length+.16,.18,.4,metal,.1);
  // Original modest blue-gray photovoltaic panels; no copied imagery. Arrays
  // follow the three long roof runs visible in the elevated developer view.
  if(e.length>13){
   const count=Math.max(1,Math.floor((e.length-3)/1.35));
   for(let k=0;k<count;k++){
    const t0=(1.3+k*(e.length-2.6)/count)/e.length,t1=(1.3+(k+.89)*(e.length-2.6)/count)/e.length;
    const at=(t,v)=>{const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,ix=d[0]+(c[0]-d[0])*t,iz=d[1]+(c[1]-d[1])*t;return[x+(ix-x)*v,eave+(ridge-eave)*v+.055,z+(iz-z)*v];};
    for(const [v0,v1]of[[.13,.46],[.5,.84]]){
     add(facet([at(t0,v0),at(t1,v0),at(t1,v1),at(t0,v1)]),'#394b59');
     for(const u of[.25,.5,.75]){const t=t0+(t1-t0)*u;add(facet([at(t-.001,v0),at(t+.001,v0),at(t+.001,v1),at(t-.001,v1)]),'#71818a');}
    }
   }
  }
 }
 // Small roof equipment stays below the ridge and is subordinate at eye level.
 for(const idx of[0,1,2]){
  const e=edge(rim,idx),[x,z]=e.point(e.length/2,-1.2);
  box(x,well+.45,z,1.3,.9,1.3,'#9da5a0');
 }
 // Broad hip canopy and a small glazed lantern are observed chapel markers.
 // A center fan stays inside this star-shaped source chapel polygon.
 // Ridge point is inside the polygon visibility kernel, keeping even the
 // small re-entrant chapel corner covered without roof triangles outside it.
 const center=[p[11][0]-6.168,p[11][1]-4.428];
 const pos=[],uv=[];
 for(let i=0;i<chapel.length;i++){
  const a=chapel[i],c=chapel[(i+1)%chapel.length];
  let tri=[[a[0],8.45,a[1]],[c[0],8.45,c[1]],[center[0],10.75,center[1]]];
  const v=tri.map(q=>new THREE.Vector3(...q));
  if(new THREE.Vector3().subVectors(v[1],v[0]).cross(new THREE.Vector3().subVectors(v[2],v[0])).y<0)tri.reverse();
  for(const q of tri){pos.push(...q);uv.push(q[0],q[2]);}
 }
 const roof=new THREE.BufferGeometry();roof.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));roof.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));roof.computeVertexNormals();add(roof,'@campusSlate');
 const r=1.1,rot=edge(p,14).angle;
 const lantern=new THREE.CylinderGeometry(r,r,1.45,8);lantern.rotateY(rot);lantern.translate(center[0],11.25,center[1]);add(lantern,'@campusGlass');
 for(let i=0;i<8;i++){const a=rot+i*Math.PI/4;box(center[0]+Math.sin(a)*r,11.25,center[1]+Math.cos(a)*r,.09,1.5,.09,dark);}
 const cap=new THREE.ConeGeometry(1.36,.22,8);cap.rotateY(rot);cap.translate(center[0],12.06,center[1]);add(cap,'@campusSlate');
 // Original text identification, not an imported logo or surveyed sign drawing.
 const street=edge(p,12),q=street.point(street.length*.5,.26);
 sign('NEW BRUNSWICK',q[0],4.6,q[1],Math.min(5.8,street.length*.6),street.normal,null,'Georgia','#505d6b');
 sign('THEOLOGICAL SEMINARY',q[0],4.08,q[1],Math.min(5.8,street.length*.6),street.normal,null,'Georgia','#505d6b');
 b.seminaryStudy={sourceId:b.id,reference:'NBTS exterior tour and DEVCO aerial; see sources/reference-audit/section-01.json',heights:'interpreted',mainHeight:8.6,mainRoofRidge:10.65,chapelRoofHeight:10.75,lanternHeight:12.17,roofSubdivision:'interpreted inset perimeter slopes and recessed equipment well'};
 return true;
}

// Inward offset of a simple source ring; collinear survey vertices remain valid.
function insetRing(points,distance){
 const area=points.reduce((s,a,i)=>{const b=points[(i+1)%points.length];return s+a[0]*b[1]-a[1]*b[0];},0),sgn=Math.sign(area);
 return points.map((p,i)=>{
  const prev=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length];
  const u=[p[0]-prev[0],p[1]-prev[1]],v=[next[0]-p[0],next[1]-p[1]],lu=Math.hypot(...u),lv=Math.hypot(...v);
  const n=[-sgn*u[1]/lu,sgn*u[0]/lu],m=[-sgn*v[1]/lv,sgn*v[0]/lv],den=1+n[0]*m[0]+n[1]*m[1];
  return[p[0]+distance*(n[0]+m[0])/den,p[1]+distance*(n[1]+m[1])/den];
 });
}
function facet(vertices){
 const positions=[],uv=[];
 for(let i=1;i<vertices.length-1;i++){
  let tri=[vertices[0],vertices[i],vertices[i+1]];
  const [a,b,c]=tri;if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)tri=[a,c,b];
  for(const v of tri){positions.push(...v);uv.push(v[0],v[2]);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
