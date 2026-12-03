import * as THREE from 'three';

// Original decorative Yard furniture, not a surveyed inventory. Coordinates
// are relative to one ground datum supplied by the caller for each assembly.
const METAL='#49564c',WOOD='#b69a70',RIM='#aeb9ad',RUBBER='#303b35';
const PALETTES={sage:['#879a76','#98a985','#718567'],cream:['#dfd5bb','#eee5cc','#c7b99c'],scarlet:['#a64e50','#bb655c','#8e3f43']};
function assembly(spec,api){
 const x=spec.x,z=spec.z,angle=spec.angle??0;if(![x,z,angle].every(Number.isFinite))throw new Error('Yard furniture requires finite x, z and angle');
 const c=Math.cos(angle),s=Math.sin(angle),circles=api.circles??[],start=circles.length;let meshes=0;
 const point=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
 const emit=(g,color)=>{g.rotateY(angle);g.translate(x,0,z);api.add(g,color);meshes++;};
 function block(u,y,v,w,h,d,color,yaw=0){const q=point(u,v);api.box(q[0],y,q[1],w,h,d,color,angle+yaw);meshes++;}
 function beam(a,b,r,color=METAL){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=B.clone().sub(A),length=v.length();if(length<1e-6)return;const g=new THREE.CylinderGeometry(r,r,length,7);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.multiplyScalar(1/length)));g.translate(...A.add(B).multiplyScalar(.5).toArray());emit(g,color);}
 function cylinder(u,y,v,r,height,color,segments=16){const g=new THREE.CylinderGeometry(r,r,height,segments);g.translate(u,y,v);emit(g,color);}
 function torus(u,y,v,r,t,color,{horizontal=false,arc=Math.PI*2,segments=24}={}){const g=new THREE.TorusGeometry(r,t,6,segments,arc);if(horizontal)g.rotateX(Math.PI/2);g.translate(u,y,v);emit(g,color);}
 function collide(u,v,r,kind){const q=point(u,v);circles.push({x:q[0],z:q[1],r,kind});}
 return {point,emit,block,beam,cylinder,torus,collide,finish:extra=>({...extra,primitives:meshes,collisionCircles:circles.slice(start)})};
}

/** spec: {x,z,angle?,palette?:'sage'|'cream'|'scarlet',chairs?:3|4}. */
export function addYardTable(spec,api){
 const a=assembly(spec,api),{emit,block,beam,cylinder,torus,collide}=a,cloth=PALETTES[spec.palette]??PALETTES.sage,chairs=spec.chairs===3?3:4;
 // A timber slat top, small dark rim and four-foot pedestal keep the furniture
 // light enough for a campus café instead of a heavy picnic-table block.
 cylinder(0,.70,0,.64,.035,METAL,24);
 for(let i=-4;i<=4;i++){const z=i*.145,edge=Math.abs(z)+.0625,w=2*Math.sqrt(.685*.685-edge*edge);block(0,.735,z,w,.05,.125,['#b69a70','#bca17b','#ad9168'][(i+6)%3]);}
 torus(0,.735,0,.687,.023,WOOD,{horizontal:true,segments:32});
 cylinder(0,.37,0,.055,.66,METAL,12);
 for(let i=0;i<4;i++){const t=i*Math.PI/2;beam([0,.10,0],[Math.cos(t)*.46,.045,Math.sin(t)*.46],.025);}
 collide(0,0,.71,'yard-table');
 // Each chair is oriented toward the table, with the rear posts/slats outside.
 for(let i=0;i<chairs;i++){
  const t=i*Math.PI*2/chairs,px=Math.sin(t)*1.10,pz=Math.cos(t)*1.10,cs=Math.cos(t),sn=Math.sin(t),p=(u,y,v)=>[px+u*cs+v*sn,y,pz-u*sn+v*cs];
  for(const u of[-.18,.18])for(const v of[-.16,.16])beam(p(u,.035,v),p(u,.47,v),.016);
  for(const u of[-.195,.195])beam(p(u,.035,.19),p(u,.96,.245),.018);
  for(const v of[-.145,0,.145]){const q=p(0,.455,v);block(q[0],q[1],q[2],.47,.045,.125,WOOD,t);}
  for(const y of[.66,.80,.93]){const q=p(0,y,.19+(y-.45)*.1);block(q[0],q[1],q[2],.45,.09,.04,cloth[2],t);}
  collide(px,pz,.335,'yard-chair');
 }
 // Shallow curved radial panels, scalloped valance and fine ribs distinguish
 // a fabric parasol from a large low-poly cone. Both cloth faces are authored.
 cylinder(0,1.43,0,.034,2.78,'#766649',12);
 const radii=[0,.28,1.10,1.65],heights=[2.85,2.83,2.50,2.35],sectors=8;
 const canopyPoint=(sector,v,ring)=>{const t=(sector+v)*Math.PI*2/sectors,r=radii[ring],sag=Math.sin(v*Math.PI)*.04*(r/1.65);return[Math.sin(t)*r,heights[ring]-sag,Math.cos(t)*r];};
 function clothGeometry(triangles,color){const pos=[],uv=[];for(const tri of triangles)for(const direction of[tri,[...tri].reverse()])for(const p of direction){pos.push(...p);uv.push(p[0],p[2]);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();emit(g,color);}
 for(let k=0;k<sectors;k++){
  const triangles=[],valance=[];
  for(let j=0;j<4;j++)for(let ring=0;ring<3;ring++){
   const p=canopyPoint(k,j/4,ring),q=canopyPoint(k,(j+1)/4,ring),r=canopyPoint(k,(j+1)/4,ring+1),s=canopyPoint(k,j/4,ring+1);
   if(ring>0)triangles.push([p,q,r]);triangles.push([p,r,s]);
  }
  for(let j=0;j<4;j++){
   const p=canopyPoint(k,j/4,3),q=canopyPoint(k,(j+1)/4,3),down=v=>.065+.055*Math.sin(v*Math.PI);
   const a=[p[0],p[1]-down(j/4),p[2]],b=[q[0],q[1]-down((j+1)/4),q[2]];valance.push([p,q,b],[p,b,a]);
  }
  clothGeometry(triangles,cloth[k%2]);clothGeometry(valance,cloth[2]);
  const curve=new THREE.CatmullRomCurve3(radii.map((_,j)=>new THREE.Vector3(...canopyPoint(k,0,j)).add(new THREE.Vector3(0,-.025,0))));
  emit(new THREE.TubeGeometry(curve,10,.011,4,false),'#c5bda3');
  const t=k*Math.PI/4;beam([0,2.15,0],[Math.sin(t)*1.10,2.475,Math.cos(t)*1.10],.012,'#9c957b');
 }
 cylinder(0,2.87,0,.055,.09,'#857556',12);
 return a.finish({kind:'yard-table',chairs,groundRadius:1.435,canopyRadius:1.65,tableTop:.76,canopyPeak:2.915});
}

/** spec: {x,z,angle?,bicycle?:boolean}. A parked bicycle is scenery only. */
export function addYardBikeRack(spec,api){
 const a=assembly(spec,api),{emit,block,beam,cylinder,torus,collide}=a;
 for(const center of[-.97,0,.97]){
  for(const side of[-1,1]){const x=center+side*.33;beam([x,.04,0],[x,.52,0],.032);block(x,.025,0,.16,.035,.18,METAL);cylinder(x+.038,.052,.035,.012,.014,RIM,6);}
  torus(center,.52,0,.33,.032,METAL,{arc:Math.PI,segments:16});
 }
 if(spec.bicycle!==false){
  const z=.18;
  for(const x of[-.55,.55]){
   torus(x,.31,z,.278,.025,RUBBER);torus(x,.31,z,.245,.012,RIM);
   for(let k=0;k<6;k++){const t=k*Math.PI/3;beam([x,.31,z],[x+Math.cos(t)*.24,.31+Math.sin(t)*.24,z],.005,RIM);}
  }
  const rear=[-.55,.31,z],crank=[-.06,.35,z],seat=[-.23,.79,z],head=[.34,.82,z],neck=[.28,.61,z],front=[.55,.31,z];
  for(const[p,q]of[[rear,crank],[rear,seat],[seat,crank],[seat,head],[head,neck],[neck,crank],[neck,front]])beam(p,q,.021,'#9c5550');
  beam(seat,[-.26,.90,z],.016,RIM);block(-.28,.91,z,.24,.05,.14,RUBBER);
  beam(head,[.33,.98,z],.016,RIM);beam([.33,.98,z-.17],[.33,.98,z+.17],.017,RIM);
  for(const dz of[-.17,.17])beam([.33,.98,z+dz],[.27,.98,z+dz],.022,RUBBER);
  torus(-.06,.35,z+.035,.073,.011,METAL,{segments:16});
  beam([-.06,.35,z+.05],[.05,.29,z+.05],.012,RIM);block(.05,.29,z+.09,.10,.03,.09,RUBBER);
  beam([-.2,.37,z],[-.30,.03,-.08],.012,METAL);
 }
 // Overlapping small circles cover the rack/bicycle envelope while keeping
 // the collision shallow; no oversized circular obstacle consumes the lawn.
 for(const x of[-1.04,-.52,0,.52,1.04])collide(x,.04,.36,'yard-bike-rack');
 return a.finish({kind:'yard-bike-rack',parkedBikes:spec.bicycle===false?0:1,width:2.8,depth:.8,height:spec.bicycle===false?.882:1.01});
}
