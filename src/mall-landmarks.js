// Murray and Van Dyck: original exterior studies; see MALL_REFERENCES.md.
// OSM fixes horizontal outlines. Elevations/roof ridges and ornament are estimates.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
import {roofFacetGeometry} from './college-landmarks.js';
import {addRoofFinish} from './roof-finish.js';

export const MALL_MODEL_HEIGHTS={251382144:22.55,251382375:16.5};
const clean=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();

// Murray's 2013 FCA third-floor plan labels the long rear stem ROOF BELOW.
// Sections preserve OSM horizontal boundaries; their heights and split stations
// are interpreted from the plans/photos, not construction measurements.
export function planMurraySections(b){
 const p=clean(b.points),front=createLandmarks({}).edge(p,4),origin=front.point(0),t=front.point(1),n=front.point(0,1);
 const local=q=>[(q[0]-origin[0])*(t[0]-origin[0])+(q[1]-origin[1])*(t[1]-origin[1]),(q[0]-origin[0])*(n[0]-origin[0])+(q[1]-origin[1])*(n[1]-origin[1])];
 const clip=(points,axis,value,sign)=>{
  const out=[];for(let i=0;i<points.length;i++){const a=points[i],c=points[(i+1)%points.length],da=(local(a)[axis]-value)*sign,dc=(local(c)[axis]-value)*sign;
   if(da>=-1e-8)out.push(a);if((da>1e-8&&dc< -1e-8)||(da< -1e-8&&dc>1e-8)){const k=da/(da-dc);out.push([a[0]+(c[0]-a[0])*k,a[1]+(c[1]-a[1])*k]);}
  }return out.filter((q,i,a)=>!i||Math.hypot(q[0]-a[i-1][0],q[1]-a[i-1][1])>1e-7);
 };
 const cut=(...planes)=>planes.reduce((points,v)=>clip(points,...v),p);
 const splitDepth=-15.5,left=-8.3,stemLeft=.97,stemRight=21.78;
 const regions=[
  {name:'front-central',points:cut([1,splitDepth,1],[0,0,1],[0,front.length,-1]),top:14.28,material:'@campusSlate'},
  {name:'front-left',points:cut([1,splitDepth,1],[0,left,1],[0,0,-1]),top:13.75,material:'@campusSlate'},
  {name:'front-right',points:cut([1,splitDepth,1],[0,front.length,1]),top:13.75,material:'@campusSlate'},
  {name:'low-front-service',points:cut([1,splitDepth,1],[0,left,-1]),top:5.52,material:'#777e72'},
  {name:'rear-stem',points:cut([1,splitDepth,-1],[0,stemLeft,1],[0,stemRight,-1]),top:10.25,material:'@campusCopper'},
  {name:'low-left-wing',points:cut([1,splitDepth,-1],[0,stemLeft,-1]),top:5.52,material:'#777e72'},
  {name:'low-right-wing',points:cut([1,splitDepth,-1],[0,stemRight,1]),top:5.52,material:'#777e72'},
 ].filter(r=>r.points.length>=3);
 return{points:p,front,local,clip,regions,splitDepth,left,stemLeft,stemRight,threshold:.22,basementBottom:-5};
}

// Explicit roof topology avoids bounding-box fills across either mapped annex.
export function planMallRoofs(b){
 const p=clean(b.points),facets=[];
 if(b.id===251382375){
  const eave=13.25,ridge=16.25,e=i=>[p[i][0],eave,p[i][1]],mid=(a,c)=>[(p[a][0]+p[c][0])/2,ridge,(p[a][1]+p[c][1])/2];
  const south=mid(0,9),north=[p[2][0]+(p[5][0]-p[2][0])*.09,ridge,p[2][1]+(p[5][1]-p[2][1])*.09];
  facets.push({name:'west-slope',kind:'slope',points:[e(0),e(1),e(2),north,south]},
   {name:'east-slope',kind:'slope',points:[e(5),e(6),e(7),e(8),e(9),south,north]},
   {name:'south-gable',kind:'gable',points:[e(0),e(9),south]},
   {name:'north-gable',kind:'gable',points:[e(1),e(6),north]},
   {name:'mapped-north-annex',kind:'slope',points:[2,3,4,5].map(e)});
  return {eave,ridge,facets};
 }
 if(b.id===251382144){
  const study=planMurraySections(b),{front,local,clip,regions,splitDepth,stemLeft,stemRight}=study,eave=14.28,ridge=15.2;
  for(const section of regions){
   const axis=section.name==='front-central'?1:0,center=section.name==='front-central'?splitDepth/2:(stemLeft+stemRight)/2;
   const pitched=section.name==='front-central'||section.name==='rear-stem',rise=section.name==='front-central'?ridge-eave:1.35,half=section.name==='front-central'?-splitDepth/2:(stemRight-stemLeft)/2;
   for(const sign of pitched?[-1,1]:[0]){
    const points=sign?clip(section.points,axis,center,sign):section.points;if(points.length<3)continue;
    facets.push({name:`murray-${section.name}${sign?`-${sign}`:''}`,kind:'slope',material:section.material,points:points.map(q=>[q[0],section.top+(pitched?rise*(1-Math.abs(local(q)[axis]-center)/half):0),q[1]])});
   }
  }
  // The main shingle roof has a low gabled/parapet end rather than four hips.
  for(const u of[0,front.length]){const qs=[front.point(u,0),front.point(u,splitDepth/2),front.point(u,splitDepth)];facets.push({name:`murray-pavilion-end-${u}`,kind:'gable',points:qs.map((q,i)=>[q[0],i===1?ridge:eave,q[1]])});}
  const rearA=p[10],rearB=p[11];facets.push({name:'murray-rear-stem-gable',kind:'gable',points:[[rearA[0],10.25,rearA[1]],[(rearA[0]+rearB[0])/2,11.6,(rearA[1]+rearB[1])/2],[rearB[0],10.25,rearB[1]]]});
  return {eave,ridge,facets,sections:study};
 }
 return null;
}

export function createMallLandmarks(api){
 const {box,polygon,add,sign,circles=[]}=api,{edge}=createLandmarks(api);
 const brick='@campusBrick',stone='@campusBrownstone',pale='@campusLimestone',slate='@campusSlate',glass='@campusGlass',frame='#d2d2c1',wood='#65503e',dark='#373b36';
 function face(e,u,y,coords,mat,offset=.16){const s=new THREE.Shape(coords.map(v=>new THREE.Vector2(...v))),g=new THREE.ShapeGeometry(s),q=e.point(u,offset);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,mat);}
 function shaped(e,u,y,s,mat,offset=.2,depth=.12){const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:20}),q=e.point(u,offset);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,mat);}
 function beam(e,u,y,a,b,width,depth,mat,offset=.3){const g=new THREE.BoxGeometry(Math.hypot(b[0]-a[0],b[1]-a[1]),width,depth),q=e.point(u,offset);g.rotateZ(Math.atan2(b[1]-a[1],b[0]-a[0]));g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,0);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,mat);}
 function sash(e,u,y,w,h,{heavy=false,offset=.12}={}){
  e.block(u,y,w+.2,h+.18,.12,dark,offset);
  e.block(u,y,w,h,.075,glass,offset+.075);
  for(const side of [-1,1]){e.block(u+side*w/2,y,.075,h+.1,.15,frame,offset+.15);e.block(u,y+side*h/2,w+.14,.09,.16,frame,offset+.15);}
  // Six-over-six sash rhythm, fine enough to read as joinery instead of bars.
  for(const f of [-1/6,1/6])e.block(u+w*f,y,.028,h,.11,frame,offset+.17);
  e.block(u,y,w,.065,.16,frame,offset+.18);
  for(const f of [-1/3,-1/6,1/6,1/3])e.block(u,y+h*f,w,.025,.11,frame,offset+.17);
  e.block(u,y-h/2-.1,w+.26,.16,.38,heavy?stone:pale,offset+.14);
  e.block(u,y+h/2+.12,w+.2,.22,.18,heavy?stone:pale,offset+.08);
  if(heavy){e.block(u,y+h/2+.3,w+.45,.13,.3,stone,offset+.17);e.block(u,y+h/2+.41,w+.56,.08,.42,stone,offset+.22);}
 }
 function entablature(e,y,{heavy=false}={}){
  for(const [dy,h,d]of [[-.27,.16,.22],[-.09,.18,.35],[.11,.2,.58],[.25,.1,.71]])e.block(e.length/2,y+dy,e.length+.1,h,d,heavy?stone:pale,.18);
  if(heavy)for(let u=.4;u<e.length-.2;u+=.75){e.block(u,y-.53,.21,.34,.54,stone,.22);e.block(u,y-.67,.15,.12,.48,stone,.21);}
 }
 function roundArch(w,h){const r=w/2,s=new THREE.Shape();s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.lineTo(-r,0);return s;}
 function doorway(e,u,{base=.22,width=2.45,height=4.65,offset=.38,material=stone}={}){
  shaped(e,u,base,roundArch(width,height),dark,offset,.04);
  const outer=roundArch(width+.56,height+.28),hole=roundArch(width,height);outer.holes.push(new THREE.Path(hole.getPoints(24)));shaped(e,u,base,outer,material,offset+.05,.22);
  const spring=base+height-width/2;
  for(const side of [-1,1]){
   const x=u+side*width*.25;e.block(x,base+(spring-base)*.5,width*.48,spring-base,.08,wood,offset+.1);
   e.block(x,base+.48,width*.35,.61,.035,'#79634b',offset+.155);
   e.block(x,base+1.75,width*.35,1.57,.035,glass,offset+.16);
   for(const dy of[-.48,0,.48])e.block(x,base+1.75+dy,width*.36,.038,.055,wood,offset+.2);
   e.block(x,base+1.75,.035,1.58,.055,wood,offset+.2);
   e.block(u+side*.1,base+1.45,.045,.23,.06,'#aa9870',offset+.2);
  }
  e.block(u,spring+.02,width,.13,.14,material,offset+.2);
  e.block(u,spring-.39,width-.12,.58,.035,glass,offset+.18);
  for(let du=-width*.4;du<width*.48;du+=width/5)e.block(u+du,spring-.39,.045,.62,.06,wood,offset+.22);
  const namePanel=new THREE.Shape();namePanel.moveTo(-width/2,0);namePanel.lineTo(width/2,0);namePanel.absarc(0,0,width/2,0,Math.PI,false);namePanel.closePath();shaped(e,u,spring+.08,namePanel,pale,offset+.19,.04);
  // Original name panel, as seen above Murray's double entrance doors.
  return {spring,offset:offset+.29};
 }
 function pediment(e,u,y,width,rise,mat,offset=.32){
  face(e,u,y,[[-width/2,-.02],[width/2,-.02],[0,rise]],mat,offset);
  e.block(u,y,width+.22,.18,.56,mat,offset+.06);
  for(const [a,b]of [[[-width/2,0],[0,rise]],[[0,rise],[width/2,0]]]){
   beam(e,u,y,a,b,.2,.46,mat,offset+.13);
   beam(e,u,y+.16,a,b,.09,.6,mat,offset+.14);
  }
 }
 function roof(b){const study=planMallRoofs(b);for(const f of study.facets)add(roofFacetGeometry(f),f.material||(f.kind==='gable'?brick:slate));addRoofFinish(api,study.facets);return study;}
 function murrayCupola(e){
  const q=e.point(e.length/2,-7.75),rot=e.normal;
  const cylinder=(rt,rb,h,y,mat,n=8)=>{const g=new THREE.CylinderGeometry(rt,rb,h,n);g.rotateY(rot+Math.PI/8);g.translate(q[0],y,q[1]);add(g,mat);};
  cylinder(1.2,1.8,1.25,15.75,'#637b70');
  // Fine folded seams articulate the photographed copper-colored cupola skirt.
  // These are original construction cues, not measured panel dimensions.
  for(let side=0;side<8;side++){
   const a=rot+Math.PI/8+side*Math.PI/4,from=new THREE.Vector3(q[0]+Math.sin(a)*1.8,15.125,q[1]+Math.cos(a)*1.8),to=new THREE.Vector3(q[0]+Math.sin(a)*1.2,16.375,q[1]+Math.cos(a)*1.2),delta=to.clone().sub(from),g=new THREE.CylinderGeometry(.024,.024,delta.length(),6);
   g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));g.translate(...from.add(to).multiplyScalar(.5).toArray());add(g,'#7b9385');
  }
  cylinder(1.25,1.25,.2,16.4,pale);
  cylinder(1.08,1.08,2.8,17.9,pale);
  for(let side=0;side<4;side++){
   const a=rot+side*Math.PI/2,nx=Math.sin(a),nz=Math.cos(a),x=q[0]+nx*1.04,z=q[1]+nz*1.04;
   box(x,17.92,z,.75,1.94,.07,dark,a);
   for(const offset of [-.46,.46])box(x+Math.cos(a)*offset,17.9,z-Math.sin(a)*offset,.09,2.25,.15,pale,a);
   for(let y=17.08;y<18.84;y+=.17)box(x+nx*.055,y,z+nz*.055,.76,.07,.12,'#afbaa8',a);
   const g=new THREE.TorusGeometry(.39,.065,5,20,Math.PI);g.rotateY(a);g.translate(x+nx*.09,18.85,z+nz*.09);add(g,pale);
  }
  cylinder(1.28,1.28,.22,19.38,pale);cylinder(.91,1.2,.56,19.77,pale);
  cylinder(.74,.74,.86,20.48,pale);
  for(let side=0;side<4;side++){const a=rot+side*Math.PI/2;box(q[0]+Math.sin(a)*.7,20.48,q[1]+Math.cos(a)*.7,.5,.52,.05,'#929e91',a);}
  cylinder(.8,.8,.13,20.97,pale);cylinder(.04,.82,1.1,21.59,'#637b70');cylinder(.025,.025,.43,22.31,'#65776c',6);
 }
 function murray(b){
  const study=planMurraySections(b),{points:p,local,regions,splitDepth,left,stemLeft,stemRight}=study;
  // Continuous buried lower shell exposes the real rear basement as source
  // terrain falls. It does not raise the whole lawn to a flat foundation pad.
  polygon(p,-5,10.52,brick);
  for(const section of regions)if(section.top>5.52)polygon(section.points,5.52,section.top-5.52,brick);
  for(let i=0;i<p.length;i++){
   const source=edge(p,i);if(source.length<.25)continue;
   const a=local(source.point(0)),c=local(source.point(source.length)),cuts=[0,source.length];
   for(const[axis,value]of[[0,left],[0,0],[0,study.front.length],[0,stemLeft],[0,stemRight],[1,splitDepth]]){
    if(Math.abs(c[axis]-a[axis])<1e-7)continue;const t=(value-a[axis])/(c[axis]-a[axis]);if(t>.0001&&t<.9999)cuts.push(t*source.length);
   }
   // Central frontage keeps one nine-bay rhythm rather than being divided by
   // the rear stem's projection stations.
   if(i===4)cuts.splice(0,cuts.length,0,source.length);
   cuts.sort((a,b)=>a-b);
   for(let j=1;j<cuts.length;j++){
    const start=cuts[j-1],length=cuts[j]-start;if(length<.08)continue;
    const e={...source,length,point:(u,d=0)=>source.point(start+u,d),block(u,...args){source.block(start+u,...args);}},[u,d]=local(e.point(length/2));
    const tall=d>=splitDepth-.01&&u>=left-.01,stem=d<splitDepth-.01&&u>=stemLeft-.01&&u<=stemRight+.01;
    const central=tall&&u>=0&&u<=study.front.length,top=tall?(central?14.28:13.75):stem?10.25:5.52;
    e.block(length/2,.48,length,.5,.22,stone,.12);
    if(tall){entablature(e,10.62,{heavy:true});entablature(e,top-.26,{heavy:true});e.block(length/2,11.22,length,.17,.23,stone,.14);}
    else {e.block(length/2,top-.22,length,.18,.25,pale,.12);e.block(length/2,top-.04,length+.04,.14,.38,pale,.14);}
    if(length<2.4)continue;
    const quietFront=tall&&[2,6].includes(i);
    if(quietFront){
     sash(e,length/2,12.14,1.02,1.75);
     // Small brick/stone diamonds sit in a broad blind panel on each end.
     for(const yy of[1.35,9.15])e.block(length/2,yy,Math.min(length-1,4.7),.09,.08,'#c4a27a',.15);
     for(const du of[-1.05,-.35,.35,1.05])face(e,length/2+du,7.3,[[-.25,0],[0,.25],[.25,0],[0,-.25]],du<0?'#8c9c92':'#bdab84',.17);
    }else{
     const count=i===4?9:Math.max(1,Math.round(length/3.15));
     for(let k=0;k<count;k++){
      const v=(k+.5)*length/count;
      if(!(i===4&&k===4))sash(e,v,2.9,1.25,3.15);
      if(tall||stem)sash(e,v,tall?7.75:7.65,1.25,3.15,{heavy:tall});
      if(tall)sash(e,v,central?12.42:12.14,1.02,central?1.87:1.75);
      // Rear grade exposes the basement as an ordinary occupied lower floor.
      const rearDoorBay=i===10&&Math.abs(start+v-source.length/2)<1.5;
      if(![2,3,4,5,6].includes(i)&&!rearDoorBay)sash(e,v,-2.15,1.25,2.75);
     }
     if(i===4)for(let k=0;k<=count;k++)e.block(k*length/count,12.53,.27,2.7,.2,stone,.17);
    }
    if(tall)for(const v of[.22,length-.22]){e.block(v,5.5,.43,10.15,.16,brick,.13);e.block(v,10.03,.65,.25,.25,stone,.18);}
    e.block(.18,top/2,.07,top-.5,.07,'#565d50',.2);
   }
  }
  roof(b);murrayCupola(edge(p,4));
  const front=edge(p,4),mid=front.length/2,door=doorway(front,mid);
  // Smooth tapered round columns and layered capitals replace the square posts.
  for(const side of [-1,1]){
   const u=mid+side*1.9,q=front.point(u,.92),profile=[[.39,.34],[.39,.53],[.32,.66],[.31,1],[.29,3.8],[.26,5.48],[.39,5.55],[.39,5.73]];
   const g=new THREE.LatheGeometry(profile.map(v=>new THREE.Vector2(...v)),20);g.translate(q[0],0,q[1]);add(g,stone);
   for(const [y,w,hh]of [[.22,.95,.22],[5.83,.88,.23],[6.02,1.02,.16]])front.block(u,y,w,hh,.94,stone,.92);
   circles.push({x:q[0],z:q[1],r:.49,kind:'architecture-column'});
  }
  front.block(mid,6.18,4.95,.25,1.6,stone,.65);front.block(mid,6.4,5.2,.18,1.8,stone,.65);
  pediment(front,mid,6.5,5.4,1.27,stone,.9);
  for(let u=mid-2.4;u<=mid+2.4;u+=.5)front.block(u,6.17,.18,.2,.38,stone,1.32);
  const q=front.point(mid,door.offset+.08);sign('MURRAY',q[0],door.spring+.52,q[1],1.9,front.normal,null);
  const band=front.point(mid,.58);sign('ENGINEERING BUILDING',band[0],10.48,band[1],6.2,front.normal,null);
  front.block(mid,door.spring+1.0,.12,.18,.17,dark,.87);
  front.block(mid,door.spring+.82,.16,.22,.15,'#d8cfad',.88);
  // Ground module supplies the photographed gentle ramp to this threshold.
  front.block(mid,.12,4.9,.2,1.7,stone,.75);
  // FCA east elevation establishes a plain dark basement entry at rear parking
  // grade. The -3.8m floor offset is interpreted, not a measured door elevation.
  const rear=edge(p,10),rearMid=rear.length/2,rearDoorBase=b.murrayRearDoorBase??-3.8;
  rear.block(rearMid,rearDoorBase+1.7,2.55,3.4,.13,dark,.19);
  for(const side of[-1,1]){
   rear.block(rearMid+side*.58,rearDoorBase+1.35,1.06,2.65,.08,'#4b514d',.29);
   rear.block(rearMid+side*.58,rearDoorBase+1.8,.75,1.46,.05,glass,.35);
   rear.block(rearMid+side*.1,rearDoorBase+1.2,.04,.26,.07,'#b4b8a7',.39);
  }
  rear.block(rearMid,rearDoorBase+3.04,2.28,.47,.07,glass,.28);
  for(const du of[-.76,0,.76])rear.block(rearMid+du,rearDoorBase+3.04,.045,.5,.1,frame,.35);
  rear.block(rearMid,rearDoorBase-.06,2.9,.12,.7,pale,.37);
  b.murrayStudy={threshold:study.threshold,rearDoorBase,basementBottom:-5,frontPavilionDepthM:15.5,rearEaveM:10.25,sideWingEaveM:5.52,accuracy:'OSM footprint; 2013 floor-plan and photo-informed massing, dated2022 front; dimensions interpreted.2025 roof award does not confirm completed work.'};
 }
 function vanDyck(b){
  const p=clean(b.points),h=13.12;polygon(p,.12,h,brick);polygon(p,h+.13,0,slate);
  // 2013 Rutgers FCA photos document an exposed west basement. The ground
  // system masks this continuous shell, revealing only the local grade change.
  polygon(p,-2.5,2.62,brick);
  for(let i=0;i<p.length;i++){
   const e=edge(p,i);if(e.length<.3)continue;
   e.block(e.length/2,.38,e.length,.2,.2,pale,.1);entablature(e,13.02);
   // Fine cornice blocks and corner rainwater pipes give the quiet brick planes
   // depth without replacing them with invented classical ornament.
   if(e.length>6)for(let u=.45;u<e.length-.25;u+=.68)e.block(u,12.64,.16,.18,.28,pale,.24);
   if(e.length>7)for(const u of [.2,e.length-.2]){
    e.block(u,6.3,.1,12.5,.12,'#504f43',.22);
    for(const y of [1.2,5.8,10.4])e.block(u,y,.18,.07,.19,dark,.22);
   }
   if(e.length<3.2)continue;
   const n=i===0?13:i===7?3:[6,8].includes(i)?5:Math.max(1,Math.round(e.length/3.5));
   for(let k=0;k<n;k++){
    const u=(k+.5)*e.length/n;
    for(const y of [2.35,6.45,10.6]){
     if((i===7&&k===1&&y===2.35)||(i===3&&k===Math.floor(n/2)&&y===2.35)||(i===9&&((Math.abs(u-e.length*.23)<1.7&&y===2.35)||(Math.abs(u-e.length*.77)<1.6&&y===6.45))))continue;
     if(i===0&&k<4&&y>3){
      // The south lecture-hall end has bricked-in upper bays, not a uniform
      // grid of bright windows (FCA 3016007A, September 2013).
      e.block(u,y,1.41,2.67,.07,'#5a4439',.075);
      e.block(u,y,1.27,2.5,.055,brick,.13);
      e.block(u,y-1.34,1.48,.12,.23,pale,.16);
     }else sash(e,u,y,1.3,y===2.35?2.4:2.55);
    }
    if(i===0){
     e.block(u,-1.35,1.38,1.22,.06,dark,.15);
     e.block(u,-1.35,1.17,1.05,.065,glass,.19);
     for(const dx of [-.62,0,.62])e.block(u+dx,-1.35,.07,1.15,.12,frame,.24);
     for(const yy of [-1.92,-.78])e.block(u,yy,1.34,.08,.14,pale,.24);
    }
   }
  }
  const study=roof(b);
  // The two short-end gables have a restrained pale rake, without adding a
  // fictional tower. Ocular vents are supported by the historical exterior.
  for(const [a,c]of [[0,9],[1,6]]){
   const end=a===0?edge(p,9):edge([p[a],p[c],p[0]],0),q=end.point(end.length/2,.4);
   pediment(end,end.length/2,study.eave,end.length,study.ridge-study.eave,pale,.12);
   // Recessed brick tympanum leaves the pale moulding readable at distance.
   face(end,end.length/2,study.eave+.25,[[-end.length/2+.7,0],[end.length/2-.7,0],[0,study.ridge-study.eave-.65]],brick,.24);
   const disk=new THREE.CircleGeometry(.43,24);disk.rotateY(end.normal);disk.translate(q[0],14.43,q[1]);add(disk,dark);
   const rim=new THREE.TorusGeometry(.49,.07,6,24);rim.rotateY(end.normal);rim.translate(q[0],14.43,q[1]);add(rim,pale);
  }
  const front=edge(p,7),mid=front.length/2;
  pediment(front,mid,study.eave,front.length,2.65,pale,.12);
  face(front,mid,study.eave+.23,[[-front.length/2+.65,0],[front.length/2-.65,0],[0,1.95]],brick,.26);
  const a=front.point(0),c=front.point(front.length),tip=front.point(mid),back=front.point(mid,-8.2);
  for(const points of [[a,tip,back],[tip,c,back]])add(roofFacetGeometry({kind:'slope',points:points.map((q,i)=>[q[0],q===a||q===c?study.eave:q===tip?15.9:study.ridge,q[1]])}),slate);
  // FCA 3016002A: shallow white porch, glazed French doors and a gentle
  // railed approach. Ground and approach rails are coordinated outside this model.
  const white='#deded0',threshold=.22;
  function frenchDoor(e,u,{base=threshold,width=2.18,height=3.26,offset=.24}={}){
   e.block(u,base+height/2,width+.22,height+.18,.1,dark,offset);
   e.block(u,base+height/2,width,height,.07,white,offset+.055);
   for(const side of [-1,1]){
    const c=u+side*width*.25;
    e.block(c,base+height*.62,width*.39,height*.64,.06,glass,offset+.1);
    e.block(c,base+.39,width*.37,.54,.04,'#c3c7bb',offset+.11);
    for(const f of [-.105,.105])e.block(c+width*f,base+height*.62,.035,height*.64,.08,white,offset+.16);
    for(const f of [.32,.46,.6,.74,.88])e.block(c,base+height*f,width*.4,.04,.08,white,offset+.16);
    e.block(u+side*.12,base+1.25,.045,.26,.08,'#8d8b74',offset+.2);
   }
   for(const side of [-1,1])e.block(u+side*(width/2+.08),base+height/2,.12,height+.16,.2,white,offset+.17);
   e.block(u,base+height+.12,width+.35,.18,.27,white,offset+.19);
  }
  frenchDoor(front,mid);
  // Door transom and square porch columns preserve the modest photographed
  // proportions; the separate front pediment remains above the third storey.
  front.block(mid,3.77,2.2,.3,.08,glass,.32);
  for(const u of [-.72,0,.72])front.block(mid+u,3.77,.045,.31,.11,white,.38);
  for(const side of [-1,1]){
   const u=mid+side*1.78,q=front.point(u,1.67);
   front.block(u,2.02,.25,3.6,.25,white,1.67);
   front.block(u,.36,.39,.28,.39,pale,1.67);
   front.block(u,3.71,.43,.18,.43,white,1.67);
   circles.push({x:q[0],z:q[1],r:.22,kind:'architecture-column'});
  }
  front.block(mid,3.97,4.5,.3,2.12,white,1);
  front.block(mid,4.16,4.64,.12,2.24,pale,1);
  front.block(mid,4.24,4.4,.06,2.02,'#737768',1);
  const q=front.point(mid,2.1);sign('VAN DYCK',q[0],3.98,q[1],2.15,front.normal,null);
  // North annex: white arched transom over a narrow glazed door, at grade.
  const north=edge(p,3),nu=north.length/2;
  shaped(north,nu,threshold,roundArch(1.42,3.12),white,.18,.05);
  frenchDoor(north,nu,{width:1.18,height:2.32,offset:.3});
  face(north,nu,2.65,[[-.57,0],[.57,0],[.5,.24],[.28,.43],[0,.49],[-.28,.43],[-.5,.24]],'#cbd3c6',.39);
  north.block(nu,2.65,1.3,.1,.1,white,.44);
  // South entrance and fire escape are distinct from the accessible Mall route.
  const south=edge(p,9),su=south.length*.23;
  frenchDoor(south,su,{width:1.27,height:2.62});
  south.block(su,3.05,1.65,.16,.55,pale,.3);
  // FCA 3016008A places the exterior stair at the west half of the south end.
  // Keep its treads elevated and out of the primary entrance approach. These
  // light steel details add no campus-wide collision barrier.
  const topU=south.length*.77,bottomU=south.length*.41,topY=4.6,bottomY=.28;
  south.block(topU,topY,3.0,.13,1.65,dark,1.12);
  frenchDoor(south,topU,{base:topY+.07,width:1.1,height:2.5});
  for(const u of [topU-1.3,topU+1.3])south.block(u,topY/2,.095,topY,.095,dark,1.86);
  for(let j=0;j<=13;j++){
   const t=j/13,u=bottomU+(topU-1.4-bottomU)*t,y=bottomY+(topY-bottomY)*t;
   south.block(u,y,.34,.065,1.23,dark,1.16);
  }
  for(const d of [.5,1.82]){
   const stairRail=(height,radius)=>{
    const a=south.point(bottomU,d),b=south.point(topU-1.4,d),from=new THREE.Vector3(a[0],bottomY+height,a[1]),to=new THREE.Vector3(b[0],topY+height,b[1]),delta=to.clone().sub(from),g=new THREE.CylinderGeometry(radius,radius,delta.length(),6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));g.translate(...from.add(to).multiplyScalar(.5).toArray());add(g,dark);
   };
   stairRail(0,.055);stairRail(.97,.035);
   for(let j=0;j<=8;j++){
    const t=j/8,u=bottomU+(topU-1.4-bottomU)*t,y=bottomY+(topY-bottomY)*t;
    south.block(u,y+.49,.045,.97,.045,dark,d);
   }
   south.block(topU,topY+1,3.0,.06,.06,dark,d);
   for(let u=topU-1.45;u<=topU+1.45;u+=.3)south.block(u,topY+.52,.035,1,.035,dark,d);
  }
  // Two modest chimney stacks are visible in the historical photograph;
  // locations/proportions are estimates, confined inside the mapped main block.
  const long=edge(p,0);for(const t of [.24,.76]){const q=long.point(long.length*t,-9);box(q[0],15.7,q[1],.75,1.35,.9,brick,long.angle);box(q[0],16.38,q[1],.95,.18,1.1,pale,long.angle);}
 }
 return {build(b){if(b.id===251382144){murray(b);return true;}if(b.id===251382375){vanDyck(b);return true;}return false;}};
}
