// Original small-scale roof construction cues. Slope topology remains supplied
// by each landmark's reference-informed roof plan; no footprint is inferred.
import * as THREE from 'three';
const pointKey=p=>p.map(n=>n.toFixed(4)).join(',');
const edgeKey=(a,b)=>[pointKey(a),pointKey(b)].sort().join('|');
export function planRoofFinish(facets){
 const slopes=facets.filter(f=>f.kind==='slope'),edges=new Map();
 for(const f of slopes){
  const ps=f.points.map(p=>new THREE.Vector3(...p));
  let normal=null,bestArea=0;
  const verticalSpan=Math.max(...ps.map(p=>p.y))-Math.min(...ps.map(p=>p.y));
  // A notched source perimeter may begin with three level eave vertices. Use
  // the largest nonlevel triangle so those vertices do not imply a flat roof.
  for(let i=1;i<ps.length-1;i++){const n=ps[i].clone().sub(ps[0]).cross(ps[i+1].clone().sub(ps[0])),area=n.lengthSq(),pitched=Math.abs(ps[i].y-ps[0].y)+Math.abs(ps[i+1].y-ps[0].y)>.01;if(area>bestArea&&(verticalSpan<.1||pitched)){normal=n.normalize();bestArea=area;}}
  if(!normal)continue;if(normal.y<0)normal.negate();
  for(let i=0;i<ps.length;i++){
   const a=f.points[i],b=f.points[(i+1)%ps.length],key=edgeKey(a,b);
   const record=edges.get(key)||{a,b,normals:[]};record.normals.push(normal.clone());edges.set(key,record);
  }

 }
 const caps=[];
 for(const {a,b,normals}of edges.values()){
  const shared=normals.length===2&&normals[0].dot(normals[1])<.999;
  const level=Math.abs(a[1]-b[1])<.001;
  if(shared)caps.push({a,b,kind:level?'ridge':'hip'});
  else if(normals.length===1&&level)caps.push({a,b,kind:'eave'});
 }
 return {caps};
}
export function addRoofFinish({add},facets){
 const plan=planRoofFinish(facets);
 // Slate laps are rendered once in the slope-aligned material. Separate
 // repeating geometry would interfere with its finer rows at walking distance.
 for(const line of plan.caps){
  const a=new THREE.Vector3(...line.a),b=new THREE.Vector3(...line.b),delta=b.clone().sub(a),length=delta.length();if(length<.01)continue;
  const radius=line.kind==='ridge'?.085:line.kind==='hip'?.055:.045;
  const g=new THREE.CylinderGeometry(radius,radius,length,8,1,false);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));
  const midpoint=a.add(b).multiplyScalar(.5);midpoint.y+=radius*.24;g.translate(...midpoint.toArray());
  add(g,line.kind==='eave'?'#3e4947':'@campusSlate');
 }
 return plan;
}
