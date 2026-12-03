// Alexander Library: original exterior study from section-10-library.json.
// Source footprint XY is retained. Heights, bay spacing and roof partitions are
// photographic interpretations, not a current measured building survey.
import * as THREE from 'three';

export function planAlexander(b){
 const p=b.points.slice();if(Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01)p.pop();
 const origin=p[1],delta=[p[2][0]-origin[0],p[2][1]-origin[1]],length=Math.hypot(...delta),u=delta.map(n=>n/length),v=[-u[1],u[0]];
 const at=(a,d)=>[origin[0]+u[0]*a+v[0]*d,origin[1]+u[1]*a+v[1]*d];
 const local=(x,z)=>[(x-origin[0])*u[0]+(z-origin[1])*u[1],(x-origin[0])*v[0]+(z-origin[1])*v[1]];
 const entry={u:36,v:35.5,threshold:.12,width:4.6};
 return{points:p,origin,u,v,at,local,anchor:at(entry.u,entry.v),entry,colonnade:{u:38.1,v0:-.3,v1:33.5,columns:[-.3,5.3,10.9,16.5,22.1,27.7,33.3],height:5.1}};
}

export function refineAlexander(b,{box,polygon,sign,add,edge,window,circles=[]}){
 const plan=planAlexander(b),{points:p,at,local}=plan;
 const brick='@campusBrick',stone='@campusLimestone',glass='@campusGlass',trim='#c3c7bd',roof='#757e78',shadow='#465553';
 const clip=(points,axis,value,greater)=>{const out=[];for(let i=0;i<points.length;i++){const a=points[i],c=points[(i+1)%points.length],da=local(...a)[axis]-value,dc=local(...c)[axis]-value,ia=greater?da>=-1e-7:da<=1e-7,ic=greater?dc>=-1e-7:dc<=1e-7;if(ia)out.push(a);if(ia!==ic){const t=da/(da-dc);out.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);}}return out;};
 const bounds=(points,u0,u1,v0,v1)=>clip(clip(clip(clip(points,0,u0,true),0,u1,false),1,v0,true),1,v1,false);
 const rect=(u0,u1,v0,v1)=>[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)];
 const block=(u,v,y,w,h,d,color)=>{const q=at(u,v);box(q[0],y,q[1],w,h,d,color,Math.atan2(-plan.u[1],plan.u[0]));};
 const rim=(points,h)=>{for(let i=0;i<points.length;i++){const e=edge(points,i);if(e.length<.1)continue;e.block(e.length/2,h,e.length+.04,.19,.28,stone,.04);e.block(e.length/2,h+.13,e.length+.06,.065,.35,'#a2aaa0',.035);}};
 const top=(points,y)=>{polygon(points,y,0,roof);rim(points,y+.08);};
 const addition=clip(p,0,32.78,false),stack=bounds(p,6,70.85,58.2,101);
 // Low original reading/entry wing, higher stack volume and the curved four-
 // storey addition have independent rooflines. Retain exposed downhill bases.
 polygon(p,-3.8,10.1,brick);top(p,6.3);
 polygon(addition,6.28,9.92,brick);top(addition,16.2);
 polygon(stack,6.28,7.82,brick);top(stack,14.1);

 function plainWindow(e,u,y,w,h,{grid=true,offset=.13}={}){
  window(e,u,y,w,h,{trim,offset});
  if(grid){for(const sy of[-.25,.25])e.block(u,y+h*sy,w,.045,.09,trim,offset+.16);}
  e.block(u,y-h/2-.09,w+.16,.12,.27,stone,offset+.06);
 }
 // Existing low wings have larger reading-room panes and a recessed basement
 // rhythm rather than four cloned storeys around the complete outline.
 for(let i=0;i<p.length;i++){
  const e=edge(p,i),mid=e.point(e.length/2),[u,v]=local(...mid);
  if(e.length<3.1||u<33||v>58.15)continue;
  if(i===8||i===9)continue;
  const count=Math.max(1,Math.round(e.length/5.1));
  for(let n=0;n<count;n++){const a=(n+.5)*e.length/count;plainWindow(e,a,2.8,Math.min(3.1,e.length/count-.65),5.0);plainWindow(e,a,-1.65,1.65,1.3,{grid:false});}
 }
 // Original taller east/back stack block: restrained window groups and inset
 // roof housing. Historical roof photos guide topology, not current equipment.
 for(let i=0;i<stack.length;i++){
  const e=edge(stack,i);if(e.length<3.1)continue;const count=Math.max(1,Math.round(e.length/4.35));
  for(let n=0;n<count;n++){const a=(n+.5)*e.length/count;for(const y of[2.65,7.55,11.58])plainWindow(e,a,y,1.56,y===2.65?4.8:2.7);plainWindow(e,a,-1.65,1.3,1.3,{grid:false});}
 }
 const originalPenthouse=rect(29,49,69,84);polygon(originalPenthouse,14.13,2.4,brick);top(originalPenthouse,16.53);
 for(let i=0;i<originalPenthouse.length;i++){const e=edge(originalPenthouse,i);for(let a=1.4;a<e.length-1;a+=3.1){e.block(a,15.4,1.45,1.3,.035,shadow,.08);for(let y=14.86;y<15.95;y+=.19)e.block(a,y,1.46,.055,.11,'#8d978e',.13);}}

 // Tall addition's upper small punched windows sit above distinct lower
 // reading-room glazing; their sparse rhythm is the architectural signature.
 for(let i=0;i<addition.length;i++){
  const e=edge(addition,i);if(e.length<2.2)continue;const a=e.point(e.length/2),[uu,vv]=local(...a);
  const interiorCut=Math.abs(uu-32.78)<.04;
  if(interiorCut&&vv>35.4)continue;
  const count=Math.max(1,Math.round(e.length/4.7));
  for(let n=0;n<count;n++)for(const y of[10.1,14.08])plainWindow(e,(n+.5)*e.length/count,y,1.3,2.15,{grid:false});
  for(const y of[7.35,12.28])e.block(e.length/2,y,e.length,.12,.08,stone,.055);
  if(interiorCut)continue;
  if(e.length>4.5)for(let n=0;n<count;n++){const pos=(n+.5)*e.length/count;plainWindow(e,pos,3.25,Math.min(2.65,e.length/count-.8),5.5);plainWindow(e,pos,-1.55,1.2,1.4,{grid:false});}
 }
 // The source curve has many very short edges: continuous glass ribbons and
 // narrow mullions follow the actual curved outline rather than omitting it.
 for(let i=32;i<=49;i++){
  const e=edge(p,i);for(const[yy,hh]of[[3.2,5.1],[10.05,2.2],[14.05,2.2]]){e.block(e.length/2,yy,e.length+.015,hh,.045,glass,.1);e.block(0,yy,.065,hh+.14,.11,trim,.15);for(const sy of[-1,1])e.block(e.length/2,yy+sy*hh/2,e.length+.02,.08,.16,trim,.15);}
 }
 // Northwest addition flank is the public colonnade side (source edges2/4/6),
 // not the College Avenue end face edge1. Its continuous wall spans small
 // mapped projections, which remain in the lower source shell.
 const longFace=edge(rect(0,32.78,0,35.5),1);
 for(const v of[3.2,10.3,18.7,29.9]){
  const pos=v,wide=v===18.7?4.7:3.7;
  plainWindow(longFace,pos,3.7,wide,6.4,{offset:.12});
  for(const du of[-wide/6,wide/6])longFace.block(pos+du,3.7,.055,6.4,.1,trim,.27);
 }
 // Projecting upper bay seen above the long paved approach.
 longFace.block(18.7,8.18,4.72,.18,1.1,stone,.49);
 plainWindow(longFace,18.7,9.9,4.45,3.25,{offset:.98});
 for(const du of[-1.48,0,1.48])longFace.block(18.7+du,9.9,.07,3.25,.1,trim,1.13);
 longFace.block(18.7,11.62,4.73,.16,1.1,stone,.49);

 const c=plan.colonnade;
 for(const v of c.columns){block(c.u,v,1.05,.68,7.6,.7,stone);block(c.u,v,-2.58,.82,.3,.82,'#a7aa9b');const q=at(c.u,v);circles.push({x:q[0],z:q[1],r:.51,kind:'architecture-column'});}
 block(c.u,(c.v0+c.v1)/2,c.height,.76,.42,c.v1-c.v0+.8,stone);
 block(c.u,(c.v0+c.v1)/2,c.height+.24,.79,.075,c.v1-c.v0+.85,'#aaa99a');
 for(let n=0;n<c.columns.length-1;n++){
  const va=c.columns[n],vb=c.columns[n+1],vm=(va+vb)/2;
  // White slatted sunshades are open between slender supporting rails.
  for(let k=0;k<8;k++)block(35.75,va+.37+k*(vb-va-.74)/7,3.55,4.75,.065,.1,'#e0e0d0');
  for(const off of[-1.65,1.65])block(35.75+off,vm,3.49,.055,.1,vb-va-.25,'#bfc6bc');
 }
 // Entrance in the low perpendicular return at the END of the colonnade.
 const ep=rect(32.8,40.5,35.5,42),entrance=edge(ep,0),eu=plan.entry.u-32.8;
 plainWindow(entrance,eu,3.05,6.3,5.75,{offset:.19});
 const doorY=plan.entry.threshold+1.2;
 for(const du of[-1.25,1.25]){
  entrance.block(eu+du,doorY,2.1,2.4,.08,shadow,.38);
  for(const s of[-1,1]){entrance.block(eu+du+s*.99,doorY,.075,2.4,.13,trim,.44);entrance.block(eu+du,doorY+s*1.16,2.05,.075,.13,trim,.44);}
  entrance.block(eu+du,doorY,.065,2.35,.12,trim,.45);
  entrance.block(eu+du,plan.entry.threshold+.9,1.92,.055,.15,trim,.49);
 }
 // Shallow white steel gable canopy; no invented monumental entrance stairs.
 for(const du of[-2.8,2.8]){const q=at(plan.entry.u+du,33.45),g=new THREE.CylinderGeometry(.11,.11,3.45,12);g.translate(q[0],1.81,q[1]);add(g,'#dedfd3');circles.push({x:q[0],z:q[1],r:.16,kind:'architecture-column'});}
 block(plan.entry.u,33.45,3.54,5.85,.23,.17,'#dedfd3');
 const canopyY=(u)=>3.7+(1-Math.abs(u-plan.entry.u)/2.92)*.48;
 for(const[ua,ub]of[[plan.entry.u-2.92,plan.entry.u],[plan.entry.u,plan.entry.u+2.92]]){
  const verts=[at(ua,33.33),at(ub,33.33),at(ub,35.55),at(ua,35.55)],pos=[],uv=[];
  for(const k of[0,2,1,0,3,2,0,1,2,0,2,3]){const q=verts[k],u=local(...q)[0];pos.push(q[0],canopyY(u),q[1]);uv.push(q[0],q[1]);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,'#d0d9d0');
 }
 const s=at(plan.entry.u,33.32);sign('ALEXANDER LIBRARY',s[0],3.57,s[1],4.5,Math.atan2(-plan.v[0],-plan.v[1]),null,'Georgia','#303c36');
 // Distinct pale pylons at the street end, outside the clear paved passage.
 for(const[u,height]of[[39,8.0],[42,6.8]]){for(const du of[-.7,0,.7]){const q=at(u+du,-1.25);circles.push({x:q[0],z:q[1],r:.49,kind:'architecture-pylon'});}block(u,-1.25,height/2-1.1,2.3,height+2.2,.85,stone);for(let y=1.4;y<height;y+=2.15)block(u,-1.7,y,2.3,.045,.035,'#999d91');const q=at(u,-1.85),pole=new THREE.CylinderGeometry(.045,.065,13,10);pole.translate(q[0],5.55,q[1]);add(pole,'#b7c0b7');circles.push({x:q[0],z:q[1],r:.13,kind:'architecture-column'});}
 // Low, set-back addition penthouse and standing-seam cap, not a full fifth
 // floor around its perimeter. Details remain deliberately restrained.
 const penthouse=rect(6,25,12,24);polygon(penthouse,16.23,2.35,brick);top(penthouse,18.58);
 for(let u=6.6;u<25;u+=.6)block(u,18,18.64,.045,.075,12,'#929b91');
 return true;
}
