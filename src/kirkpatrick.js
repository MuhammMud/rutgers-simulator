import * as THREE from 'three';
import {inside} from './physics.js';

// OSM fixes the horizontal outline. Roof, opening and access dimensions below
// are authored estimates reconciled with Rutgers 2013, 2022 and 2025 photographs.
const STONE='@campusBrownstone',SLATE='@campusSlate',GLASS='@campusGlass';
const ring=p=>p.length>1&&Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
function frame(p,i){const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;let nx=tz,nz=-tx;if(inside(a[0]+tx*l/2+nx*.1,a[1]+tz*l/2+nz*.1,p)){nx=-nx;nz=-nz;}return{length:l,normal:Math.atan2(nx,nz),point:(u,d=0)=>[a[0]+tx*u+nx*d,a[1]+tz*u+nz*d],local:q=>[(q[0]-a[0])*tx+(q[1]-a[1])*tz,(q[0]-a[0])*nx+(q[1]-a[1])*nz],tx,tz,nx,nz};}
function clip(p,fn){const out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=fn(a),db=fn(b),ia=da>=-1e-8,ib=db>=-1e-8;if(ia)out.push(a);if(ia!==ib){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}return out;}
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0))/2;
export function planKirkpatrick(b){
 if(b.id!==251381943)return null;
 const p=ring(b.points),front=frame(p,8),main=p.slice(1,8),porch=[p[0],p[1],p[7],p[8]],local=main.map(front.local),us=local.map(q=>q[0]),ds=local.map(q=>q[1]);
 const uMin=Math.min(...us),uMax=Math.max(...us),dMin=Math.min(...ds),crossFront=front.local(p[3])[1],crossRidge=(crossFront+dMin)/2,naveLeft=0,naveRight=front.length,naveMid=front.length/2;
 const floor=.52,porchDepth=(Math.abs(front.local(p[1])[1])+Math.abs(front.local(p[7])[1]))/2;
 const piers=[.31,2.66,5.0,front.length-.31].map(u=>({u,width:.62,depth:.72,point:front.point(u,-.19),polygon:[front.point(u-.31,-.55),front.point(u+.31,-.55),front.point(u+.31,.17),front.point(u-.31,.17)]}));
 const openings=piers.slice(0,-1).map((a,i)=>({u:(a.u+piers[i+1].u)/2,width:piers[i+1].u-a.u-.62,spring:3.05,top:i===1?4.63:4.18}));
 const cross=clip(main,q=>crossFront-front.local(q)[1]);
 const east=frame(p,5),west=frame(p,3),north=frame(p,4),mainFront=frame(main,6);
 const eastU=(crossRidge-front.local(p[5])[1])/(front.local(p[6])[1]-front.local(p[5])[1])*east.length;
 const entry=(name,e,u,extra={})=>({name,edge:e,u,point:e.point(u,.06),threshold:floor,width:1.75,normal:[e.nx,e.nz],...extra});
 const entries={front:entry('Kirkpatrick front porch',mainFront,mainFront.length/2,{width:1.9,porchFront:front.point(naveMid,.08),porchDepth,stepCount:3}),east:entry('Kirkpatrick east stair',east,eastU,{stepCount:10}),north:entry('Kirkpatrick north stair',north,north.length/2,{stepCount:4}),northwest:entry('Kirkpatrick northwest accessible entry',west,west.length*.53,{width:1.5,access:'historic return ramp'})};
 const roof=[];
 // Intersected roof planes, not overlapping closed roof prisms: the nave and
 // transverse former-library roof form continuous valleys at their junction.
 const cutsU=[uMin,naveLeft,naveMid,naveRight,uMax],cutsD=[dMin,crossRidge,crossFront,Math.max(...ds)];
 const naveHeight=u=>11.2+4.75*(1-Math.abs(u-naveMid)/naveMid);
 const crossHeight=d=>10.6+5.35*(1-Math.abs(d-crossRidge)/(crossFront-crossRidge));
 for(let ui=1;ui<cutsU.length;ui++)for(let di=1;di<cutsD.length;di++){
  const u0=cutsU[ui-1],u1=cutsU[ui],d0=cutsD[di-1],d1=cutsD[di],u=(u0+u1)/2,d=(d0+d1)/2;
  let part=clip(clip(clip(clip(local,q=>q[0]-u0),q=>u1-q[0]),q=>q[1]-d0),q=>d1-q[1]);if(part.length<3||area(part)<1e-6)continue;
  const isNave=u>naveLeft&&u<naveRight,isCross=d<crossFront;
  const aisle=q=>u<naveLeft?6.75+(q[0]-uMin)/(naveLeft-uMin)*1.3:8.05-(q[0]-naveRight)/(uMax-naveRight)*1.3;
  const candidates=[];
  if(isCross)candidates.push({name:'cross-gable',height:q=>crossHeight(q[1])});
  if(d>=crossFront||isNave&&d>=crossRidge)candidates.push({name:isNave?'nave':'aisle',height:q=>isNave?naveHeight(q[0]):aisle(q)});
  for(const candidate of candidates){let piece=part;for(const other of candidates)if(other!==candidate)piece=clip(piece,q=>candidate.height(q)-other.height(q));if(piece.length>=3&&area(piece)>1e-5)roof.push({name:candidate.name,points:piece.map(q=>{const w=front.point(...q);return[w[0],candidate.height(q),w[1]];})});}
 }
 return{points:p,main,porch,front,mainFront,local,piers,openings,entries,floor,porchDepth,cross,crossFront,crossRidge,naveLeft,naveRight,naveMid,uMin,uMax,dMin,roof,naveHeight,crossHeight,shellBase:-2.6,heights:{aisle:6.75,clerestoryBottom:8.05,clerestoryTop:11.2,naveRidge:15.95,crossEave:10.6,crossRidge:15.95},groundFootprints:[main,...piers.map(p=>p.polygon)],interpretation:'Source footprint preserved; facade, roof and stair proportions are photo-informed estimates, not a measured survey.'};
}
export function buildKirkpatrick(b,api){
 const plan=planKirkpatrick(b);if(!plan)return false;
 const {add,polygon,sign}=api,{points:p,front,main,piers,openings,floor}=plan;b.groundFootprints=plan.groundFootprints;
 function place(g,e,u,y,d=0){const pos=g.attributes.position,q=e.point(u,d);for(let i=0;i<pos.count;i++){const x=pos.getX(i),yy=pos.getY(i),z=pos.getZ(i);pos.setXYZ(i,q[0]+e.tx*x+e.nx*z,y+yy,q[1]+e.tz*x+e.nz*z);}if(e.tx*e.nz-e.nx*e.tz<0){if(g.index){const ids=g.index.array;for(let i=0;i<ids.length;i+=3)[ids[i+1],ids[i+2]]=[ids[i+2],ids[i+1]];}else{for(const name of Object.keys(g.attributes)){const attr=g.attributes[name],a=attr.array;for(let i=0;i<attr.count;i+=3)for(let k=0;k<attr.itemSize;k++){const j=(i+1)*attr.itemSize+k,l=(i+2)*attr.itemSize+k;[a[j],a[l]]=[a[l],a[j]];}}}}g.computeVertexNormals();return g;}
 function box(e,u,y,w,h,depth,key=STONE,d=.1){const g=new THREE.BoxGeometry(w,h,depth),pos=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<pos.count;i++)uv.setXY(i,Math.abs(n.getX(i))>.5?pos.getZ(i):pos.getX(i)+u,Math.abs(n.getY(i))>.5?pos.getZ(i):pos.getY(i)+y);add(place(g,e,u,y,d),key);}
 function shape(e,u,y,s,key=STONE,d=.1,depth=.08){const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:12});add(place(g,e,u,y,d),key);}
 function pointedShape(w,h){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h*.65);s.quadraticCurveTo(w*.42,h*.88,0,h);s.quadraticCurveTo(-w*.42,h*.88,-w/2,h*.65);s.closePath();return s;}
 function openingShape(w,spring,top){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,spring);s.quadraticCurveTo(w*.42,top-.35,0,top);s.quadraticCurveTo(-w*.42,top-.35,-w/2,spring);s.closePath();return s;}
 function arcade(outer,inner,spring,peak,top){const s=new THREE.Shape();s.moveTo(-outer/2,0);s.lineTo(-inner/2,0);s.lineTo(-inner/2,spring);s.quadraticCurveTo(-inner*.42,peak-.35,0,peak);s.quadraticCurveTo(inner*.42,peak-.35,inner/2,spring);s.lineTo(inner/2,0);s.lineTo(outer/2,0);s.lineTo(outer/2,top);s.lineTo(-outer/2,top);s.closePath();return s;}
 function window(e,u,base,w,h,{door=false}={}){
  shape(e,u,base,pointedShape(w+.22,h+.16),'#4f4a40',.025,.055);shape(e,u,base+.08,pointedShape(w,h),door?'#284138':GLASS,.085,.025);
  const trim=pointedShape(w+.36,h+.23);trim.holes.push(new THREE.Path(pointedShape(w,h).getPoints(16).map(v=>new THREE.Vector2(v.x,v.y+.08))));shape(e,u,base,trim,STONE,.11,.13);
  if(door){for(const du of [-w*.24,w*.24]){box(e,u+du,base+h*.3,w*.42,h*.52,.04,'#30483c',.16);for(const dy of [.17,.39])box(e,u+du,base+h*dy,w*.32,h*.15,.025,'#24362d',.19);}box(e,u,base+h*.28,.04,h*.56,.05,'#9d947b',.2);box(e,u,base+h*.58,w,.07,.06,'#59624f',.2);box(e,u+.12,base+1.0,.045,.25,.08,'#b69c68',.24);}
  else{box(e,u,base+h*.38,.055,h*.7,.06,'#8a8871',.16);for(let y=.65;y<h*.65;y+=.73)box(e,u,base+y,w*.95,.04,.07,'#797b69',.17);}
  box(e,u,base-.06,w+.3,.17,.32,STONE,.14);
 }
 function triangles(points,key){const coords=points.map(q=>new THREE.Vector2(q[0],q[2])),tri=THREE.ShapeUtils.triangulateShape(coords,[]),v=[],uv=[];for(const ids of tri){let[a,b,c]=ids.map(i=>points[i]);const n=new THREE.Vector3().crossVectors(new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]));if(n.y<0)[b,c]=[c,b];for(const q of[a,b,c]){v.push(...q);uv.push(q[0],q[2]);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,key);}
 polygon(main,plan.shellBase,6.75-plan.shellBase,STONE);polygon(plan.cross,6.75,10.6-6.75,STONE);
 // Main floor and basement stop at the back of the open porch. Only its narrow
 // slab and masonry piers occupy the source porch outline at walking height.
 polygon(plan.porch,floor-.185,.16,'@campusLimestone');
 for(const pier of piers){box(front,pier.u,(floor+3.05)/2,pier.width,3.05-floor,.72,STONE,-.19);box(front,pier.u,floor+.1,pier.width+.12,.2,.85,STONE,-.19);}
 // Actual extruded pointed voids in a continuous stone arcade spandrel.
 for(const op of openings){const s=arcade(op.width+.64,op.width,op.spring-floor,op.top-floor,5.27);shape(front,op.u,floor,s,STONE,-.53,.68);}
 // Side porch openings are real too; end walls must not seal the sheltered space.
 for(const i of [0,7]){const e=frame(p,i),s=arcade(e.length,e.length-.75,2.55,3.9,5);shape(e,e.length/2,floor,s,STONE,-.15,.3);}
 polygon(plan.porch,5.7,.16,SLATE);box(front,front.length/2,5.72,front.length+.16,.22,.48,STONE,-.08);
 // Fine pierced parapet and central triangular ornament, all original geometry.
 for(const side of [0,1]){const u0=side?5.35:.48,u1=side?front.length-.48:2.3;box(front,(u0+u1)/2,6.1,u1-u0,.12,.28,STONE,-.05);for(let u=u0+.15;u<u1;u+=.48){const band=pointedShape(.46,.45);band.holes.push(new THREE.Path(pointedShape(.30,.32).getPoints(12).map(v=>new THREE.Vector2(v.x,v.y+.05))));shape(front,u,5.7,band,STONE,-.17,.26);}}
 const ornament=new THREE.Shape([new THREE.Vector2(-1.32,0),new THREE.Vector2(0,1.85),new THREE.Vector2(1.32,0)]);shape(front,front.length/2,4.35,ornament,STONE,.15,.28);
 for(const du of [-.19,.19,0]){const g=new THREE.TorusGeometry(.26,.055,6,18);add(place(g,front,front.length/2+du,5.24+(du===0?.28:0),.49),'#b0a18a');}
 for(const pier of piers){box(front,pier.u,5.9,.34,.58,.4,STONE,-.08);const q=front.point(pier.u,-.08),g=new THREE.ConeGeometry(.25,.65,4);g.translate(q[0],6.49,q[1]);add(g,STONE);}
 window(plan.mainFront,plan.mainFront.length/2,floor,1.9,3.1,{door:true});
 for(const side of [-1,1])window(plan.mainFront,plan.mainFront.length/2+side*2.35,floor,1.15,2.75,{door:true});
 // Roof skins are the upper envelope of the nave and transverse roof planes.
 for(const facet of plan.roof)triangles(facet.points,SLATE);
 // Seal each exterior gable to the same authored roof heights.
 function roofHeight(q){const [u,d]=front.local(q);if(d<plan.crossFront){let h=plan.crossHeight(d);if(d>=plan.crossRidge&&u>=0&&u<=front.length)h=Math.max(h,plan.naveHeight(u));return h;}if(u<0)return 6.75+(u-plan.uMin)/(0-plan.uMin)*1.3;if(u>front.length)return 8.05-(u-front.length)/(plan.uMax-front.length)*1.3;return plan.naveHeight(u);}
 for(let i=0;i<main.length;i++){const e=frame(main,i),crossSide=front.local(e.point(e.length/2))[1]<plan.crossFront,base=crossSide?10.6:6.75,n=Math.ceil(e.length/.4),pts=[new THREE.Vector2(0,base),new THREE.Vector2(e.length,base)];for(let j=n;j>=0;j--)pts.push(new THREE.Vector2(j*e.length/n,Math.max(base+.003,roofHeight(e.point(j*e.length/n)))));shape(e,0,0,new THREE.Shape(pts),STONE,-.025,.055);}
 // Dark leaded clerestory band above the low aisle roofs, confined to nave run.
 for(const u of [0,front.length]){const a=front.point(u,-3.12),c=front.point(u,plan.crossFront),e=frame(u===0?[a,c,front.point(u+2,plan.crossFront)]:[c,a,front.point(u-2,-3.12)],0);box(e,e.length/2,9.63,e.length,3.14,.1,'#606a61',0);const n=10;for(let k=0;k<n;k++){const at=(k+.5)*e.length/n;box(e,at,9.6,1.42,2.55,.06,GLASS,.08);for(const dd of [-.75,.75])box(e,at+dd,9.6,.075,2.8,.12,'#857f69',.12);for(const yy of [8.23,10.98])box(e,at,yy,1.57,.08,.12,'#837d68',.12);for(const yy of [8.9,9.65,10.4])box(e,at,yy,1.4,.035,.08,'#8f8b74',.12);}box(e,e.length/2,11.2,e.length+.06,.16,.3,'#4a514a',.08);}
 // The nave eave is 0.6m above the cross-roof's southern eave. Its two
 // exposed triangular cheek faces continue from the clerestory end to the
 // actual roof-plane intersection; without these one can see sky through the
 // otherwise closed junction. The upper roof surfaces themselves stay intact.
 const joinD=plan.crossFront-(plan.heights.clerestoryTop-plan.heights.crossEave)/(plan.heights.crossRidge-plan.heights.crossEave)*(plan.crossFront-plan.crossRidge);
 for(const u of [0,front.length]){const a=front.point(u,plan.crossFront),c=front.point(u,joinD),e=frame([a,c,front.point(u+(u===0?2:-2),joinD)],0),s=new THREE.Shape([new THREE.Vector2(0,plan.crossHeight(plan.crossFront)-.012),new THREE.Vector2(e.length,plan.heights.clerestoryTop+.012),new THREE.Vector2(0,plan.heights.clerestoryTop+.012)]);shape(e,0,0,s,'#606a61',-.035,.07);}
 // Long nave aisles: individual lancets framed by tapered, stepped buttresses.
 for(const idx of [2,5]){const e=frame(p,idx),range=idx===2?[0,e.length]:[e.length-(Math.abs(plan.crossFront)-3.05),e.length];const start=Math.max(0,range[0]),end=range[1],n=5;for(let k=0;k<n;k++)window(e,start+(k+.5)*(end-start)/n,1.65,1.35,3.8);for(let k=0;k<=n;k++){const u=start+(end-start)*k/n;box(e,u,3.35,.61,6.0,.72,STONE,.28);box(e,u,.8,.92,.28,1.0,STONE,.35);box(e,u,4.55,.78,.2,.95,STONE,.36);const cap=new THREE.Shape([new THREE.Vector2(-.42,0),new THREE.Vector2(.42,0),new THREE.Vector2(.28,.55),new THREE.Vector2(-.28,.55)]);shape(e,u,6.1,cap,STONE,.05,.75);}box(e,(start+end)/2,6.73,end-start,.17,.4,STONE,.14);}
 // Cross-gable tiers: paired lights around a separate tall side entrance.
 for(const [e,entry]of [[frame(p,5),plan.entries.east],[frame(p,3),plan.entries.northwest]]){
  const center=entry.u;for(const du of [-4.1,-2.65,2.65,4.1])for(const base of [1.65,5.45])window(e,center+du,base,1.05,2.55);
  for(const du of [-1.0,1.0])window(e,center+du,9.25,.92,1.78);window(e,center,floor,1.75,4.7,{door:true});
  box(e,center-5.5,5.25,.46,10.5,.45,STONE,.13);box(e,center+5.5,5.25,.46,10.5,.45,STONE,.13);
 }
 const north=frame(p,4);window(north,north.length/2,floor,1.75,3.0,{door:true});window(north,north.length/2,5.0,3.05,4.8);for(const du of [-4.8,4.8])window(north,north.length/2+du,1.65,1.2,3.0);
 for(const idx of [1,6]){const e=frame(p,idx);window(e,e.length/2,1.75,1.22,3.65);}
 // Front stained-glass window and attic oculus, authored simple leadwork.
 window(plan.mainFront,plan.mainFront.length/2,6.52,3.85,5.55);const lead=plan.mainFront;for(const [du,yy,r]of [[0,10.1,1.05],[0,10.1,.47],[-.93,8.25,.34],[.93,8.25,.34]]){const g=new THREE.TorusGeometry(r,.027,4,20);add(place(g,lead,lead.length/2+du,yy,.24),'#b1af93');}for(let row=0;row<5;row++)for(let col=0;col<4;col++){const u=lead.length/2-1.4+col*.91,y=7.02+row*.64,diamond=new THREE.Shape([new THREE.Vector2(0,.30),new THREE.Vector2(.25,0),new THREE.Vector2(0,-.30),new THREE.Vector2(-.25,0)]);shape(lead,u,y,diamond,['#71817b','#849287','#9c937d','#697e80'][(row+col*3)%4],.225,.015);}
 const og=new THREE.TorusGeometry(.36,.1,6,24);add(place(og,plan.mainFront,plan.mainFront.length/2,14.05,.19),STONE);const disc=new THREE.CircleGeometry(.28,24);add(place(disc,plan.mainFront,plan.mainFront.length/2,14.05,.17),'#333c36');
 // Quiet coping, gutters and restrained finials, no invented church steeple.
 for(const [u,d]of [[front.length/2,-3.1],[plan.uMin,plan.crossRidge],[plan.uMax,plan.crossRidge]]){const q=front.point(u,d);api.box(q[0],16.28,q[1],.13,.84,.13,STONE);api.box(q[0],16.43,q[1],.59,.12,.13,STONE,front.normal);}
 for(const i of [2,3,5]){const e=frame(p,i);for(const u of [.25,e.length-.25])box(e,u,3.4,.095,6.8,.12,'#46564d',.15);}
 for(const i of [2,3,4,5]){const e=frame(p,i);box(e,e.length/2,.75,e.length,.22,.28,STONE,.13);}
 const hatch=frame(p,3);box(hatch,hatch.length*.26,.35,1.65,.15,1.9,'#41554a',.9);
 const label=front.point(front.length/2,.53);sign?.('KIRKPATRICK CHAPEL',label[0],5.86,label[1],2.6,front.normal,null,'Georgia');
 return plan;
}
