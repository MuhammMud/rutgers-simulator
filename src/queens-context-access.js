import {planQueensContext} from './queens-context.js';
import {createLandmarks} from './landmarks.js';

// Entrance axes follow mapped porch joins. Heights and widths are interpreted
// from inspected photographs; the campus PDF establishes adjacency, not levels.
export function queensContextAccess(b){
 const model=planQueensContext(b);if(!model)return null;
 const points=model.frame||model.volumes[0].points,e=createLandmarks({}).edge(points,model.frontIndex);
 let u=e.length/2;
 if(model.kind!=='schanck'){
  const joins=model.kind==='geology'?[1,6]:[4,8],a=model.sourceOutline[joins[0]],c=model.sourceOutline[joins[1]],q=[(a[0]+c[0])/2,(a[1]+c[1])/2],o=points[model.frontIndex];
  u=(q[0]-o[0])*Math.sin(e.angle)+(q[1]-o[1])*Math.cos(e.angle);
 }
 const anchor=e.point(u,model.kind==='geology'?5.3:.3);
 return {model,points,edge:model.frontIndex,u,anchor,front:e,
  collisionPolys:model.volumes.map(v=>v.points)};
}
