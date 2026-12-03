// College Avenue Gym: reference-led original geometry, Section 10.
// Source XY is unchanged. Heights, bay sizes and hidden roof partitions remain
// interpretations; EDA restoration views + historical Rutgers FCA are references.
import * as THREE from 'three';
import {GYM_ENTRANCE_RISE} from './gym-approach.js';

export function refineGym(b,api){
 const {box,polygon,add,edge,ring,face,beam,window,doorPanels,roofFacetGeometry}=api;
 const p=ring(b.points),front=edge(p,14),main=[...p.slice(0,7),...p.slice(13,16)],annex=p.slice(6,14),h=9.3;
 const trim='#e0dfcf',brick='@campusBrick',slate='@campusSlate',copper='@campusCopper',dark='#364442';
 const o=front.point(0),a=front.point(front.length),n=front.point(0,1),tx=(a[0]-o[0])/front.length,tz=(a[1]-o[1])/front.length,nx=n[0]-o[0],nz=n[1]-o[1];
 const local=q=>[(q[0]-o[0])*tx+(q[1]-o[1])*tz,(q[0]-o[0])*nx+(q[1]-o[1])*nz];
 const world=(u,d,y)=>{const q=front.point(u,d);return[q[0],y,q[1]];};
 const localBox=(u,d,y,w,hh,depth,m)=>front.block(u,y,w,hh,depth,m,d);
 function triangles(points,m,double=false){
  const positions=[],uv=[];for(let i=1;i<points.length-1;i++){const vs=[points[0],points[i],points[i+1]];for(const v of vs){positions.push(...v);uv.push(v[0]+v[2],v[1]);}if(double)for(const v of vs.reverse()){positions.push(...v);uv.push(v[0]+v[2],v[1]);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,m);
 }
 function clip(points,axis,value,above){const out=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],da=local(a)[axis]-value,db=local(b)[axis]-value,ia=above?da>=-1e-7:da<=1e-7,ib=above?db>=-1e-7:db<=1e-7;if(ia)out.push(a);if(ia!==ib){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}return out;}
 function subdividedRoof(points,us,ds,height,material){
  for(let i=1;i<us.length;i++)for(let j=1;j<ds.length;j++){
   let q=clip(clip(clip(clip(points,0,us[i-1],true),0,us[i],false),1,ds[j-1],true),1,ds[j],false);if(q.length<3)continue;
   const center=q.reduce((v,r)=>[v[0]+r[0]/q.length,v[1]+r[1]/q.length],[0,0]),[cu,cd]=local(center);
   add(roofFacetGeometry({kind:'slope',points:q.map(r=>{const[u,d]=local(r);return[r[0],height(u,d),r[1]];})}),material(cu,cd));
  }
  // Explicit vertical closures; projected roof triangulation cannot make walls.
  for(let i=0;i<points.length;i++){const e=edge(points,i),count=Math.max(1,Math.ceil(e.length/1.25));for(let k=0;k<count;k++){const a=e.point(e.length*k/count),b=e.point(e.length*(k+1)/count),ha=height(...local(a)),hb=height(...local(b));if(Math.max(ha,hb)>h+.03)triangles([[a[0],h-.03,a[1]],[b[0],h-.03,b[1]],[b[0],hb,b[1]],[a[0],ha,a[1]]],brick,true);}}
 }
 // Below-ground wall returns meet the natural slope without lifting whole lawns.
 polygon(p,-2.4,2.52,'@campusRedstone');polygon(p,.12,h-.12,brick);
 const profile=(t,knots)=>{for(let i=1;i<knots.length;i++)if(t<=knots[i][0]){const[a,ha]=knots[i-1],[b,hb]=knots[i];return ha+(hb-ha)*Math.max(0,Math.min(1,(t-a)/(b-a)));}return knots.at(-1)[1];};
 const mainHeight=(u,d)=>d>=-11?profile(d,[[-11,12.35],[-5.4,15.7],[0,9.3]]):d<=-44?profile(d,[[-59,9.3],[-54,9.3],[-49.5,13.5],[-44,12.35]]):Math.min(12.35,9.3+Math.max(0,Math.min(u+.65,front.length-u))*.51);
 const us=[-1,0,5.5,8,front.length-8,front.length-5.5,front.length,52],ds=[-60,-54,-49.5,-44,-11,-5.4,0];
 subdividedRoof(main,us,ds,mainHeight,(u,d)=>u>5.5&&u<front.length-5.5&&d< -11&&d> -44?'#56605d':slate);
 // Annex is a slate perimeter skirt around a broad flat membrane top, never a hip.
 const al=annex.map(local),au0=Math.min(...al.map(q=>q[0])),au1=Math.max(...al.map(q=>q[0])),ad0=Math.min(...al.map(q=>q[1])),ad1=Math.max(...al.map(q=>q[1]));
 const ah=(u,d)=>h+Math.min(2.25,Math.max(0,Math.min(u-au0,au1-u,d-ad0,ad1-d))*.82);
 subdividedRoof(annex,[au0,au0+2.75,au1-2.75,au1],[ad0,ad0+2.75,ad1-2.75,ad1],ah,(u,d)=>Math.min(u-au0,au1-u,d-ad0,ad1-d)>2.5?'#515b58':slate);
 // Restrained original roof monitors, with pale glass and folded metal backs.
 for(const d of[-22,-32]){
  const x0=10,x1=front.length-10,y=12.39;
  localBox((x0+x1)/2,d,y+.28,x1-x0,.56,3.35,'#626c67');
  add(roofFacetGeometry({kind:'slope',points:[world(x0,d-1.65,y+.5),world(x1,d-1.65,y+.5),world(x1,d,y+1.5),world(x0,d,y+1.5)]}),'#a5bab3');
  add(roofFacetGeometry({kind:'slope',points:[world(x0,d,y+1.5),world(x1,d,y+1.5),world(x1,d+1.65,y+.5),world(x0,d+1.65,y+.5)]}),'#788c81');
  for(const u of[x0,x1])triangles([world(u,d-1.65,y+.4),world(u,d,y+1.5),world(u,d+1.65,y+.4)],'#7a8c81',true);
  for(let u=x0;u<=x1;u+=1.6){const q=front.point(u,d);const g=new THREE.BoxGeometry(.055,.055,Math.hypot(1.65,1));g.rotateX(-Math.atan2(1,1.65));g.rotateY(front.normal);g.translate(q[0]-nx*.8,y+1,q[1]-nz*.8);add(g,'#65766d');}
 }
 const isAnnex=i=>i>=7&&i<=11;
 for(let i=0;i<p.length;i++){
  const e=edge(p,i);if(e.length<.3)continue;
  for(const[y,hh,d]of[[h-.24,.14,.43],[h,.23,.66],[h+.17,.1,.77]])e.block(e.length/2,y,e.length+.08,hh,d,trim,.12);
  e.block(e.length/2,.4,e.length,.22,.15,'#b89880',.1);
  if(isAnnex(i)){
   const count=Math.max(1,Math.round(e.length/5.5));
   for(let k=0;k<=count;k++)e.block(k*e.length/count,4.7,.5,9.1,.19,'#bdbbaa',.1);
   e.block(e.length/2,8.68,e.length,.8,.2,'#bbb8a5',.11);
   // Annex is mostly solid brick; do not wrap the historic sash grid around it.
   if(i===9||i===10){for(const u of[e.length*.23,e.length*.77])window(e,u,1.8,1.1,1.65,{offset:.12});}
   continue;
  }
  for(let u=.55;u<e.length-.2;u+=1.05)e.block(u,h-.35,.24,.29,.58,trim,.22);
  if(i===14||e.length<4)continue;
  const count=Math.max(1,Math.round(e.length/5));for(let k=0;k<count;k++){const u=(k+.5)*e.length/count;for(const y of[2.4,6.55])window(e,u,y,1.4,2.6,{historic:true,trim});}
 }
 // The avenue face: tall upper sashes within blind round-headed brick panels.
 const bays=11,bayW=front.length/bays;
 for(let k=0;k<bays;k++){
  const u=(k+.5)*bayW,w=2.75,r=w/2,base=4.25,spring=7.25,arch=new THREE.Shape();
  arch.moveTo(-r,base);arch.lineTo(r,base);arch.lineTo(r,spring);arch.absarc(0,spring,r,0,Math.PI,false);arch.lineTo(-r,base);
  const g=new THREE.ShapeGeometry(arch,24),q=front.point(u,.019);g.rotateY(front.normal);g.translate(q[0],0,q[1]);add(g,'#9b5b4b');
  const outline=new THREE.TorusGeometry(r,.035,5,24,Math.PI);outline.rotateY(front.normal);outline.translate(q[0]+nx*.035,spring,q[1]+nz*.035);add(outline,'#865244');
  for(const side of[-1,1])front.block(u+side*r,(base+spring)/2,.045,spring-base,.04,'#865244',.055);
  window(front,u,6.14,1.65,2.95,{trim,offset:.12});
  front.block(u,7.84,1.98,.28,.19,'@campusLimestone',.16);front.block(u,7.98,.32,.32,.22,'@campusLimestone',.18);
  // Eleven bays align upper and lower rhythm; the three center bays are portals.
  if(k>=4&&k<=6)continue;
  window(front,u,2.25,1.65,2.35,{trim,offset:.13});
  for(const side of[-1,1]){front.block(u+side*1.06,2.25,.38,2.5,.11,trim,.16);for(let y=1.12;y<3.5;y+=.21)front.block(u+side*1.06,y,.31,.028,.045,'#afb5a8',.23);}
  front.block(u,3.59,.25,.35,.18,'@campusLimestone',.17);
 }
 // Three ornate scroll-headed surrounds. These are sculpted original motifs,
 // not the previously invented triangular classical pediments.
 for(const t of[.41,.5,.59]){
  const u=front.length*t,rise=GYM_ENTRANCE_RISE;
  front.block(u,1.8+rise,2.2,3.4,.15,dark,.23);doorPanels(front,u,.13+rise,1.98,2.92,.35);
  for(const side of[-1,1]){front.block(u+side*1.3,2.1+rise,.28,4,.35,trim,.28);front.block(u+side*1.3,4.15+rise,.43,.2,.48,trim,.33);}
  front.block(u,4.31+rise,3.15,.18,.48,trim,.33);
  // Swept shoulders rise toward inward-curled volutes flanking a central urn.
  for(const side of[-1,1]){
   const shape=new THREE.Shape();shape.moveTo(side*1.58,0);shape.bezierCurveTo(side*.9,.15,side*1.14,1.05,side*.52,1.05);shape.bezierCurveTo(side*.16,1.05,side*.18,.62,side*.45,.62);shape.bezierCurveTo(side*.67,.62,side*.65,.91,side*.48,.87);shape.lineTo(side*.46,.74);shape.bezierCurveTo(side*.36,.74,side*.37,.87,side*.49,.87);shape.bezierCurveTo(side*.78,.83,side*.59,.4,side*.28,.4);shape.lineTo(side*.28,0);shape.closePath();
   const g=new THREE.ExtrudeGeometry(shape,{depth:.18,bevelEnabled:false,curveSegments:12}),q=front.point(u,.39);g.rotateY(front.normal);g.translate(q[0],4.43+rise,q[1]);add(g,trim);
  }
  front.block(u,4.65+rise,.25,.5,.25,trim,.47);
  const urn=new THREE.SphereGeometry(.2,12,8);urn.scale(1,1.4,1);const uq=front.point(u,.48);urn.translate(uq[0],5.03+rise,uq[1]);add(urn,trim);
  // Open curved wall lantern brackets and small warm glass boxes.
  for(const side of[-1,1]){const u0=u+side*1.76;beam(front,u0,3.65+rise,[0,0],[side*.65,-.25],.045,.045,'#3d443e',.36);front.block(u0+side*.65,3.27+rise,.28,.45,.27,'#b7b295',.39);front.block(u0+side*.65,3.51+rise,.38,.08,.36,'#37413b',.39);}
 }
 // Closed gabled dormers on the avenue roof; regular bays follow the photograph.
 for(let k=0;k<11;k++){
  const u=(k+.5)*front.length/11,fo=-1.65,bo=-5.75,half=.95,cap=12.6,peak=13.45;
  front.block(u,11.5,1.91,2.25,bo*-1+fo,slate,(fo+bo)/2);
  window(front,u,11.45,1.28,1.8,{trim,offset:fo+.08});front.block(u,10.45,1.7,.15,.29,trim,fo+.13);
  face(front,u,cap,[[-half,0],[0,peak-cap],[half,0]],trim,fo+.08);
  for(const side of[-1,1]){beam(front,u,cap,[side*half,0],[0,peak-cap],.12,.18,trim,fo+.17);add(roofFacetGeometry({kind:'slope',points:[world(u+side*(half+.13),fo+.2,cap),world(u,fo+.2,peak),world(u,bo,peak),world(u+side*(half+.13),bo,cap)]}),slate);}
 }
 // Low white cross-braced balustrade at the avenue roof shoulder.
 const shoulder=-5.4;
 for(const yy of[15.86,16.48])front.block(front.length/2,yy,front.length-.8,.07,.07,trim,shoulder);
 const count=Math.ceil((front.length-.8)/2.1),width=(front.length-.8)/count;
 for(let i=0;i<=count;i++)front.block(.4+i*width,16.17,.065,.72,.065,trim,shoulder);
 for(let i=0;i<count;i++)for(const side of[-1,1])beam(front,.4+(i+.5)*width,16.17,[-width/2,-side*.27],[width/2,side*.27],.046,.06,trim,shoulder);
 // The photographed belfry belongs on the front roof pavilion, not the middle
 // of the whole gym's inset roof. All dimensions below are authored estimates.
 const cu=front.length/2,cd=-5.5,q=front.point(cu,cd),rot=front.normal,y=15.55;
 for(const[yy,w,hh,d]of[[y+.35,5.6,.7,5.2],[y+1.22,4.65,1.05,4.35],[y+1.79,4.95,.18,4.62]])localBox(cu,cd,yy,w,hh,d,trim);
 for(const side of[-1,1])for(const dd of[-1,1]){const r=front.point(cu+side*2.25,cd+dd*2.1),g=new THREE.SphereGeometry(.18,10,8);g.scale(1,1.8,1);g.translate(r[0],y+2.12,r[1]);add(g,trim);}
 for(const side of[-1,1]){const e={...front,point:(u,d)=>front.point(u,cd+side*2.2+d)};const disc=new THREE.CircleGeometry(.27,24);disc.rotateY(front.normal);const r=e.point(cu,.05);disc.translate(r[0],y+1.26,r[1]);add(disc,dark);for(const yy of[-.15,0,.15])front.block(cu,y+1.26+yy,.5,.025,.04,trim,cd+side*2.2+.08);}
 const radius=1.46,low=y+1.98,high=y+3.78;
 for(let i=0;i<8;i++){
  const a=rot+Math.PI/8+i*Math.PI/4,r=[q[0]+Math.cos(a)*radius,q[1]+Math.sin(a)*radius],r2=[q[0]+Math.cos(a+Math.PI/4)*radius,q[1]+Math.sin(a+Math.PI/4)*radius];
  const g=new THREE.CylinderGeometry(.12,.15,high-low,10);g.translate(r[0],(low+high)/2,r[1]);add(g,trim);
  const ar=new THREE.TorusGeometry(Math.hypot(r2[0]-r[0],r2[1]-r[1])/2,.1,6,20,Math.PI);ar.rotateY(Math.atan2(-(r2[1]-r[1]),r2[0]-r[0]));ar.translate((r[0]+r2[0])/2,high-.4,(r[1]+r2[1])/2);add(ar,trim);
 }
 const rim=new THREE.CylinderGeometry(1.72,1.72,.18,8);rim.rotateY(rot);rim.translate(q[0],y+4,q[1]);add(rim,trim);
 const dome=new THREE.SphereGeometry(1.65,24,10,0,Math.PI*2,0,Math.PI/2);dome.scale(1,.7,1);dome.translate(q[0],y+4.1,q[1]);add(dome,'#4d5757');
 box(q[0],y+5.66,q[1],.09,.95,.09,'#7d765d');const ball=new THREE.SphereGeometry(.16,12,8);ball.translate(q[0],y+5.62,q[1]);add(ball,'#baa76b');box(q[0]+.35,y+6.08,q[1],.85,.045,.045,'#827b60');
 // Round-headed upper side-gable windows make the end elevations recognizable.
 for(const[index,fromFront]of[[15,5.4],[13,3.46]]){
  const e=edge(p,index),u=Math.min(e.length-.9,fromFront),base=10.2,w=1.55,r=w/2,spring=base+2.1;
  const opening=new THREE.Shape();opening.moveTo(-r,base);opening.lineTo(r,base);opening.lineTo(r,spring);opening.absarc(0,spring,r,0,Math.PI,false);opening.lineTo(-r,base);
  const g=new THREE.ShapeGeometry(opening,24),q=e.point(u,.08);g.rotateY(e.normal);g.translate(q[0],0,q[1]);add(g,'@campusGlass');
  const arch=new THREE.TorusGeometry(r+.08,.08,6,24,Math.PI);arch.rotateY(e.normal);arch.translate(q[0],spring,q[1]);add(arch,trim);
  for(const side of[-1,1])e.block(u+side*(r+.08),(base+spring)/2,.095,spring-base,.14,trim,.14);
  for(const du of[-w/3,0,w/3])e.block(u+du,base+1.05,.033,2.1,.1,trim,.17);
  for(const yy of[base,base+.7,base+1.4,spring])e.block(u,yy,w,.045,.11,trim,.17);
 }
 // Chimney masses terminate the avenue roof without a generic roof-wide cap.
 for(const u of[.68,front.length-.68]){front.block(u,13.4,1.35,5.8,2.2,brick,-3.6);front.block(u,16.36,1.52,.14,2.36,'#b9b3a1',-3.6);}
 for(const t of[.035,.31,.69,.97]){const u=front.length*t;front.block(u,4.6,.10,8.6,.11,copper,.45);front.block(u,8.65,.3,.4,.27,copper,.48);}
 return {buildingId:b.id,sourceXY:'preserved',accuracy:'Reference-informed original exterior; dimensions and unseen details estimated.'};
}
