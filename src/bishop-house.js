// Bishop House section09. Source XY retained; original photo-informed geometry.
// References: Rutgers FCA2013 photographs, Commons2011/2018 and Rutgers2026
// published front. Roof material/date, unseen joinery and all heights estimated.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
import {inside} from './physics.js';
export const BISHOP_HOUSE_ID=251381304;
const clean=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1).map(v=>[...v]):p.map(v=>[...v]);
function clip(poly,axis,limit,greater){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=(a[axis]-limit)*(greater?1:-1),db=(b[axis]-limit)*(greater?1:-1);if(da>=-1e-7)out.push(a);if((da>=0)!==(db>=0)){const t=da/(da-db);out.push(a.map((v,k)=>v+(b[k]-v)*t));}}return out;}
function rectClip(poly,u0,u1,d0,d1){for(const[a,l,g]of[[0,u0,true],[0,u1,false],[1,d0,true],[1,d1,false]])poly=clip(poly,a,l,g);return poly;}
function subtractRect(poly,u0,u1,d0,d1){const pieces=[];for(const[a,l,g]of[[0,u0,true],[0,u1,false],[1,d0,true],[1,d1,false]]){const outside=clip(poly,a,l,!g);if(outside.length>2)pieces.push(outside);poly=clip(poly,a,l,g);if(poly.length<3)break;}return pieces;}
export function planBishopHouse(b){
 if(b.id!==BISHOP_HOUSE_ID)return null;
 const p=clean(b.points),a=p[9],v=[p[8][0]-a[0],p[8][1]-a[1]],len=Math.hypot(...v),ux=v[0]/len,uz=v[1]/len;
 const at=(u,d)=>[a[0]+u*ux-d*uz,a[1]+u*uz+d*ux],local=q=>[(q[0]-a[0])*ux+(q[1]-a[1])*uz,-(q[0]-a[0])*uz+(q[1]-a[1])*ux],source=p.map(local),edge=createLandmarks({}).edge;
 const front=edge([p[3],p[5],at(11,-4.5),at(16.29,-4.5)],0),main={id:'main',edge:front,u:front.length/2,threshold:.54,doorOffset:-1.55,width:2.8,recessDepth:2};
 const porchFront=rectClip(source,16.28,23.1,-3.8,.75),porchNorth=rectClip(source,-1,7.85,-16.2,-12.45);
 let solid=[source];for(const r of[[16.28,26,-3.8,1],[-1,7.85,-17,-12.45],[12.2,15.0,-1.8,1]])solid=solid.flatMap(poly=>subtractRect(poly,...r));
 const upperBody=[source];let volumes=upperBody;for(const r of[[16.28,26,-3.8,1],[-1,7.85,-17,-12.45]])volumes=volumes.flatMap(poly=>subtractRect(poly,...r));
 const porches=[{id:'front-veranda',points:porchFront.map(q=>at(...q)),floor:.36,roof:3.65},{id:'north-porch',points:porchNorth.map(q=>at(...q)),floor:.54,roof:3.9}];
 // Find the real outer boundary at each column bay. A bounding-box extremum
 // can come from an unrelated small projection and place every post off-floor.
 for(const porch of porches){
  const coords=porch.points.map(local),minU=Math.min(...coords.map(q=>q[0])),maxU=Math.max(...coords.map(q=>q[0])),frontSide=porch.id==='front-veranda';porch.posts=[];
  for(let bay=0;bay<3;bay++){
   const intended=minU+.32+(maxU-minU-.64)*bay/2;let chosen=null;
   for(const shift of[0,.08,-.08,.16,-.16,.24,-.24,.4,-.4]){
    const u=intended+shift,hits=[];
    for(let i=0;i<coords.length;i++){const a=coords[i],b=coords[(i+1)%coords.length];if(Math.abs(b[0]-a[0])<1e-8)continue;const t=(u-a[0])/(b[0]-a[0]);if(t>=0&&t<=1)hits.push(a[1]+t*(b[1]-a[1]));}
    if(hits.length<2)continue;const boundary=frontSide?Math.max(...hits):Math.min(...hits);
    for(let inset=.26;inset<=1.3;inset+=.08){const d=boundary+(frontSide?-inset:inset),q=at(u,d),rot=front.angle,baseFootprint=[[-.145,-.145],[.145,-.145],[.145,.145],[-.145,.145]].map(([x,z])=>[q[0]+Math.cos(rot)*x+Math.sin(rot)*z,q[1]-Math.sin(rot)*x+Math.cos(rot)*z]),support=[...baseFootprint,...Array.from({length:16},(_,i)=>[q[0]+.21*Math.cos(i*Math.PI/8),q[1]+.21*Math.sin(i*Math.PI/8)])];
     if(support.every(v=>inside(...v,porch.points))){chosen={x:q[0],z:q[1],radius:.21,baseFootprint};break;}
    }if(chosen)break;
   }
   if(chosen)porch.posts.push(chosen);
  }
 }
 return{sourceOutline:p,sourceLocal:source,at,local,front,anchor:front.point(front.length/2,2),entries:[main],entry:main,
  groundFootprints:solid.map(poly=>poly.map(q=>at(...q))),bodyPolygons:volumes.map(poly=>poly.map(q=>at(...q))),
  porches,
  tower:{u0:11.0,u1:16.29,d0:-4.65,d1:.69,eave:15.2,peak:18.1},height:18.8,
  estimates:'Photo-informed heights and porch subdivisions; north-door location and rear-stair exact mapping unresolved.'};
}
export function buildBishopHouse(b,api){
 const plan=planBishopHouse(b);if(!plan)return false;
 const{add,box,polygon,sign}=api,{edge}=createLandmarks(api),{at,local}=plan;
 const stucco='#ded2a7',shade='#d0c197',trim='#535447',stone='@campusBrownstone',glass='@campusGlass',roof='#716858',copper='#80765d';
 const lpoly=poly=>poly.map(q=>at(...q)),lp=(u,d,y)=>{const q=at(u,d);return[q[0],y,q[1]];};
 function face(e,u,y,shape,m,o=.15,depth=.035){const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:20}),q=e.point(u,o);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,m);}
 const archShape=(w,h)=>{const r=w/2,s=new THREE.Shape();s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.closePath();return s;};
 function beam(a,b,r,m){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=B.clone().sub(A),g=new THREE.CylinderGeometry(r,r,v.length(),7);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());add(g,m);}
 function panel(e,u,y,w,h,m,o=.14){e.block(u,y,w,h,.045,m,o);}
 function archedWindow(e,u,y,w,h,{blind=false,offset=.17}={}){
  face(e,u,y,archShape(w+.26,h+.13),trim,offset,.09);
  face(e,u,y+.035,archShape(w,h-.04),blind?shade:glass,offset+.11,.02);
  if(!blind){for(const s of[-1,1])panel(e,u+s*w/6,y+(h-w/2)/2,.027,h-w/2,trim,offset+.16);for(let yy=.5;yy<h-w/2;yy+=.64)panel(e,u,y+yy,w,.033,trim,offset+.17);panel(e,u,y+h-w/2,w,.075,trim,offset+.17);}
  e.block(u,y-.08,w+.4,.14,.28,trim,offset+.09);
 }
 function cornice(e,y,m=trim){for(const[dy,h,d]of[[-.2,.15,.2],[0,.18,.42],[.18,.14,.64]])e.block(e.length/2,y+dy,e.length+.1,h,d,m,.12);for(let u=.35;u<e.length-.2;u+=.56){e.block(u,y-.4,.16,.34,.29,shade,.11);e.block(u,y-.58,.13,.1,.18,shade,.09);}}
 // Source-volume pieces remove open veranda and portal voids. Basement exposure
 // follows natural terrain; there is no full-footprint raised landscape platform.
 for(const poly of plan.groundFootprints){polygon(poly,-2.3,2.76,stone);polygon(poly,.46,3.84,stucco);}
 for(const poly of plan.bodyPolygons){polygon(poly,4.3,5.05,stucco);polygon(poly,9.35,0,roof);}
 // Roof slopes are partitioned by actual L-shaped body ranges. Every body piece
 // receives a roof field, clipped to source XY; vertical closures use3D faces.
 const roofFacets=[];
 function triFace(points,m,outward=null){const vertices=[],uv=[];for(let i=1;i<points.length-1;i++){const tri=[points[0],points[i],points[i+1]],A=new THREE.Vector3(...tri[0]),cross=new THREE.Vector3(...tri[1]).sub(A).cross(new THREE.Vector3(...tri[2]).sub(A));if(cross.lengthSq()<1e-12)continue;if(outward&&cross.dot(new THREE.Vector3(...outward))<0)tri.reverse();for(const q of tri){vertices.push(...q);uv.push(q[0]+q[2],q[1]);}}if(!vertices.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,m);}
 function slope(points,m=roof){const vv=[],uv=[],poly=points.map(q=>new THREE.Vector2(q[0],q[2]));for(const ids of THREE.ShapeUtils.triangulateShape(poly,[])){let[a,b,c]=ids.map(i=>points[i]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const q of[a,b,c]){vv.push(...q);uv.push(q[0],q[2]);}}if(!vv.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vv,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,m);roofFacets.push(points);}
 function gableRoof(poly,axis,min,max,rise){const mid=(min+max)/2,y=q=>9.35+rise*Math.max(0,1-Math.abs((q[axis]-mid)/((max-min)/2)));
  for(const greater of[false,true]){const part=clip(poly,axis,mid,greater);if(part.length>2)slope(part.map(q=>lp(q[0],q[1],y(q))));}
  for(let i=0;i<poly.length;i++){const boundary=edge(lpoly(poly),i),outward=[Math.sin(boundary.normal),0,Math.cos(boundary.normal)],a=poly[i],b=poly[(i+1)%poly.length],chain=[a];if((a[axis]-mid)*(b[axis]-mid)<0){const t=(mid-a[axis])/(b[axis]-a[axis]);chain.push(a.map((v,j)=>v+(b[j]-v)*t));}chain.push(b);for(let j=0;j<chain.length-1;j++){const a=chain[j],b=chain[j+1];triFace([lp(...a,9.35),lp(...b,9.35),lp(...b,y(b)),lp(...a,y(a))],stucco,outward);}}
 }
 for(const body of plan.bodyPolygons){const poly=body.map(local),front=clip(poly,1,-12.45,true),rear=clip(poly,1,-12.45,false);if(front.length>2){const left=clip(front,0,7.22,false),right=clip(front,0,7.22,true);if(left.length>2)gableRoof(left,0,-.06,7.22,2.75);if(right.length>2)gableRoof(right,1,-12.45,.69,2.1);}if(rear.length>2)gableRoof(rear,0,7.48,24.89,2.75);}
 // Outer walls have deliberate irregular arched bay groups, with blind recesses
 // at narrow rear projections instead of a uniform grid on every short edge.
 const p=plan.sourceOutline,frontIndices=new Set([1,3,4,6,8,55]),porchEdges=new Set([10,11,12,13,14,15,16,17]);
 for(let i=0;i<p.length;i++){
  const e=edge(p,i);if(e.length<1.6||[3,4].includes(i)||porchEdges.has(i))continue;
  const center=local(e.point(e.length/2));if(center[0]>16.28&&center[1]>-3.8)continue;cornice(e,9.28);
  if(e.length<2.5)continue;
  const count=frontIndices.has(i)?Math.max(1,Math.round(e.length/3.8)):Math.max(1,Math.round(e.length/4.1));
  for(let k=0;k<count;k++){const u=(k+.5)*e.length/count;if(frontIndices.has(i)){archedWindow(e,u,1.15,1.45,2.7);for(const off of[-.49,.49])archedWindow(e,u+off,5.45,.73,2.58);}else{archedWindow(e,u,1.25,.95,2.5,{blind:i===35&&k===0});archedWindow(e,u,5.45,.94,2.55,{blind:i===19&&k===0});}}
 }
 // Cutting away the open veranda creates a new inset facade that is not
 // an OSM perimeter edge. Give this real wall its photographed upper paired
 // windows and lower arched window instead of leaving an unbroken blank slab.
 const verandaWall=edge(lpoly([[16.28,-3.8],[22.95,-3.8],[22.95,-7],[16.28,-7]]),0),verandaBay=19.35-16.28;
 cornice(verandaWall,9.28);for(const off of[-.49,.49])archedWindow(verandaWall,verandaBay+off,5.45,.73,2.58);archedWindow(verandaWall,verandaBay,1.15,1.45,2.5);
 // Left projecting gable is a strong street-facing identifier.
 const left=edge(p,8);const leftRound=left.point(left.length/2,.24),med=new THREE.CircleGeometry(.49,32);med.rotateY(left.normal);med.translate(leftRound[0],10.66,leftRound[1]);add(med,glass);const medTrim=new THREE.TorusGeometry(.52,.08,7,32);medTrim.rotateY(left.normal);medTrim.translate(leftRound[0],10.66,leftRound[1]);add(medTrim,trim);
 const gableEnds=[left.point(0,.18),left.point(left.length,.18)],gablePeak=left.point(left.length/2,.18);
 for(const q of gableEnds)beam([q[0],9.46,q[1]],[gablePeak[0],12.13,gablePeak[1]],.09,trim);
 // Small gabled dormer between the left cross-gable and entrance tower.
 const dormer=edge(lpoly([[8.3,-2.1],[9.95,-2.1],[9.95,-4.8],[8.3,-4.8]]),0),du=dormer.length/2,ds=new THREE.Shape();ds.moveTo(-.82,0);ds.lineTo(.82,0);ds.lineTo(.82,1.45);ds.lineTo(0,2.12);ds.lineTo(-.82,1.45);ds.closePath();face(dormer,du,10.05,ds,stucco,.08,.12);archedWindow(dormer,du,10.3,.72,1.25,{offset:.23});
 for(const side of[-1,1]){const a=lp(9.125+side*.94,-2.08,11.5),tip=lp(9.125,-2.08,12.23),back=lp(9.125,-4.8,11.46),outer=lp(9.125+side*.94,-4.8,11.46);slope([a,tip,back,outer]);triFace([lp(9.125+side*.82,-2.1,10.05),a,outer],stucco);}
 // Entrance tower: sides/upper volume and a real recessed opening at ground.
 const t=plan.tower,tp=[[t.u0,t.d0],[t.u1,t.d0],[t.u1,t.d1],[t.u0,t.d1]],tower=lpoly(tp),front=edge([p[3],p[5],at(11,-4.5),at(16.29,-4.5)],0),mid=plan.entry.u;
 for(const side of[rectClip(tp,t.u0,12.2,t.d0,t.d1),rectClip(tp,15,t.u1,t.d0,t.d1),rectClip(tp,12.2,15,t.d0,-1.8)]){polygon(lpoly(side),-.1,4.4,stucco);}
 polygon(tower,4.3,t.eave-4.3,stucco);
 for(let i=0;i<4;i++){const e=edge(tower,i);cornice(e,t.eave);for(const yy of[9.67,11.4])e.block(e.length/2,yy,e.length,.16,.22,shade,.13);if(i!==2){for(const off of[-.58,.58])archedWindow(e,e.length/2+off,12.0,.49,2.12);}}
 for(const off of[-.9,0,.9])archedWindow(front,mid+off,5.42,off===0?.72:.64,off===0?3.67:3.12);
 for(const off of[-1.65,-.6,.6,1.65])archedWindow(front,mid+off,12,.48,2.15,{blind:Math.abs(off)>1});
 for(let u=.35;u<front.length-.2;u+=.35){const q=front.point(u,.18),g=new THREE.BoxGeometry(.19,.19,.07);g.rotateZ(Math.PI/4);g.rotateY(front.normal);g.translate(q[0],11.13,q[1]);add(g,shade);}
 // Open arch ring and recess side walls; no painted black arch over solid mass.
 const portal=archShape(3.15,4.2),hole=archShape(2.8,3.93);portal.holes.push(new THREE.Path(hole.getPoints(32)));face(front,mid,.0,portal,stone,.10,.18);
 for(const s of[-1,1]){front.block(mid+s*1.57,1.77,.25,3.54,.44,stone,.13);for(const off of[-.08,.08]){const q=front.point(mid+s*1.57+off,.38),g=new THREE.CylinderGeometry(.045,.045,3.2,8);g.translate(q[0],1.7,q[1]);add(g,stone);}front.block(mid+s*1.57,3.28,.4,.22,.5,stone,.22);}
 const dy=plan.entry.threshold,doorOffset=plan.entry.doorOffset;face(front,mid,dy,archShape(2.15,3.26),trim,doorOffset,.06);face(front,mid,dy+2.25,archShape(1.93,.95),glass,doorOffset+.07,.025);
 for(const s of[-1,1]){front.block(mid+s*.51,dy+1.15,.95,2.25,.09,'#655a45',doorOffset+.1);for(const yy of[.48,1.13,1.8]){front.block(mid+s*.51,dy+yy,.62,.42,.04,'#514d3f',doorOffset+.16);const q=front.point(mid+s*.51,doorOffset+.19),g=new THREE.TorusGeometry(.13,.025,5,18);g.rotateY(front.normal);g.translate(q[0],dy+yy,q[1]);add(g,'#85775b');}front.block(mid+s*.09,dy+1.03,.035,.16,.055,'#c1a76d',doorOffset+.2);}
 const plaque=front.point(mid-2.08,.22);front.block(mid-2.08,1.62,.5,.75,.08,'#47452f',.18);sign?.('BISHOP HOUSE',plaque[0],1.77,plaque[1],.45,front.normal,null,'Georgia','#c3ae6c');
 // Curved four-sided cupola cap with integrated semicircular eyebrow dormers.
 const tc=[(t.u0+t.u1)/2,(t.d0+t.d1)/2],half=(t.u1-t.u0)/2+.42,levels=[[0,half],[.55,half*.71],[1.45,half*.35],[2.45,.10]];
 for(let side=0;side<4;side++)for(let j=0;j<levels.length-1;j++){const a=levels[j],b=levels[j+1],pt=(r,k,y)=>{const coords=[[-r,-r],[r,-r],[r,r],[-r,r]][k%4];return lp(tc[0]+coords[0],tc[1]+coords[1],t.eave+.32+y);};slope([pt(a[1],side,a[0]),pt(a[1],side+1,a[0]),pt(b[1],side+1,b[0]),pt(b[1],side,b[0])]);}
 for(let side=0;side<4;side++){const e=edge(lpoly([[tc[0]-half,tc[1]-half],[tc[0]+half,tc[1]-half],[tc[0]+half,tc[1]+half],[tc[0]-half,tc[1]+half]]),side),u=e.length/2,y=t.eave+.46;
  const s=new THREE.Shape();s.moveTo(-.91,0);s.absarc(0,0,.91,Math.PI,0,true);s.closePath();face(e,u,y,s,copper,-.32,.14);const inner=new THREE.Shape();inner.moveTo(-.76,0);inner.absarc(0,0,.76,Math.PI,0,true);inner.closePath();face(e,u,y+.035,inner,glass,-.16,.03);e.block(u,y+.35,.055,.64,.09,'#b7b8a5',-.11);e.block(u,y,1.72,.08,.14,'#b7b8a5',-.11);
  for(let k=0;k<14;k++){const hood=(i,back)=>{const a=Math.PI-i*Math.PI/14,r=back?.12:.92,q=e.point(u+Math.cos(a)*r,back?-1.50:-.26);return[q[0],y+(back?1.42:0)+Math.sin(a)*r,q[1]];};triFace([hood(k,false),hood(k+1,false),hood(k+1,true),hood(k,true)],copper);}
 }
 beam(lp(...tc,17.98),lp(...tc,18.6),.045,copper);const fin=new THREE.SphereGeometry(.1,10,7),finAt=at(...tc);fin.translate(finAt[0],18.62,finAt[1]);add(fin,copper);
 // Low parapeted turret follows the rounded source projection, clipped to the
 // footprint so its front silhouette cannot protrude into the real walk.
 const turretCenter=[22.05,-9.8],turret=[];for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;turret.push(at(turretCenter[0]+Math.cos(a)*2.65,turretCenter[1]+Math.sin(a)*2.65));}polygon(turret,3.8,8.45,stucco);polygon(turret,12.25,0,roof);
 for(let i=0;i<8;i++){const e=edge(turret,i);cornice(e,12.12);for(let u=.17;u<e.length;u+=.52)e.block(u,12.43,.26,.35,.33,stucco,.08);if(i<4){archedWindow(e,e.length/2,9.72,.47,1.48,{blind:i%2===1});archedWindow(e,e.length/2,5.44,.65,2.6);}}
 // Three pale clay chimney pots are verified in the2011/2018 references. Other
 // vanished nineteenth-century capitals are deliberately not reconstructed.
 const chimney=at(19.1,-6.8);box(chimney[0],11.0,chimney[1],1.9,1.5,1.05,shade,front.angle);box(chimney[0],11.79,chimney[1],2.1,.16,1.24,stone,front.angle);
 for(const du of[-.55,0,.55]){const q=at(19.1+du,-6.8),g=new THREE.CylinderGeometry(.15,.18,1.75,12);g.translate(q[0],12.75,q[1]);add(g,'#d5d3bc');for(let k=0;k<9;k++){const ring=new THREE.TorusGeometry(.17,.018,5,16);ring.rotateX(Math.PI/2);ring.translate(q[0],12.0+k*.18,q[1]);add(ring,'#c6c6b2');}const cap=new THREE.CylinderGeometry(.2,.2,.12,12);cap.translate(q[0],13.66,q[1]);add(cap,'#dcdac5');}
 // Open porches carry roof, columns and floor only. The physics plan excludes
 // their volumes; separately integrated walk surfaces provide the shared floor.
 for(const porch of plan.porches){
  if(porch.points.length<3)continue;
  polygon(porch.points,porch.floor-.12,.12,stone);polygon(porch.points,porch.roof,.17,trim);
  for(let i=0;i<porch.points.length;i++){const e=edge(porch.points,i);if(e.length>.3)e.block(e.length/2,porch.roof-.11,e.length,.25,.18,trim,.03);}
  for(const post of porch.posts){const h=porch.roof-porch.floor;api.circles?.push({x:post.x,z:post.z,r:post.radius,kind:'bishop-porch-post'});box(post.x,porch.floor+h/2,post.z,.18,h,.18,porch.id==='front-veranda'?stone:trim,front.angle);box(post.x,porch.floor+.13,post.z,.29,.26,.29,stone,front.angle);}
 }

 b.groundFootprints=plan.groundFootprints;
 return true;
}
