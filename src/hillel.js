// Eva & Arie Halpern Hillel House, 70 College Avenue. Original procedural study.
// Source outline unchanged; 2017-completed building supported by current official
// pages and inspected architect/Rutgers photos. Dimensions are interpretations.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
export const HILLEL_ID=456844887;
function clip(poly,fn){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=fn(a),db=fn(b);if(da>=0)out.push(a);if((da>=0)!==(db>=0)){const t=da/(da-db);out.push(a.map((v,k)=>v+(b[k]-v)*t));}}return out;}
const clean=p=>p.slice(0,Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?-1:undefined);
export function planHillel(b){
 if(b.id!==HILLEL_ID)return null;
 const points=clean(b.points),front=createLandmarks({}).edge(points,12),o=front.point(0),u=front.point(1),v=front.point(0,1);
 const at=(a,d)=>front.point(a,d),local=(x,z)=>{const q=Array.isArray(x)?x:[x,z];return[(q[0]-o[0])*(u[0]-o[0])+(q[1]-o[1])*(u[1]-o[1]),(q[0]-o[0])*(v[0]-o[0])+(q[1]-o[1])*(v[1]-o[1])];};
 return{points,front,at,local,width:front.length,entryU:front.length*.55,threshold:.84,anchor:at(front.length*.55,6.5),height:15.2,review:at(front.length*.55,21),accuracy:'Mapped XY retained. Four distinct inspected exterior/detail photographs, heights/counts estimated; no confirmed current rear elevation.'};
}
export function buildHillel(b,api){
 const m=planHillel(b);if(!m)return false;
 const{polygon,add,sign=()=>{}}=api,{edge}=createLandmarks(api),{at,width:w,entryU:c}=m,e=edge(m.points,12);
 const stone='#b8a58a',dark='#434940',cedar='#b78c64',roof='#606862',glass='@campusGlass',pale='@campusLimestone';
 const rect=(u0,u1,d0,d1)=>[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(q=>at(...q));
 const block=(u,d,y,a,h,depth,color)=>{const p=at(u,d),g=new THREE.BoxGeometry(a,h,depth);g.rotateY(Math.atan2(-(at(1,0)[1]-at(0,0)[1]),at(1,0)[0]-at(0,0)[0]));g.translate(p[0],y,p[1]);add(g,color);};
 const face=(poly,color)=>{const pos=[],uv=[];for(let i=1;i<poly.length-1;i++)for(const p of[poly[0],poly[i],poly[i+1]]){pos.push(...p);uv.push(p[0]+p[2],p[1]);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,color);};
 const xyz=(u,d,y)=>{const p=at(u,d);return[p[0],y,p[1]];};
 polygon(m.points,-3.2,11.25,stone);polygon(m.points,8.05,.12,roof);
 // Restrained rear shell: mapped footprint and two stories, no invented rear
 // staircase, ceremonial entrance or duplicate front turret.
 for(let i=0;i<m.points.length;i++){
  const f=edge(m.points,i);if(f.length<2.4||i===12)continue;
  f.block(f.length/2,6.25,f.length,3.55,.05,cedar,.06);
  for(let y=4.6;y<8;y+=.27)f.block(f.length/2,y,f.length,.025,.025,'#987758',.11);
  f.block(f.length/2,8.12,f.length+.2,.22,.45,dark,.15);
  const n=Math.max(1,Math.floor(f.length/3.8));
  for(let k=0;k<n;k++)for(const y of[2.7,6.45])window(f,(k+.5)*f.length/n,y,1.6,1.8);
 }
 function window(f,u,y,ww,hh,o=0){
  f.block(u,y,ww+.2,hh+.2,.08,dark,.14+o);f.block(u,y,ww,hh,.06,glass,.20+o);
  for(const t of[-1,1]){f.block(u+t*ww/2,y,.065,hh+.16,.10,dark,.24+o);f.block(u,y+t*hh/2,ww,.065,.1,dark,.24+o);}
  f.block(u,y,.055,hh,.10,dark,.25+o);f.block(u,y-.23,ww,.055,.1,dark,.25+o);
 }
 // Pitched perimeter skirt closes every mapped rear wing; a calm roof field
 // lies inside. This is an estimated roof finish, not an aerial measurement.
 for(let i=0;i<m.points.length;i++){
  const f=edge(m.points,i);if(f.length<.2||m.local(f.point(f.length/2))[1]>-12)continue;
  const a=f.point(0,.3),b=f.point(f.length,.3),aa=f.point(0,-2.1),bb=f.point(f.length,-2.1);
  face([[a[0],8.18,a[1]],[aa[0],9.1,aa[1]],[bb[0],9.1,bb[1]],[b[0],8.18,b[1]]],roof);
  // Opposite winding makes the skirt visible from both approaches.
  face([[b[0],8.18,b[1]],[bb[0],9.1,bb[1]],[aa[0],9.1,aa[1]],[a[0],8.18,a[1]]],roof);
 }
 const rearRoof=clip(m.points,q=>-12-m.local(q)[1]);polygon(rearRoof,9.1,0,roof);
 // Front low hips flank the bowed central roof; no flat roof covers its arch.
 for(const[a,b]of[[-.35,c-5.65],[c+5.65,w+.35]]){
  const mid=(a+b)/2,back=-12.3;
  face([xyz(a,.35,8.22),xyz(mid,-4,9.1),xyz(b,.35,8.22)],roof);
  face([xyz(a,.35,8.22),xyz(a,back,8.22),xyz(mid,back,9.1),xyz(mid,-4,9.1)],roof);
  face([xyz(b,.35,8.22),xyz(mid,-4,9.1),xyz(mid,back,9.1),xyz(b,back,8.22)],roof);
 }

 // Warm stone courses on the public facade, rather than brick-like flat color.
 const colors=['#b8a58a','#c5b397','#ae9d83','#d0bda0','#b09e83'];
 for(let row=0;row<27;row++){
  const y=.22+row*.29;for(let col=-1;col<Math.ceil(w/.92);col++){
   const start=Math.max(0,col*.92+(row%2)*.46),end=Math.min(w,col*.92+(row%2)*.46+.87);if(end<=start)continue;
   e.block((start+end)/2,y,end-start,.25,.055,colors[(row*13+col*7+1000)%colors.length],.105);
  }
 }
 // Central cedar shoulders surround the curved upper glazed bay. Right-hand
 // stone wing retains its wider window grid; tower occupies the left corner.
 for(const[a,b]of[[8.5,c-5.6],[c+5.6,w-7.4]])if(b>a){e.block((a+b)/2,6.6,b-a,3.4,.07,cedar,.19);for(let y=4.95;y<8.25;y+=.27)e.block((a+b)/2,y,b-a,.025,.03,'#967452',.24);}
 for(const[a,b]of[[1,8.3],[w-7.25,w-.65]]){
  const count=a<2?3:4,bay=(b-a)/count;for(let k=0;k<count;k++){window(e,a+(k+.5)*bay,6.64,bay-.17,2.42);window(e,a+(k+.5)*bay,2.45,bay-.2,2.55);}
 }
 // Barrel-like bowed upper facade and canopy, drawn as actual curved geometry.
 const arc=(x,base,rise,half)=>base+rise*Math.max(0,1-(x/half)**2);
 function curvedBand(half,base,rise,depth,thickness,offset,color){
  const n=40;for(let i=0;i<n;i++){const x0=-half+2*half*i/n,x1=-half+2*half*(i+1)/n,y0=arc(x0,base,rise,half),y1=arc(x1,base,rise,half);
   const f=[xyz(c+x0,offset,y0),xyz(c+x1,offset,y1),xyz(c+x1,offset,y1+thickness),xyz(c+x0,offset,y0+thickness)];face(f,color);face([...f].reverse(),color);
   const top=[xyz(c+x0,offset,y0+thickness),xyz(c+x1,offset,y1+thickness),xyz(c+x1,offset-depth,y1+thickness),xyz(c+x0,offset-depth,y0+thickness)];face(top,color);face([...top].reverse(),color);
   const bottom=[xyz(c+x0,offset,y0),xyz(c+x0,offset-depth,y0),xyz(c+x1,offset-depth,y1),xyz(c+x1,offset,y1)];face(bottom,color);face([...bottom].reverse(),color);
  }
 }
 // A dark curved header and individual lights keep the silhouette readable.
 const glazingCuts=[-5.5,-3.1,-1.65,1.65,3.1,5.5];
 for(let i=0;i<glazingCuts.length-1;i++){
  const x0=glazingCuts[i]+.06,x1=glazingCuts[i+1]-.06,yt0=arc(x0,8.15,.92,5.5),yt1=arc(x1,8.15,.92,5.5);
  const pane=[xyz(c+x0,.27,5.0),xyz(c+x1,.27,5.0),xyz(c+x1,.27,yt1),xyz(c+x0,.27,yt0)];face(pane,glass);face([...pane].reverse(),glass);
  e.block(c+x0,(5+yt0)/2,.08,yt0-5,.12,dark,.31);
 }
 for(const y of[5.0,6.05,7.18])e.block(c,y,11.2,.15,.16,dark,.32);
 curvedBand(5.65,8.1,.96,11.5,.26,.4,dark);
 curvedBand(6.15,4.25,.55,3.5,.42,3.6,dark);
 // Door wall under the open projecting canopy.
 e.block(c,2.42,10.1,3.2,.08,dark,.19);e.block(c,2.4,9.85,3.04,.055,glass,.28);
 for(let i=-3;i<=3;i++)e.block(c+i*1.41,2.4,.075,3.1,.14,dark,.35);
 for(const y of[.85,3.0,3.9])e.block(c,y,10,.09,.15,dark,.36);
 for(const s of[-1,1]){block(c+s*5.65,3.15,2.7,.65,3.72,.65,dark);block(c+s*5.65,3.15,1.48,1.05,1.3,1.05,stone);block(c+s*5.65,3.15,2.17,1.16,.12,1.16,pale);block(c+s*5.65,3.52,3.25,.14,.65,.035,'#eee2b7');}
 const label=e.point(c,3.68);sign('EVA & ARIE HALPERN HILLEL HOUSE',label[0],4.77,label[1],10.7,e.normal,null,'Arial','#e5d4a6');
 const campus=e.point(c,.40);sign('WILF FAMILY CAMPUS',campus[0],3.56,campus[1],5.0,e.normal,null,'Arial','#e5d4a6');
 const addr=e.point(c+5.65,3.7);sign('70 COLLEGE AVE',addr[0],1.55,addr[1],.91,e.normal,'#454b43','Arial','#e9dbba');
 // Left cylindrical tower with a fine standing-seam cone, wholly within the
 // mapped footprint. Its size and elevation are photo-informed estimates.
 const tower=at(4.7,-4.45),radius=4.05;
 const cyl=new THREE.CylinderGeometry(radius,radius,10.65,40);cyl.translate(tower[0],5.25,tower[1]);add(cyl,cedar);
 window(e,4.7,9.15,2.1,1.85,-.59);
 const cone=new THREE.ConeGeometry(radius+.55,4.35,48);cone.translate(tower[0],12.825,tower[1]);add(cone,'#6b746e');
 const ring=new THREE.TorusGeometry(radius+.10,.15,6,48);ring.rotateX(Math.PI/2);ring.translate(tower[0],10.6,tower[1]);add(ring,dark);
 for(let j=0;j<24;j++){const a=j*Math.PI/12,A=new THREE.Vector3(tower[0]+(radius+.56)*Math.cos(a),10.65,tower[1]+(radius+.56)*Math.sin(a)),B=new THREE.Vector3(tower[0],15,tower[1]),d=B.clone().sub(A),g=new THREE.CylinderGeometry(.025,.025,d.length(),5);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());add(g,'#99a39b');}
 // Distinctive front trellis patios. Posts are kept at the patio perimeter and
 // registered by the approach module, never across the central staircase.
 for(const[a,b]of[[.4,c-6.4],[c+6.4,w-.4]]){
  if(b-a<1)continue;
  for(const u of[a,b])for(const d of[.6,4.7])block(u,d,2.2,.19,2.72,.19,'#c3a075');
  for(const d of[.6,4.7])block((a+b)/2,d,3.54,b-a+.6,.22,.19,'#b48e64');
  for(let u=a-.3;u<=b+.31;u+=.72)block(u,2.65,3.72,.11,.24,5.0,'#c6a47d');
 }
 return true;
}
