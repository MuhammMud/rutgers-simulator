// Original exterior studies from inspected primary references; see
// HERITAGE_REFERENCES.md. OSM footprints are exact; every elevation is estimated.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
import {academicRoof} from './academic-landmarks.js';
import {roofFacetGeometry} from './college-landmarks.js';
import {addRoofFinish} from './roof-finish.js';

export const HERITAGE_MODEL_HEIGHTS={251382139:12.1,251382162:24.5,251382382:10.25};
const ring=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
const edgeOf=(p,i)=>createLandmarks({}).edge(p,i);
function hip(e,u0,u1,d0,d1,eave,rise,name){
 const at=(u,d,y=eave)=>{const q=e.point(u,d);return[q[0],y,q[1]];},a=at(u0,d0),b=at(u1,d0),c=at(u1,d1),d=at(u0,d1),inset=Math.min((u1-u0)/3,Math.abs(d1-d0)/2),r0=at(u0+inset,(d0+d1)/2,eave+rise),r1=at(u1-inset,(d0+d1)/2,eave+rise);
 return [[a,b,r1,r0],[b,c,r1],[c,d,r0,r1],[d,a,r0]].map((points,i)=>({name:`${name}-${i}`,kind:'slope',points}));
}
export function planHeritageRoofs(b){
 const p=ring(b.points);
 if(b.id===251382139){
  const e=edgeOf(p,0),main=hip(e,.08,e.length-.08,-.03,-12.5,8.7,3.15,'milledoler-main');
  // The 2014 Rutgers assessment separates the low standing-seam lecture
  // wing from the taller hipped office wing. Exact rear pitch is interpreted.
  const rear=[3,4,5,6,7,8].map(i=>[p[i][0],5.85,p[i][1]]);
  return [...main,{name:'milledoler-lecture',kind:'slope',material:'@campusCopper',points:rear}];
 }
 if(b.id===251382162)return academicRoof(p,12.55,5.55).map((f,i)=>({...f,name:`new-jersey-main-${i}`}));
 if(b.id===251382382){const e=edgeOf(p,30);return hip(e,.25,e.length-.8,-.08,-8.4,7.95,1.1,'voorhees-front');}
 return [];
}

export function createHeritageLandmarks(api){
 const {box,polygon,add,sign}=api,{edge}=createLandmarks(api);
 const brick='@campusBrickWarm',stone='@campusBrownstone',pale='@campusLimestone',slate='@campusSlate',copper='@campusCopper',glass='@campusGlass',dark='#393d36',wood='#695443',frame='#d0d1bc';
 function face(e,u,y,coords,material,offset=.16){const g=new THREE.ShapeGeometry(new THREE.Shape(coords.map(v=>new THREE.Vector2(...v)))),q=e.point(u,offset);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,material);}
 function shape(e,u,y,s,material,offset=.18,depth=.12){const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:20}),q=e.point(u,offset);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,material);}
 function beam(a,b,r,material){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av),g=new THREE.CylinderGeometry(r,r,delta.length(),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));g.translate(...av.add(bv).multiplyScalar(.5).toArray());add(g,material);}
 function cornice(e,y,material=pale){for(const[dy,h,d]of [[-.2,.18,.19],[0,.2,.38],[.17,.12,.54]])e.block(e.length/2,y+dy,e.length+.1,h,d,material,.15);}
 function sash(e,u,y,w,h,{material=frame,lintel=pale,grids=true}={}){
  e.block(u,y,w+.15,h+.15,.1,dark,.09);e.block(u,y,w,h,.065,glass,.16);
  for(const side of[-1,1]){e.block(u+side*w/2,y,.065,h+.1,.15,material,.23);e.block(u,y+side*h/2,w+.1,.07,.15,material,.23);}
  e.block(u,y,w,.06,.15,material,.24);
  if(grids){for(const x of[-w/6,w/6])e.block(u+x,y,.027,h,.11,material,.25);for(const yy of[-h/3,-h/6,h/6,h/3])e.block(u,y+yy,w,.025,.11,material,.25);}
  e.block(u,y-h/2-.12,w+.3,.17,.36,lintel,.19);e.block(u,y+h/2+.17,w+.25,.26,.22,lintel,.15);
 }
 function archedShape(w,h){const r=w/2,s=new THREE.Shape();s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.lineTo(-r,0);return s;}
 function arch(e,u,base,w,h,{material=pale,door=false,offset=.18,grid=true}={}){
  shape(e,u,base,archedShape(w,h),door?wood:glass,offset,.025);
  const outer=archedShape(w+.3,h+.15),inner=archedShape(w,h);outer.holes.push(new THREE.Path(inner.getPoints(24)));shape(e,u,base,outer,material,offset+.06,.16);
  const spring=base+h-w/2;
  for(const x of[-w/6,w/6])e.block(u+x,(base+spring)/2,.035,spring-base,.12,door?wood:frame,offset+.1);
  if(grid)for(let y=base+.65;y<spring;y+=.65)e.block(u,y,w,.035,.12,door?wood:frame,offset+.11);
  e.block(u,spring,w,.08,.13,door?wood:frame,offset+.12);
  const q=e.point(u,offset+.15);
  for(const a of[Math.PI/4,Math.PI/2,Math.PI*.75]){
   const x=Math.cos(a)*w/2,yy=Math.sin(a)*w/2;
   const local=new THREE.Vector3(x,yy,0).applyAxisAngle(new THREE.Vector3(0,1,0),e.normal);
   beam([q[0],spring,q[1]],[q[0]+local.x,spring+local.y,q[1]+local.z],.016,door?wood:frame);
  }
  if(door){for(const s of[-1,1]){e.block(u+s*w*.24,base+.9,w*.34,1.1,.035,glass,offset+.1);e.block(u+s*.09,base+1.2,.045,.21,.055,'#af9b76',offset+.15);}}
  else e.block(u,base-.12,w+.35,.17,.38,material,offset+.12);
 }
 function pediment(e,u,y,w,rise,material=stone,offset=.18){face(e,u,y,[[-w/2,-.02],[w/2,-.02],[0,rise]],material,offset);e.block(u,y,w+.12,.15,.4,material,offset+.07);const q0=e.point(u-w/2,offset+.14),q1=e.point(u,offset+.14),q2=e.point(u+w/2,offset+.14);beam([q0[0],y,q0[1]],[q1[0],y+rise,q1[1]],.09,material);beam([q1[0],y+rise,q1[1]],[q2[0],y,q2[1]],.09,material);}
 function roofs(b){const facets=planHeritageRoofs(b);for(const f of facets)add(roofFacetGeometry(f),f.material||(f.kind==='gable'?brick:slate));if(b.id===251382139)addRoofFinish(api,facets);}
 function milledoler(b){
  const p=ring(b.points),h=8.55,lectureHeight=5.75;
  // Front entry is the datum. This continuous basement remains buried at the
  // Mall and is exposed as natural ground falls behind the building.
  polygon(p,-3.2,3.3,'#aaa18c');
  polygon(p,.1,lectureHeight,'@campusBrick');
  const main=[0,1,2,3,8,9].map(i=>p[i]);
  polygon(main,lectureHeight,h+.1-lectureHeight,'@campusBrick');
  polygon(main,h+.1,0,slate);
  const mainEdges=new Set([0,1,2,8,9]);
  for(let i=0;i<p.length;i++){
   const e=edge(p,i);if(e.length<.3)continue;
   const tall=mainEdges.has(i);
   e.block(e.length/2,.4,e.length,.3,.18,pale,.1);
   if(tall){e.block(e.length/2,5.58,e.length,.13,.2,pale,.13);cornice(e,8.5);}
   else {e.block(e.length/2,5.5,e.length,.18,.2,pale,.11);e.block(e.length/2,5.76,e.length+.06,.14,.28,pale,.1);}
   if(e.length<3.2)continue;const n=i===0?7:Math.max(1,Math.round(e.length/4.15));
   for(let k=0;k<n;k++){
    const u=(k+.5)*e.length/n;
    if(tall){
     sash(e,u,6.92,1.36,1.85);
     if(i===0&&k===3)continue;
     arch(e,u,1.15,1.46,3.2,{material:pale});
     const q=e.point(u,.13),g=new THREE.TorusGeometry(.91,.10,6,24,Math.PI);g.rotateY(e.normal);g.translate(q[0],3.62,q[1]);add(g,'@campusBrick');
     e.block(u,4.47,.2,.3,.16,pale,.25);
    }else sash(e,u,3.18,1.42,2.06,{grids:false});
    // Rear basement glazing follows the lower concrete storey in the photo-log.
    if(i!==0)sash(e,u,-1.25,1.1,1.08,{grids:false,lintel:'#b4aa96'});
   }
   if(tall){
    const count=Math.max(2,Math.round(e.length/1.3));
    for(let k=0;k<count;k++){
     const u=(k+.5)*e.length/count;
     e.block(u,8.18,.22,.32,.45,pale,.22);
     e.block(u,8.02,.16,.12,.28,pale,.16);
    }
   }
   for(const u of[.22,e.length-.22])e.block(u,tall?4.35:2.8,.065,tall?8.2:5.15,.075,'#545a4d',.2);
  }
  const rearUpper=edge(main,3);cornice(rearUpper,8.5);
  for(let k=0;k<3;k++)sash(rearUpper,(k+.5)*rearUpper.length/3,6.92,1.36,1.85);
  roofs(b);const front=edge(p,0),mid=front.length/2;
  // Single glazed red door, round fanlight and carved stone portal. The old
  // triangular pediment was not present in the inspected photographs.
  const portal=archedShape(2.65,4.48),opening=archedShape(1.88,3.94);
  portal.holes.push(new THREE.Path(opening.getPoints(32)));
  shape(front,mid,.2,portal,pale,.25,.34);
  arch(front,mid,.22,1.82,3.92,{material:frame,offset:.32,grid:false});
  front.block(mid,1.64,1.55,2.84,.12,'#9e3540',.49);
  front.block(mid,2.0,1.14,1.7,.04,glass,.57);
  for(const dx of[-.38,-.19,0,.19,.38])front.block(mid+dx,2.0,.035,1.72,.055,'#a34049',.61);
  for(const yy of[1.43,1.72,2.0,2.28,2.57])front.block(mid,yy,1.16,.035,.055,'#a34049',.61);
  front.block(mid,.71,1.16,.61,.045,'#ad424c',.57);
  front.block(mid+.58,1.21,.055,.22,.08,'#b7b6a5',.64);
  front.block(mid,3.09,1.94,.15,.27,frame,.46);
  for(const side of[-1,1]){
   front.block(mid+side*1.18,1.8,.3,3.2,.48,pale,.31);
   front.block(mid+side*1.18,.35,.45,.3,.61,pale,.34);
   front.block(mid+side*1.38,3.44,.5,.17,.6,pale,.32);
   // Shallow scroll relief: original geometry, not a photographic texture.
   const q=front.point(mid+side*.72,.65),g=new THREE.TorusGeometry(.25,.055,6,18,Math.PI*1.55);
   g.rotateZ(side<0?-.5:Math.PI+.5);g.rotateY(front.normal);g.translate(q[0],4.0,q[1]);add(g,pale);
  }
  const crest=new THREE.SphereGeometry(1,16,12),crestAt=front.point(mid,.65);crest.scale(.2,.3,.08);crest.rotateY(front.normal);crest.translate(crestAt[0],4.33,crestAt[1]);add(crest,pale);
  front.block(mid,4.62,.22,.2,.47,pale,.4);
  front.block(mid,.13,3.05,.18,.7,pale,.32);
  front.block(mid-1.8,2.75,.18,.5,.2,dark,.42);
  front.block(mid-1.8,2.81,.25,.3,.2,'#d5c39a',.53);
  // Three eyebrow vents have curved slate hoods joining the roof rather than
  // floating half-disks. The reference establishes their rhythm; dimensions and
  // joinery are interpreted. Rear ends meet the existing forward roof plane.
  for(const fraction of[.24,.5,.76]){
   const u=front.length*fraction,base=8.7+3.15*(3.45-.03)/((12.5-.03)/2),q=front.point(u,-3.45),r=.43;
   const archShape=(radius)=>{const sh=new THREE.Shape();sh.moveTo(-radius,0);sh.absarc(0,0,radius,Math.PI,0,true);sh.closePath();return sh;};
   shape(front,u,base,archShape(r),dark,-3.43,.025);
   const trim=archShape(r);trim.holes.push(new THREE.Path(archShape(.335).getPoints(20)));shape(front,u,base,trim,pale,-3.4,.06);
   for(const dy of[.07,.17,.27])front.block(u,base+dy,2*Math.sqrt(.335*.335-dy*dy),.028,.07,'#9ca797',-3.34);
   const vertices=[],uv=[],segments=16,depth=.76,backBase=base+3.15*depth/((12.5-.03)/2);
   const shellPoint=(i,back)=>{const a=Math.PI-i/segments*Math.PI,du=Math.cos(a)*(back?.08:r),height=back?backBase:base+Math.sin(a)*r,pt=front.point(u+du,-3.45-(back?depth:0));return[pt[0],height,pt[1]];};
   for(let i=0;i<segments;i++)for(const points of [[shellPoint(i,false),shellPoint(i+1,false),shellPoint(i+1,true)],[shellPoint(i,false),shellPoint(i+1,true),shellPoint(i,true)]]){
    const av=new THREE.Vector3(...points[0]),normal=new THREE.Vector3(...points[1]).sub(av).cross(new THREE.Vector3(...points[2]).sub(av));if(normal.y<0)points.reverse();for(const v of points){vertices.push(...v);uv.push(v[0],v[2]);}
   }
   const hood=new THREE.BufferGeometry();hood.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));hood.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));hood.computeVertexNormals();add(hood,slate);
   front.block(u,base-.025,.96,.065,.16,pale,-3.39);
  }
  // The institutional photo places this small name on the right end wall,
  // beside the upper window. Edge0 runs right-to-left when viewed outside.
  const q=front.point(.82,.36);sign('MILLEDOLER',q[0],6.92,q[1],1.3,front.normal,null);
 }
 function tower(p,e,u,d,{top=16.65,peak=23.8}={}){
  const q=e.point(u,d),tx=Math.sin(e.angle),tz=Math.cos(e.angle),nx=Math.sin(e.normal),nz=Math.cos(e.normal),outline=[];
  for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4,du=Math.cos(a)*2.46,dv=Math.sin(a)*2.32;outline.push([q[0]+tx*du+nx*dv,q[1]+tz*du+nz*dv]);}
  polygon(outline,.1,top,brick);
  for(let i=0;i<8;i++){
   const side=edge(outline,i);cornice(side,top-.04,stone);for(const y of[4.6,9.0,12.6])side.block(side.length/2,y,side.length,.18,.12,stone,.07);
   if(side.length>1.5){sash(side,side.length/2,6.5,.72,2.25,{material:wood,lintel:stone,grids:false});arch(side,side.length/2,13.55,.84,2.4,{material:stone,grid:false});}
   const a=outline[i],c=outline[(i+1)%8],apex=[q[0],peak,q[1]];add(roofFacetGeometry({kind:'slope',points:[[a[0],top+.12,a[1]],[c[0],top+.12,c[1]],apex]}),slate);beam([a[0],top+.14,a[1]],apex,.027,copper);
  }
  box(q[0],peak+.25,q[1],.035,.5,.035,copper);const finial=new THREE.SphereGeometry(.11,10,6);finial.translate(q[0],peak+.48,q[1]);add(finial,copper);
  return outline;
 }
 function newJersey(b){
  const p=ring(b.points),h=12.45;polygon(p,.1,h,brick);polygon(p,.1,.95,stone);
  for(let i=0;i<p.length;i++){
   const e=edge(p,i);if(e.length<.3)continue;cornice(e,h,stone);
   for(const y of[4.25,8.15])e.block(e.length/2,y,e.length,.16,.16,stone,.1);
   if(e.length<3.8)continue;
   const n=i===2?5:Math.max(1,Math.round(e.length/3.4));
   for(let k=0;k<n;k++){const u=(k+.5)*e.length/n;for(const y of[2.45,6.35,10.35])if(!(i===2&&y===10.35))sash(e,u,y,1.23,2.5,{material:wood,lintel:stone,grids:false});}
  }
  roofs(b);const axis=edge(p,10),north=tower(p,axis,30.4,-14.2),south=tower(p,axis,1.05,-14.48);
  // The mapped projecting middle block receives a taller five-arch upper hall.
  const front=edge(p,2),mid=front.length/2,part=[front.point(0),front.point(front.length),front.point(front.length,-4.8),front.point(0,-4.8)];
  polygon(part,12.25,3.0,brick);
  for(let k=0;k<5;k++)arch(front,(k+.5)*front.length/5,10.0,1.5,4.15,{material:stone,grid:false,offset:.3});
  pediment(front,mid,15.2,front.length,3.75,brick,.12);
  for(const du of[-1.8,1.8])sash(front,mid+du,16.3,1.0,1.9,{material:wood,lintel:stone,grids:false});
  function crossRoof(e,u,w,base,peak,depth){
   const a=e.point(u-w/2),c=e.point(u+w/2),tip=e.point(u),back=e.point(u,-depth),ba=e.point(u-w/2,-depth),bc=e.point(u+w/2,-depth),v=(q,y)=>[q[0],y,q[1]];
   for(const points of[[v(a,base),v(tip,peak),v(back,18.1),v(ba,18.1)],[v(tip,peak),v(c,base),v(bc,18.1),v(back,18.1)]])add(roofFacetGeometry({kind:'slope',points}),slate);
   if(base>12.56)for(const[q,r]of[[a,ba],[c,bc]])add(roofFacetGeometry({kind:'gable',points:[v(q,12.55),v(q,base),v(r,18.1)]}),brick);
  }
  crossRoof(front,mid,front.length,15.2,18.95,8.25);
  // Broad rear cross-gable follows the documented central dormer rhythm; its
  // fine rear window placement remains an estimate rather than a current survey.
  const rear=edge(p,10),r=rear.length/2;pediment(rear,r,12.55,11.2,5.5,brick,.1);
  crossRoof(rear,r,11.2,12.55,18.05,8.25);
  for(const u of[-2.2,0,2.2])arch(rear,r+u,12.7,1.1,2.45,{material:stone,grid:false,offset:.24});
  // Six stacks, as recorded by the NPS nomination and restoration photograph.
  for(const[u,d]of[[2.2,-3.7],[29.3,-3.7],[10.1,-3.7],[21.4,-3.7],[10.1,-13.5],[21.4,-13.5]]){
   const q=axis.point(u,d);box(q[0],17.15,q[1],.95,6.3,1.12,brick,axis.angle);box(q[0],20.28,q[1],1.15,.22,1.3,stone,axis.angle);box(q[0],20.52,q[1],1.1,.24,1.24,brick,axis.angle);
   for(const off of[-.26,0,.26]){const s=axis.point(u+off,d+.58);box(s[0],17.6,s[1],.045,3.3,.055,'#674a40',axis.angle);}
  }
  // Romanesque arched entries on the short tower ends. These remain exterior
  // façades; no claim of an accessible interior or surveyed stair elevation.
  for(const[t,isNorth]of[[north,true],[south,false]]){
   let index=0,best=-Infinity;for(let i=0;i<t.length;i++){const e=edge(t,i),dot=Math.sin(e.normal)*Math.sin(axis.angle)+Math.cos(e.normal)*Math.cos(axis.angle),score=isNorth?dot:-dot;if(score>best){best=score;index=i;}}
   const e=edge(t,index);arch(e,e.length/2,.3,1.5,3.7,{material:stone,door:true,grid:false,offset:.22});e.block(e.length/2,.13,2.3,.18,1.0,stone,.38);
  }
 }
 function voorhees(b){
  const p=ring(b.points),h=7.8;polygon(p,.1,h,stone);polygon(p,h+.1,0,copper);
  for(let i=0;i<p.length;i++){
   const e=edge(p,i);if(e.length<.3)continue;
   e.block(e.length/2,1.0,e.length,.25,.23,stone,.13);cornice(e,h,stone);
   // Broad quiet wall surfaces are deliberate: the former library's front
   // windows were filled during the 1966 conversion to art-gallery use.
   if([27,33].includes(i)){const n=Math.max(1,Math.round(e.length/5.5));for(let k=0;k<n;k++){const u=(k+.5)*e.length/n;for(const d of[-.65,.65]){e.block(u+d,4.35,1.0,2.65,.06,'#aa8c73',.15);e.block(u+d,5.78,1.18,.18,.18,stone,.22);}}}
  }
  roofs(b);const front=edge(p,30),mid=front.length/2;
  front.block(mid,4.55,10.5,6.3,.14,'#ad8d74',.12);
  for(const side of[-1,1]){const u=mid+side*5.45;for(let y=1.4;y<7.5;y+=.61)front.block(u,y,.62,.54,.27,stone,.2);pediment(front,mid+side*6.65,7.95,4.85,2.1,stone,.12);}
  for(const du of[-3.3,0,3.3]){
   arch(front,mid+du,.55,2.45,3.65,{material:wood,door:du!==0,offset:.28,grid:false});
   const q=front.point(mid+du,.4);for(const[r,t]of[[.47,.09],[.29,.055]]){const g=new THREE.TorusGeometry(r,t,7,28);g.rotateY(front.normal);g.translate(q[0],5.05,q[1]);add(g,pale);}const disc=new THREE.CircleGeometry(.18,20);disc.rotateY(front.normal);disc.translate(q[0],5.05,q[1]);add(disc,pale);
  }
  for(const du of[-1.66,1.66]){
   front.block(mid+du,4.1,.18,.85,.18,dark,.37);const q=front.point(mid+du,.53),g=new THREE.SphereGeometry(.13,10,7);g.translate(q[0],4.35,q[1]);add(g,'#dedec9');
  }
  for(const side of[-1,1])for(const du of[-.54,.54])front.block(mid+side*6.75+du,4.35,.85,2.3,.06,'#b3987c',.23);
  // Low, compressed visual steps acknowledge the existing flat player plane.
  for(let k=0;k<5;k++)front.block(mid,.055+k*.09,12.3-k*.35,.11,2.5-k*.36,stone,1.2-k*.16);
  const q=front.point(mid,.33);sign('V O O R H E E S   H A L L',q[0],6.5,q[1],9.8,front.normal,null);
 }
 return {build(b){if(b.id===251382139){milledoler(b);return true;}if(b.id===251382162){newJersey(b);return true;}if(b.id===251382382){voorhees(b);return true;}return false;}};
}
