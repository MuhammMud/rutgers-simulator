// Original static campus props. All Y coordinates are relative to one ground
// anchor; callers apply the normal numeric ground frame separately per item.
// These bicycles are scenery, independent of the player's riding controls.
import * as THREE from 'three';

const METAL='#424f49',RIM='#a7aea2',RUBBER='#303a36';
export function addPocketFurniture(items,{box,add,circles=[]}){
 const stats={racks:0,parkedBikes:0,bins:0,benches:0,primitives:0};
 for(const item of items){
  const {x,z,kind}=item,angle=item.angle??0;if(![x,z,angle].every(Number.isFinite))continue;
  const c=Math.cos(angle),s=Math.sin(angle),point=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
  function emit(g,color){g.rotateY(angle);g.translate(x,0,z);add(g,color);stats.primitives++;}
  function block(u,y,v,w,h,d,color,yaw=0){const q=point(u,v);box(q[0],y,q[1],w,h,d,color,angle+yaw);stats.primitives++;}
  function cylinder(u,y,v,rt,rb,height,color,segments=12){const g=new THREE.CylinderGeometry(rt,rb,height,segments);g.translate(u,y,v);emit(g,color);}
  function tube(a,b,r,color,segments=7){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av),length=delta.length();if(length<1e-6)return;const g=new THREE.CylinderGeometry(r,r,length,segments);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.multiplyScalar(1/length)));g.translate(...av.add(bv).multiplyScalar(.5).toArray());emit(g,color);}
  function torus(u,y,v,r,thickness,color,arc=Math.PI*2,rotateY=0){const g=new THREE.TorusGeometry(r,thickness,6,arc===Math.PI?14:22,arc);if(rotateY)g.rotateY(rotateY);g.translate(u,y,v);emit(g,color);}
  function collide(u,v,r,label){const q=point(u,v);circles.push({x:q[0],z:q[1],r,kind:'pocket-'+label});}
  if(kind==='bike-rack'){
   // Two inverted-U hoops with rounded crowns and bolted base plates.
   // Local occupied envelope is2.5m alongX by1.6m alongZ.
   for(const u of[-.48,.48]){
    for(const v of[-.38,.38]){tube([u,.06,v],[u,.69,v],.035,METAL);block(u,.045,v,.17,.035,.18,METAL);cylinder(u+.045,.069,v,.014,.014,.012,RIM,6);}
    torus(u,.69,0,.38,.035,METAL,Math.PI,Math.PI/2);
   }
   function bike(v,color,reverse=false){
    const dir=reverse?-1:1,at=(u,y,d=0)=>[u*dir,y,v+d];
    for(const u of[-.61,.61]){
     torus(u*dir,.335,v,.305,.032,RUBBER);torus(u*dir,.335,v,.268,.012,RIM);
     for(let k=0;k<8;k++){const a=k*Math.PI/4;tube(at(u,.335),at(u+Math.cos(a)*.265,.335+Math.sin(a)*.265),.0065,RIM,5);}
     tube(at(u,.335,-.055),at(u,.335,.055),.033,METAL,8);
    }
    const rear=at(-.61,.335),crank=at(-.08,.39),seat=at(-.28,.86),headTop=at(.39,.9),headBottom=at(.32,.64),front=at(.61,.335);
    for(const[a,b]of[[rear,crank],[crank,seat],[seat,rear],[seat,headTop],[headTop,headBottom],[headBottom,crank]])tube(a,b,.024,color);
    for(const dz of[-.035,.035]){tube([headBottom[0],headBottom[1],v+dz],[front[0],front[1],v+dz],.017,color);tube([rear[0],rear[1],v+dz],[seat[0],seat[1],v+dz],.014,color);}
    tube(seat,at(-.3,.94),.019,RIM);block(-.31*dir,.97,v,.26,.055,.16,RUBBER);
    tube(headTop,at(.36,1.02),.019,RIM);tube(at(.36,1.02,-.17),at(.36,1.02,.17),.018,RIM);
    for(const dz of[-.17,.17])tube(at(.36,1.02,dz),at(.31,1.04,dz),.023,RUBBER);
    // Small chain ring, crank arms and staggered pedals make the bicycle read
    // as a parked object rather than two floating decorative wheels.
    torus(-.08*dir,.39,v+.047,.085,.012,METAL);tube(at(-.08,.39,.065),at(.035,.32,.065),.013,RIM);tube(at(-.08,.39,-.065),at(-.195,.46,-.065),.013,RIM);
    block(.035*dir,.32,v+.105,.11,.035,.10,RUBBER);block(-.195*dir,.46,v-.105,.11,.035,.10,RUBBER);
    tube(at(-.08,.35,.055),at(-.61,.305,.055),.009,METAL,5);
    tube(at(-.25,.41,-.035),at(-.37,.035,-.13),.014,METAL,6);
    // Tiny original rear reflector; no manufacturer marks or copied assets.
    block(-.45*dir,.89,v,.035,.06,.10,'#9b5a4b');
   }
   bike(-.43,'#985d53');bike(.43,'#557e77',true);
   // Compact continuous collision coverage, leaving the surrounding paving
   // available. Every radius stays inside the2.5x1.6 occupied rack envelope.
   for(const u of[-.68,-.23,.23,.68])collide(u,0,.56,'bike-rack');
   stats.racks++;stats.parkedBikes+=2;
  }else if(kind==='bins'){
   for(const[u,color]of[[-.33,'#505c53'],[.33,'#5c7c78']]){
    cylinder(u,.39,0,.25,.235,.71,color,18);cylinder(u,.055,0,.25,.25,.075,METAL,18);cylinder(u,.77,0,.275,.275,.08,METAL,20);
    // Front-facing dark slot and restrained cream pictograms remain readable
    // at walking distance without textures, labels or web dependencies.
    block(u,.675,.237,.26,.075,.034,RUBBER);
    if(u<0){block(u,.39,.254,.14,.18,.018,'#d9ddcd');block(u,.495,.26,.18,.027,.02,'#d9ddcd');block(u,.523,.26,.07,.025,.02,'#d9ddcd');for(const dx of[-.035,.035])block(u+dx,.39,.267,.012,.125,.009,color);}
    else{
     for(let k=0;k<3;k++){const a=k*Math.PI*2/3,center=[u+Math.sin(a)*.085,.41+Math.cos(a)*.085,.257],end=[u+Math.sin(a+.8)*.085,.41+Math.cos(a+.8)*.085,.257];tube(center,end,.015,'#d9ddcd',5);const shape=new THREE.Shape([new THREE.Vector2(-.028,-.025),new THREE.Vector2(.028,-.025),new THREE.Vector2(0,.033)]),g=new THREE.ShapeGeometry(shape);g.rotateZ(-a-.8);g.translate(...end);emit(g,'#d9ddcd');}
    }
    collide(u,0,.285,'bin');
   }
   stats.bins+=2;
  }else if(kind==='bench'){
   for(const u of[-.79,.79]){
    for(const v of[-.24,.24]){block(u,.23,v,.065,.42,.065,METAL);block(u,.035,v,.15,.035,.13,METAL);}
    block(u,.39,0,.07,.07,.62,METAL);tube([u,.34,-.24],[u,.99,-.32],.027,METAL);
    // Understated armrests and back frame connect the timber slats.
    tube([u,.44,.23],[u,.68,.2],.025,METAL);tube([u,.68,.2],[u,.70,-.25],.027,METAL);
   }
   for(let j=0;j<4;j++)block(0,.47,-.245+j*.16,2.16,.065,.135,['#a18a68','#a88e6c','#9d8262','#a68a65'][j]);
   for(let j=0;j<3;j++){const y=.7+j*.145,g=new THREE.BoxGeometry(2.16,.12,.052);g.rotateX(-.12);g.translate(0,y,-.27-(y-.47)*.12);emit(g,['#aa906d','#9f8667','#a58b69'][j]);}
   for(const u of[-.78,-.39,0,.39,.78])collide(u,-.015,.315,'bench');
   stats.benches++;
  }
 }
 return stats;
}
