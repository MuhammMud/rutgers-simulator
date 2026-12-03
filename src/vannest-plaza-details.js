import * as THREE from 'three';

// Original plaza furniture inspired by the inspected Rutgers Classof1957 plaza
// photographs. Counts and exact planting positions are authored, not a survey.
// Receives the absolute world-coordinate API: do not apply a building datum.
export function addVanNestPlazaDetails(plan,{box,add,circles=[]}){
 const en=plan.entries.find(e=>e.id==='van-nest-front');
 if(!en)return {benches:0,hedgeClusters:0};
 const origin=en.at(0,0),ahead=en.at(0,1),angle=Math.atan2(ahead[0]-origin[0],ahead[1]-origin[1]);
 const metal='#303d36',pad='#a4a394';
 const height=(u,d)=>plan.heightAt(...en.at(u,d));
 function block(u,y,d,w,h,l,color=metal){const q=en.at(u,d);box(q[0],y,q[1],w,h,l,color,angle);}
 function paving(u,d){
  const corners=[[-.37,-1.06],[.37,-1.06],[.37,1.06],[-.37,1.06]].map(([du,dd])=>{const p=en.at(u+du,d+dd);return[p[0],height(u+du,d+dd)+.025,p[1]];});
  const vertices=[],uv=[];
  for(const ids of[[0,1,2],[0,2,3]]){let[a,b,c]=ids.map(i=>corners[i]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const p of[a,b,c]){vertices.push(...p);uv.push(p[0],p[2]);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,pad);
 }
 for(const side of[-1,1])for(const d of[6.3,9.4]){
  const u=side*3.2,ground=Math.max(...[-.85,.85].flatMap(dd=>[-.22,.22].map(du=>height(u+du,d+dd)))),seat=ground+.49;
  paving(u,d);
  // Four feet meet the sampled slope while the seat remains level.
  for(const du of[-.21,.21])for(const dd of[-.72,.72]){
   const base=height(u+du,d+dd)+.035,top=seat-.07;
   block(u+du,(top+base)/2,d+dd,.065,Math.max(.06,top-base),.065);
   block(u+du,base+.025,d+dd,.13,.05,.13);
  }
  // Closely spaced metal seat and back slats, without a timber substitution.
  for(let k=0;k<19;k++){
   const dd=-.9+k*.1;
   block(u,seat,d+dd,.57,.045,.055);
   block(u+side*.27,seat+.30,d+dd,.045,.57,.055);
  }
  for(const du of[-.21,.21])block(u+du,seat-.075,d,.055,.075,1.93);
  block(u+side*.285,seat+.61,d,.065,.065,1.99);
  for(const dd of[-.91,.91]){
   block(u+side*.25,seat+.3,d+dd,.065,.66,.065);
   block(u,seat+.24,d+dd,.62,.065,.075);
   block(u-side*.26,seat+.12,d+dd,.06,.25,.06);
  }
  // A narrow line of small proxies follows the bench footprint. No broad disk
  // intrudes into the central approach or the upper returning ramp.
  for(let k=0;k<5;k++){const q=en.at(u,d-.8+k*.4);circles.push({x:q[0],z:q[1],r:.32,kind:'van-nest-bench'});}
 }
 let hedgeClusters=0;
 for(const side of[-1,1])for(let k=0;k<5;k++){
  const u=side*(4.2+(k%2)*.13),d=6+k*1.19,base=height(u,d);
  for(let part=0;part<3;part++){
   const q=en.at(u+(part-1)*.23,d+(part%2-.5)*.28),g=new THREE.SphereGeometry(1,9,6);
   g.scale(.43+(k%3)*.04,.38+(part%2)*.07,.52+(k%2)*.06);
   g.rotateY(angle+(k+part)*.4);g.translate(q[0],base+.39+(part%2)*.05,q[1]);
   add(g,['#4f7049','#5e7b4b','#456642'][(k+part)%3]);
  }
  hedgeClusters++;
 }
 return {benches:4,hedgeClusters,accuracy:'Photo-informed plaza furniture and authored planting locations.'};
}
