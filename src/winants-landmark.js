import * as THREE from 'three';
import {inside} from './physics.js';
const BRICK='@campusBrickWarm',STONE='@campusBrownstone',PALE='@campusLimestone',GLASS='@campusGlass',SLATE='@campusSlate',WOOD='#967c62';
const ring=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
function frame(p,i){const a=p[i],b=p[(i+1)%p.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/length,tz=(b[1]-a[1])/length;let nx=tz,nz=-tx;if(inside(a[0]+tx*length/2+nx*.1,a[1]+tz*length/2+nz*.1,p)){nx=-nx;nz=-nz;}return{length,tx,tz,nx,nz,normal:Math.atan2(nx,nz),point:(u,d=0)=>[a[0]+tx*u+nx*d,a[1]+tz*u+nz*d],local:q=>[(q[0]-a[0])*tx+(q[1]-a[1])*tz,(q[0]-a[0])*nx+(q[1]-a[1])*nz]};}
// OSM supplies the horizontal outline. Facade/roof dimensions and floor datum
// remain photo-informed estimates, reconciled against2024/2026 exterior views.
export function planWinants(b){
 if(b.id!==251382394)return null;
 const points=ring(b.points),front=frame(points,3),main=[...points.slice(0,3),...points.slice(5)],porch=points.slice(2,6),mainFront=frame(main,2),floor=.78;
 const columns=Array.from({length:6},(_,i)=>{const u=.55+i*(front.length-1.1)/5,point=front.point(u,-.25);return{u,point,polygon:[front.point(u-.28,-.53),front.point(u+.28,-.53),front.point(u+.28,.03),front.point(u-.28,.03)]};});
 const entry=(e,u,name,extra={})=>({name,edge:e,u,point:e.point(u,.06),normal:[e.nx,e.nz],width:2.1,threshold:floor,...extra});
 const north=frame(points,0),south=frame(points,12),west=frame(points,20);
 const rectangle=[points[0],points[1],points[6],points[18]],long=frame(rectangle,1),width=Math.hypot(points[0][0]-points[1][0],points[0][1]-points[1][1]),length=long.length;
 const roofInner=[long.point(3.1,-4),long.point(length-3.1,-4),long.point(length-3.1,-width+4),long.point(3.1,-width+4)];
 const sidePorches=[{name:'north',edge:north,u:north.length/2,depth:1.4,width:4.0},{name:'south',edge:south,u:south.length/2,depth:1.5,width:4.1}];
 return{points,front,main,mainFront,porch,columns,floor,entryAnchor:front.point(front.length/2,4.5),entries:{front:entry(mainFront,mainFront.length/2,'Winants main porch',{porchFront:front.point(front.length/2,.04),stepCount:5}),north:entry(north,north.length/2,'Winants flat end porch',{stepCount:4}),south:entry(south,south.length/2,'Winants Somerset rounded end porch',{stepCount:5}),west:entry(west,west.length*.5,'Winants west near-grade door',{access:'near-grade'})},sidePorches,rectangle,long,width,length,roofInner,groundFootprints:[main,...columns.map(c=>c.polygon)],shellBase:-3.5,heights:{porchCeiling:3.92,mainCornice:10.65,attic:13.5,innerRoof:14.35,well:13.8,gable:17.4},interpretation:'Exact source outline above open main portico; authored heights/roof/thresholds from15 inspected sources. FCA compass captions conflict with source orientation; north/south here follow mapped geography.'};
}
export function buildWinants(b,api){
 const p=planWinants(b);if(!p)return false;const {add,polygon,sign}=api;b.groundFootprints=p.groundFootprints;
 function box(e,u,y,w,h,d,key=BRICK,out=.08){const g=new THREE.BoxGeometry(w,h,d),a=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<a.count;i++)uv.setXY(i,Math.abs(n.getX(i))>.5?a.getZ(i):a.getX(i)+u,Math.abs(n.getY(i))>.5?a.getZ(i):a.getY(i)+y);g.rotateY(e.normal);const q=e.point(u,out);g.translate(q[0],y,q[1]);add(g,key);}
 function face(e,u,y,s,key,out=.18,depth=.05){const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:18});g.rotateY(e.normal);const q=e.point(u,out);g.translate(q[0],y,q[1]);add(g,key);}
 function archShape(w,h){const r=w/2,s=new THREE.Shape();s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.lineTo(-r,0);return s;}
 function window(e,u,base,w,h,{arched=false,door=false,out=.1,frameKey=WOOD}={}){if(arched){face(e,u,base-.06,archShape(w+.18,h+.15),'#4d5145',out);face(e,u,base,archShape(w,h),GLASS,out+.07);const curve=new THREE.TorusGeometry(w/2+.035,.065,6,20,Math.PI);curve.rotateY(e.normal);const q=e.point(u,out+.18);curve.translate(q[0],base+h-w/2,q[1]);add(curve,frameKey);}else{box(e,u,base+h/2,w+.16,h+.16,.12,'#4d5145',out);box(e,u,base+h/2,w,h,.08,GLASS,out+.10);}
  const straight=arched?h-w/2:h;for(const side of[-1,1])box(e,u+side*(w/2+.025),base+straight/2,.075,straight,.18,frameKey,out+.2);box(e,u,base+straight*.52,w,.07,.18,frameKey,out+.21);box(e,u,base+straight/2,.06,straight,.18,frameKey,out+.22);box(e,u,base-.10,w+.2,.17,.29,STONE,out+.14);
  if(arched){for(const a of[Math.PI*.25,Math.PI*.5,Math.PI*.75]){const length=w*.46,g=new THREE.CylinderGeometry(.018,.018,length,4),start=new THREE.Vector3(0,0,0),end=new THREE.Vector3(Math.cos(a)*length,Math.sin(a)*length,0);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),end.clone().normalize()));g.translate(...end.multiplyScalar(.5).toArray());g.rotateY(e.normal);const q=e.point(u,out+.23);g.translate(q[0],base+straight,q[1]);add(g,frameKey);}}
  if(door){box(e,u,base+1.2,w,2.4,.12,WOOD,out+.25);for(const du of[-w*.24,w*.24]){box(e,u+du,base+1.54,w*.28,.72,.06,GLASS,out+.33);box(e,u+du,base+.42,w*.34,.51,.06,'#8c775f',out+.34);}box(e,u,base+1.2,.055,2.4,.1,'#b1a58d',out+.37);for(const du of[-.13,.13])box(e,u+du,base+1.12,.035,.25,.12,'#a9a58a',out+.4);}
 }
 function facet(vertices,key=SLATE){const pos=[],uv=[];for(let k=1;k<vertices.length-1;k++){let a=vertices[0],bb=vertices[k],c=vertices[k+1];if((bb[2]-a[2])*(c[0]-a[0])-(bb[0]-a[0])*(c[2]-a[2])<0)[bb,c]=[c,bb];for(const q of[a,bb,c]){pos.push(...q);uv.push(q[0],q[2]);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,key);}
 function column(e,u,out,top=3.92){const height=top-p.floor-.25,q=e.point(u,out),g=new THREE.CylinderGeometry(.19,.23,height,14);g.translate(q[0],p.floor+height/2+.13,q[1]);add(g,STONE);for(const y of[p.floor+.09,top-.08])box(e,u,y,.62,.18,.58,STONE,out);for(const side of[-1,1]){const torus=new THREE.TorusGeometry(.12,.04,6,16);torus.rotateY(e.normal);const at=e.point(u+side*.22,out+.25);torus.translate(at[0],top-.1,at[1]);add(torus,STONE);}}
 polygon(p.main,3.52,.4,BRICK);polygon(p.main,p.shellBase,3.52-p.shellBase,STONE);polygon(p.points,3.92,6.73,BRICK);polygon(p.points,10.65,.025,SLATE);
 // Ground shell stops behind the actual sheltered portico; upper masonry keeps
 // the mapped projection. Piers receive their own collision footprints.
 polygon(p.porch,p.floor-.185,.16,STONE);for(const c of p.columns)column(p.front,c.u,-.25);
 box(p.front,p.front.length/2,3.98,p.front.length+.32,.34,.6,STONE,-.08);box(p.front,p.front.length/2,4.22,p.front.length+.5,.16,.72,STONE,-.08);
 box(p.mainFront,p.mainFront.length/2,2.35,p.mainFront.length,3.15,.13,'#9b7453',.05);window(p.mainFront,p.mainFront.length/2,p.floor,2.3,3.05,{arched:true,door:true,out:.10});for(const side of[-1,1])window(p.mainFront,p.mainFront.length/2+side*3.75,p.floor+.1,1.23,2.45,{out:.1});
 for(let i=0;i<p.main.length;i++){const e=frame(p.main,i);if(e.length<2||i===2)continue;for(const[y,h]of[[3.52,.24],[10.35,.25],[10.64,.22]])box(e,e.length/2,y,e.length+.03,h,.4,y<4?STONE:WOOD,.17);const n=Math.max(1,Math.round(e.length/3.15));for(let k=0;k<n;k++){const u=(k+.5)*e.length/n;window(e,u,.85,1.3,2.05);window(e,u,4.12,1.4,2.7,{arched:true});window(e,u,7.62,1.42,2.18);}for(let u=.3;u<e.length;u+=.62)box(e,u,10.17,.17,.24,.48,WOOD,.22);}
 // Mapped rounded end has short source facets; place its central window stack
 // deliberately rather than losing them to the minimum straight-wall length.
 for(const i of[12]){const e=frame(p.points,i),u=e.length/2;window(e,u,4.12,1.26,2.7,{arched:true});window(e,u,7.62,1.28,2.18);if(i!==12)window(e,u,.85,1.2,2.05);}
 for(let i=7;i<18;i++){const e=frame(p.points,i);box(e,e.length/2,3.52,e.length+.03,.24,.36,STONE,.13);box(e,e.length/2,10.5,e.length+.03,.3,.38,WOOD,.14);}
 // Main front's distinctive tall glazed assembly spans the two brick storeys.
 const f=p.front,m=f.length/2;box(f,m,10.42,f.length+.45,.4,.65,WOOD,.18);box(f,m,10.02,f.length+.1,.32,.30,PALE,.19);
 for(const side of[-1,1]){window(f,m+side*4.15,4.25,1.34,2.25);window(f,m+side*4.15,7.5,1.35,2.65,{arched:true});for(const du of[2.84,5.4])box(f,m+side*du,7.3,.34,6.1,.29,PALE,.18);}
 window(f,m,4.28,3.15,5.82,{arched:true});box(f,m,6.55,3.2,.62,.22,WOOD,.34);for(const du of[-1.12,1.12])box(f,m+du,6.95,.17,5.16,.22,WOOD,.37);for(let k=-3;k<=3;k++){box(f,m+k*.37,6.55,.22,.34,.035,'#b29b7d',.47);box(f,m+k*.37,6.55,.12,.21,.04,WOOD,.50);}
 // Suggest the real garland frieze with restrained original carved loops.
 for(let u=.65;u<f.length-.3;u+=1.1){const g=new THREE.TorusGeometry(.37,.045,5,12,Math.PI);g.rotateZ(Math.PI);g.rotateY(f.normal);const q=f.point(u,.4);g.translate(q[0],10.03,q[1]);add(g,PALE);box(f,u-.48,10.08,.14,.16,.2,PALE,.38);}
 // Perimeter slate slopes enclose a lower mechanical well. Four planar sides
 // replace the former solid hip; inset attic bands interrupt the outer slopes.
 const outer=p.rectangle,inner=[p.roofInner[3],p.roofInner[0],p.roofInner[1],p.roofInner[2]];
 for(let i=0;i<4;i++){const j=(i+1)%4;facet([[...outer[i].slice(0,1),10.65,outer[i][1]],[outer[j][0],10.65,outer[j][1]],[inner[j][0],14.35,inner[j][1]],[inner[i][0],14.35,inner[i][1]]]);}
 polygon(p.roofInner,13.72,.08,'#59625e');for(let i=0;i<4;i++){const e=frame(p.roofInner,i);box(e,e.length/2,14.06,e.length,.58,.15,'#6e746a',0);box(e,e.length/2,14.43,e.length,.14,.2,WOOD,0);}
 for(const i of[0,1,2,3]){const e=frame(p.rectangle,i),isLong=i===1||i===3,n=Math.max(2,Math.round(e.length/3.0)),span=e.length-2.0;box(e,e.length/2,12.07,span,2.55,1.15,BRICK,-.8);box(e,e.length/2,13.42,span+.25,.17,1.35,WOOD,-.8);for(let k=0;k<n;k++){const u=1+(k+.5)*span/n;window(e,u,11.04,1.12,2.02,{out:-.18});box(e,u-.70,12.12,.12,2.4,.2,WOOD,-.03);}for(const u of[2.4,e.length-2.4]){const s=new THREE.Shape([new THREE.Vector2(-2,0),new THREE.Vector2(0,1.4),new THREE.Vector2(2,0)]);face(e,u,13.45,s,BRICK,-.18,.16);for(const side of[-1,1]){const a=e.point(u+side*2,-.05),c=e.point(u,-.05),dir=new THREE.Vector3(c[0]-a[0],1.4,c[1]-a[1]),g=new THREE.CylinderGeometry(.075,.075,dir.length(),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize()));g.translate((a[0]+c[0])/2,14.15,(a[1]+c[1])/2);add(g,WOOD);}}}
 // Main triangular gable has a real backing and two slate roof planes.
 const gw=f.length+.35,gb=10.75,peak=17.4,gs=new THREE.Shape([new THREE.Vector2(-gw/2,0),new THREE.Vector2(gw/2,0),new THREE.Vector2(0,peak-gb)]);face(f,m,gb,gs,BRICK,-.20,.28);
 const left=f.point(m-gw/2,-.08),right=f.point(m+gw/2,-.08),apex=f.point(m,-.08),back=f.point(m,-4.1);facet([[left[0],gb,left[1]],[apex[0],peak,apex[1]],[back[0],14.35,back[1]]]);facet([[apex[0],peak,apex[1]],[right[0],gb,right[1]],[back[0],14.35,back[1]]]);
 for(const side of[-1,1]){const a=side<0?left:right,dir=new THREE.Vector3(apex[0]-a[0],peak-gb,apex[1]-a[1]),g=new THREE.BoxGeometry(.18,.25,dir.length());g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),dir.clone().normalize()));g.translate((a[0]+apex[0])/2,(gb+peak)/2,(a[1]+apex[1])/2);add(g,WOOD);}
 for(const du of[-3.25,-2.1,2.1,3.25])window(f,m+du,11.25,.85,1.65,{out:.12});window(f,m,11.25,1.46,2.55,{arched:true,out:.15});box(f,m,14.75,1.15,1.05,.15,PALE,.18);for(const side of[-1,1])for(let k=0;k<3;k++)box(f,m+side*(1.3+k*.9),14.75-k*.34,.9,.32,.16,PALE,.19);
 // End porches are modest, separate forms. Their terrain/stairs are authored by
 // the approach module; all doors share the main first-floor datum.
 for(const porch of p.sidePorches){const {edge:e,u,depth,width}=porch;for(const side of[-1,1]){column(e,u+side*(width/2-.35),depth-.2,3.72);const q=e.point(u+side*(width/2-.35),depth-.2);b.groundFootprints.push([e.point(u+side*(width/2-.35)-.28,depth-.48),e.point(u+side*(width/2-.35)+.28,depth-.48),e.point(u+side*(width/2-.35)+.28,depth+.08),e.point(u+side*(width/2-.35)-.28,depth+.08)]);}box(e,u,3.8,width,.28,depth+.3,STONE,depth/2);window(e,u,p.floor,1.9,2.8,{arched:true,door:true,out:.1});}
 const we=p.entries.west;window(we.edge,we.u,p.floor,1.35,2.45,{door:true});const ped=new THREE.Shape([new THREE.Vector2(-1.0,0),new THREE.Vector2(1.0,0),new THREE.Vector2(0,.65)]);face(we.edge,we.u,3.31,ped,WOOD,.12,.75);
 // Chimneys and quiet screened equipment in the recessed center, not towers.
 for(const u of[7,p.length-7]){const q=p.long.point(u,-p.width*.5);api.box(q[0],15.4,q[1],.75,3.0,.9,BRICK,p.long.normal);api.box(q[0],16.96,q[1],.98,.2,1.1,STONE,p.long.normal);}
 for(const u of[p.length*.37,p.length*.63]){const q=p.long.point(u,-p.width*.5);api.box(q[0],14.4,q[1],2.0,1.15,1.3,'#899188',p.long.normal);}
 const label=f.point(m,.32);sign?.('1766 · WINANTS HALL · 1890',label[0],4.02,label[1],9.5,f.normal,null,'Georgia','#655747');
 return p;
}
