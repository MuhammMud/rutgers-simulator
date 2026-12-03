// Old Queens: mapped OSM outline, photo-informed 2026 frontage and 2020/2023
// north views; side vestibules use explicitly historical September 2013 FCA.
// Heights and local thresholds are authored estimates, not a measured survey.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
import {roofFacetGeometry} from './college-landmarks.js';
const {edge:edgePlan}=createLandmarks({});
export const OLD_QUEENS_ID=251382204;
export const OLD_QUEENS_HEIGHT=21.5;
const clean=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0))/2;
function cut(p,value,positive=true){const out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],va=value(a),vb=value(b),ia=positive?va>=-1e-8:va<=1e-8,ib=positive?vb>=-1e-8:vb<=1e-8;if(ia)out.push(a);if(ia!==ib){const t=va/(va-vb);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}}return out;}
export function planOldQueens(b){
 if(b.id!==OLD_QUEENS_ID)return null;
 const points=clean(b.points),front=edgePlan(points,14),origin=front.point(0),unit=front.point(1),normal=front.point(0,1);
 const ux=unit[0]-origin[0],uz=unit[1]-origin[1],nx=normal[0]-origin[0],nz=normal[1]-origin[1];
 const local=q=>[(q[0]-origin[0])*ux+(q[1]-origin[1])*uz,(q[0]-origin[0])*nx+(q[1]-origin[1])*nz];
 // Points 1–4 describe a shallow west vestibule, not a three-storey tower.
 const core=points.filter((_,i)=>i!==2&&i!==3),westPorch=[points[1],points[2],points[3],points[4]];
 const bounds=core.map(local),d0=Math.min(...bounds.map(q=>q[1])),d1=Math.max(...bounds.map(q=>q[1])),ridgeD=(d0+d1)/2,mid=front.length/2;
 const eave=12.15,rise=2.2,crossHalf=5.15,facets=[];
 const mainHeight=q=>eave+rise*(1-Math.abs(local(q)[1]-ridgeD)/((d1-d0)/2));
 const crossHeight=q=>eave+rise*(1-Math.abs(local(q)[0]-mid)/crossHalf);
 const height=q=>Math.max(eave,mainHeight(q),crossHeight(q));
 // Split at both ridges and at the intersecting planes: each roof surface is
 // planar, and its projection covers the actual concave core exactly once.
 for(const us of [-1,1])for(const ds of [-1,1]){
  let p=cut(cut(core,q=>local(q)[0]-mid,us>0),q=>local(q)[1]-ridgeD,ds>0);
  for(const useCross of [false,true]){
   const part=cut(p,q=>crossHeight(q)-mainHeight(q),useCross);
   if(part.length>=3&&area(part)>.00001)facets.push({name:`${useCross?'cross':'main'}-${us}-${ds}`,kind:'slope',points:part.map(q=>[q[0],height(q),q[1]])});
  }
 }
 facets.push({name:'west-vestibule',kind:'slope',points:westPorch.map(q=>[q[0],3.22,q[1]])});
 const entry=(key,index,threshold,u,offset=.24)=>{const e=edgePlan(points,index);u=u??e.length/2;return {key,edge:index,u,point:e.point(u,offset),threshold,width:key==='south'?2.4:1.8};};
 // North door aligns with the center of combined source edges7–8.
 const n7=edgePlan(points,7),n8=edgePlan(points,8),northU=(n7.length+n8.length)/2;
 const entries=[entry('south',14,.16),entry('north',7,-.04,northU),entry('west',2,.16),entry('east',11,.16)];
 return {points,core,westPorch,front,local,facets,height,eave,rise,ridgeD,mid,crossHalf,base:-1.2,top:OLD_QUEENS_HEIGHT,entries,anchor:front.point(mid,.5),groundFootprints:[points],cupola:front.point(mid,ridgeD),eastPorchDepth:1.4,sidePorchWidth:3.05,accuracy:'OSM source XY retained; roof topology, proportions and thresholds photo-informed estimates. Side entrances use 2013 photos, current east ramp unresolved.'};
}
export function buildOldQueens(b,api){
 const plan=planOldQueens(b);if(!plan)return false;
 const {box,polygon,add,circles=[]}=api,{edge}=createLandmarks(api),{points:p,core,front,mid}=plan;
 const stone='@campusBrownstone',slate='@campusSlate',white='#e3e1d1',shadow='#2f3936',glass='@campusGlass',warm='#a79079';
 const face=(e,u,y,coords,color,offset=.12)=>{const shape=new THREE.Shape(coords.map(q=>new THREE.Vector2(...q))),g=new THREE.ShapeGeometry(shape),q=e.point(u,offset);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,color);};
 const shapeAt=(e,u,y,shape,color,offset=.16,depth=.06)=>{const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:16}),q=e.point(u,offset);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,color);};
 const arch=(w,h)=>{const s=new THREE.Shape(),r=w/2;s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.lineTo(-r,0);return s;};
 const beam=(e,u,y,a,c,w,d,color,offset=.24)=>{const g=new THREE.BoxGeometry(Math.hypot(c[0]-a[0],c[1]-a[1]),w,d),q=e.point(u,offset);g.rotateZ(Math.atan2(c[1]-a[1],c[0]-a[0]));g.translate((a[0]+c[0])/2,(a[1]+c[1])/2,0);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,color);};
 function sash(e,u,y,w,h,shutters=false){
  e.block(u,y,w+.13,h+.13,.07,shadow,.09);e.block(u,y,w,h,.06,glass,.14);
  for(const s of[-1,1]){e.block(u+s*w/2,y,.065,h+.12,.13,white,.2);e.block(u,y+s*h/2,w+.12,.065,.13,white,.2);}
  for(const t of[-.25,0,.25])e.block(u+t*w,y,.026,h,.09,white,.23);
  for(let j=1;j<6;j++)e.block(u,y-h/2+j*h/6,w,j===3?.065:.025,.09,white,.24);
  e.block(u,y-h/2-.09,w+.24,.13,.28,warm,.15);e.block(u,y+h/2+.1,w+.24,.16,.14,warm,.1);
  if(shutters)for(const s of[-1,1]){
   const v=u+s*(w/2+.35);e.block(v,y,.56,h+.12,.1,white,.15);
   for(const yy of[-.28,.28])e.block(v,y+yy*h,.4,h*.38,.035,'#d0d1c2',.21);
   for(const yy of[-.45,0,.45])e.block(v,y+yy*h,.46,.055,.045,white,.24);
  }
 }
 function cornice(e,top){
  for(const[y,h,d]of[[top-.32,.15,.26],[top-.12,.18,.42],[top+.06,.16,.63]])e.block(e.length/2,y,e.length+.07,h,d,white,.15);
  for(let u=.18;u<e.length;u+=.42)e.block(u,top-.29,.12,.18,.34,white,.23);
 }
 polygon(p,plan.base,1.42,stone);polygon(core,.12,plan.eave-.12,stone);
 // Low west porch is separately modeled and roofed; source perimeter unchanged.
 polygon(plan.westPorch,.1,3.05,white);
 for(const facet of plan.facets)add(roofFacetGeometry(facet),slate);
 // Close perimeter roof risers with the same plane intersections used above.
 for(let i=0;i<core.length;i++){
  const e=edge(core,i),cuts=[0,e.length],q0=e.point(0),q1=e.point(e.length),a=plan.local(q0),c=plan.local(q1);
  for(const[axis,v]of[[0,mid],[1,plan.ridgeD]])if(Math.abs(c[axis]-a[axis])>1e-8){const t=(v-a[axis])/(c[axis]-a[axis]);if(t>0&&t<1)cuts.push(t*e.length);}
  // The max-of-two roof planes can switch once in each ridge-bounded segment.
  cuts.sort((a,b)=>a-b);for(let j=cuts.length-1;j>0;j--){const lo=cuts[j-1],hi=cuts[j],f=u=>{const[x,d]=plan.local(e.point(u));return (1-Math.abs(x-mid)/plan.crossHalf)-(1-Math.abs(d-plan.ridgeD)/((Math.max(...core.map(q=>plan.local(q)[1]))-Math.min(...core.map(q=>plan.local(q)[1])))/2));};if(f(lo)*f(hi)<0){let l=lo,r=hi;for(let k=0;k<25;k++){const m=(l+r)/2;if(f(l)*f(m)<=0)r=m;else l=m;}cuts.push((l+r)/2);}}
  cuts.sort((a,b)=>a-b);
  for(let j=1;j<cuts.length;j++){const l=cuts[j-1],r=cuts[j],h0=plan.height(e.point(l)),h1=plan.height(e.point(r));if(Math.max(h0,h1)<=plan.eave+.005)continue;
   const q=e.point((l+r)/2),direction=(e.point(1)[0]-e.point(0)[0])*Math.cos(e.normal)-(e.point(1)[1]-e.point(0)[1])*Math.sin(e.normal);
   face(e,(l+r)/2,plan.eave,[[direction*(l-r)/2,-.03],[direction*(r-l)/2,-.03],[direction*(r-l)/2,h1-plan.eave],[direction*(l-r)/2,h0-plan.eave]],stone,0);
  }
 }
 // Original exterior edges define the bay rhythm. North7+8 is one facade.
 const facades=[[5,2],[10,2],[12,2],[16,2],[14,7]];
 const northA=edge(p,7),northB=edge(p,8),north={...northA,length:northA.length+northB.length};
 for(const[index,count]of facades){const e=edge(p,index);decorate(e,count,index===14?3:-1,index===14);}
 decorate(north,7,3,false,true);
 const west=edge([p[0],p[5],p[11],p[12]],0),east=edge(p,11);
 for(const e of[west,east]){
  cornice(e,plan.eave);e.block(e.length/2,3.3,e.length,.22,.24,stone,.13);
  for(let k=0;k<3;k++){const u=e.length*(k+.5)/3;sash(e,u,9.65,1.22,2.3);sash(e,u,6.05,1.3,2.65);if(k!==1)sash(e,u,1.8,1.3,1.9,true);}
  sash(e,e.length/2,4.1,1.36,.62);
 }
 function decorate(e,count,doorBay,south=false,northSide=false){
  cornice(e,plan.eave);e.block(e.length/2,3.3,e.length,.25,.28,stone,.14);
  for(let k=0;k<count;k++){
   const u=(k+.5)*e.length/count;sash(e,u,9.65,1.3,2.45);sash(e,u,5.95,1.3,2.8);
   if(k!==doorBay)sash(e,u,1.8,1.3,1.9,true);
  }
  if(south){
   const bay=e.length/7;for(const k of[-1.5,-.5,.5,1.5]){const u=e.length/2+k*bay;e.block(u,7.65,.48,8.4,.36,stone,.2);e.block(u,11.8,.78,.23,.5,stone,.3);e.block(u,3.53,.72,.22,.47,stone,.24);}
  }
  if(south||northSide){
   const center=e.length/2,w=plan.crossHalf,h=plan.rise;
   // White pediment cornices are aligned to the actual roof intersections.
   e.block(center,plan.eave,2*w,.21,.6,white,.22);
   beam(e,center,plan.eave,[-w,0],[0,h],.18,.38,white,.28);beam(e,center,plan.eave,[0,h],[w,0],.18,.38,white,.28);
   const q=e.point(center,.19),cy=plan.eave+.85;
   const disc=new THREE.CircleGeometry(.52,28);disc.rotateY(e.normal);disc.translate(q[0],cy,q[1]);add(disc,glass);
   for(const radius of[.26,.52]){const g=new THREE.TorusGeometry(radius,.032,5,28);g.rotateY(e.normal);g.translate(q[0],cy,q[1]);add(g,white);}
   for(let j=0;j<8;j++){const a=j*Math.PI/4;beam(e,center,cy,[0,0],[Math.cos(a)*.5,Math.sin(a)*.5],.023,.05,white,.23);}
  }
 }
 function door(e,u,base,round=false){
  if(round){shapeAt(e,u,base,arch(2.45,3.05),stone,.14,.18);shapeAt(e,u,base,arch(1.95,2.8),shadow,.34,.04);
   // Individual voussoirs lend depth without painting a photographic portal.
   for(let j=0;j<9;j++){const a=j*Math.PI/9+.015,c=(j+1)*Math.PI/9-.015,cy=base+1.825;face(e,u,cy,[[1.02*Math.cos(a),1.02*Math.sin(a)],[1.32*Math.cos(a),1.32*Math.sin(a)],[1.32*Math.cos(c),1.32*Math.sin(c)],[1.02*Math.cos(c),1.02*Math.sin(c)]],j%3===0?'#8a7160':warm,.38);}
  }else{e.block(u,base+1.3,1.85,2.6,.09,shadow,.2);for(const s of[-1,1])e.block(u+s*1.02,base+1.42,.16,2.85,.2,white,.24);e.block(u,base+2.85,2.2,.22,.28,white,.25);e.block(u,base+2.62,1.8,.29,.09,'#d4d1bd',.27);}
  for(const s of[-1,1]){e.block(u+s*.45,base+1.1,.86,2.16,.08,'#353b35',.4);for(const yy of[.42,1.12,1.81])e.block(u+s*.45,base+yy,.65,.52,.035,'#45483e',.46);e.block(u+s*.12,base+1.15,.045,.22,.05,'#b5a47b',.5);}
  if(round)for(const s of[-1,1]){e.block(u+s*1.65,base+1.6,.4,.65,.06,'#59736c',.18);e.block(u+s*1.65,base+2.5,.11,.28,.15,shadow,.34);e.block(u+s*1.65,base+2.27,.25,.32,.22,'#c6b993',.33);}
 }
 for(const entry of plan.entries)door(edge(p,entry.edge),entry.u,entry.threshold,entry.key==='south');
 // Side vestibules: west enclosed footprint is mapped; east is a historically
 // observed open porch. Only side posts collide, preserving central access.
 for(const key of['west','east']){
  const entry=plan.entries.find(x=>x.key===key),e=edge(p,entry.edge),u=entry.u,depth=key==='east'?plan.eastPorchDepth:.05,w=plan.sidePorchWidth;
  e.block(u,3.15,w+.24,.2,depth+.3,white,depth/2);
  e.block(u,3.33,w+.38,.13,depth+.43,white,depth/2);
  for(const side of[-1,1]){
   const q=e.point(u+side*(w/2-.16),Math.max(.18,depth-.17)),g=new THREE.CylinderGeometry(.105,.13,2.86,10);g.translate(q[0],1.73,q[1]);add(g,white);circles.push({x:q[0],z:q[1],r:.16});
   e.block(u+side*(w/2-.16),.36,.32,.2,.32,white,Math.max(.18,depth-.17));e.block(u+side*(w/2-.16),3.02,.34,.18,.34,white,Math.max(.18,depth-.17));
   if(key==='west'){e.block(u+side*1.17,1.65,.32,2.35,.08,glass,.23);}
  }
 }
 // Cellar hatch by west porch, interpreted from the dated FCA view.
 const we=edge(p,0),wu=we.length-.95,q0=we.point(wu,0),q1=we.point(wu,1.2),side=.7;
 add(roofFacetGeometry({kind:'slope',points:[we.point(wu-side,0),we.point(wu+side,0),we.point(wu+side,1.2),we.point(wu-side,1.2)].map((q,i)=>[q[0],i<2?1.1:.1,q[1]])}),shadow);
 // Square, columned arched-louver bell stage and faceted upper lantern.
 const q=plan.cupola,rot=front.normal,w=2.65,cy=14.35;
 box(q[0],cy+.12,q[1],w+.5,.24,w+.5,white,rot);box(q[0],cy+1.8,q[1],w,3.4,w,white,rot);
 for(let s=0;s<4;s++){
  const angle=rot+s*Math.PI/2,nx=Math.sin(angle),nz=Math.cos(angle),tx=Math.cos(angle),tz=-Math.sin(angle),at=[q[0]+nx*w/2,q[1]+nz*w/2];
  const e={normal:angle,point:(u,d=0)=>[at[0]+u*tx+nx*d,at[1]+u*tz+nz*d],block(u,y,ww,hh,dd,c,off=.08){const p=this.point(u,off);box(p[0],y,p[1],ww,hh,dd,c,angle);}};
  shapeAt(e,0,cy+.5,arch(1.35,2.5),shadow,.035,.04);
  for(let j=0;j<10;j++)e.block(0,cy+.62+j*.19,1.3,.045,.09,'#5a625a',.1);
  for(const side of[-1,1]){const t=e.point(side*1.02,.12),g=new THREE.CylinderGeometry(.105,.12,2.9,10);g.translate(t[0],cy+1.72,t[1]);add(g,white);e.block(side*1.02,cy+.3,.34,.18,.28,white,.13);e.block(side*1.02,cy+3.22,.34,.18,.28,white,.13);}
 }
 for(const[y,ww,hh]of[[cy+3.45,w+.3,.18],[cy+3.65,w+.54,.2],[cy+3.85,w+.3,.14]])box(q[0],y,q[1],ww,hh,ww,white,rot);
 const cylinder=(rt,rb,h,y,color,n=8)=>{const g=new THREE.CylinderGeometry(rt,rb,h,n);g.rotateY(rot+Math.PI/8);g.translate(q[0],y,q[1]);add(g,color);};
 cylinder(1.1,1.35,.35,18.48,white);cylinder(1.1,1.1,.8,19.05,white);cylinder(1.23,1.23,.14,19.51,white);cylinder(.12,1.23,.62,19.89,'#64706a');
 cylinder(.07,.07,.9,20.58,'#9c8d65',8);const globe=new THREE.SphereGeometry(.16,10,7);globe.translate(q[0],20.3,q[1]);add(globe,'#b9a66f');box(q[0],21.08,q[1],1.2,.045,.045,'#9c8d65',rot);
 // Two slim chimney stacks sit to either side of the central cupola.
 for(const du of[-10,10]){const c=front.point(mid+du,plan.ridgeD);box(c[0],14.55,c[1],.95,3.1,1.25,'@campusBrick',rot);box(c[0],16.13,c[1],1.08,.16,1.36,'#9f8e76',rot);}
 b.groundFootprints=plan.groundFootprints;b.oldQueensStudy={entries:plan.entries,anchor:plan.anchor,eave:plan.eave,ridge:14.35,height:OLD_QUEENS_HEIGHT,base:plan.base,sidePorchWidth:plan.sidePorchWidth,eastPorchDepth:plan.eastPorchDepth,accuracy:plan.accuracy};return true;
}
