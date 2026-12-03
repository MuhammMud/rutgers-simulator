import * as THREE from 'three';

// Static scenery only. Split one material's campus-wide instances so ordinary
// camera/shadow frustum tests can reject distant cells. No density or LOD change.
// Geometry/material remain shared; each cell owns its matrix/color buffers.
export function addSpatialInstances(parent,source,{cellSize=128}={}){
 if(!(cellSize>0&&Number.isFinite(cellSize)))throw new Error('Invalid instance cell size');
 if(!source.isInstancedMesh||source.morphTexture||Object.values(source.geometry.attributes).some(a=>a.isInstancedBufferAttribute))throw new Error('Spatial scenery expects static matrix/color instances');
 const cells=new Map(),matrix=new THREE.Matrix4(),color=new THREE.Color();
 for(let i=0;i<source.count;i++){
  source.getMatrixAt(i,matrix);
  const x=matrix.elements[12],z=matrix.elements[14];
  if(!Number.isFinite(x)||!Number.isFinite(z))throw new Error('Invalid scenery instance position');
  const key=Math.floor(x/cellSize)+','+Math.floor(z/cellSize);
  if(!cells.has(key))cells.set(key,[]);cells.get(key).push(i);
 }
 const meshes=[];
 for(const [key,indices]of cells){
  // Reuse the original for an already-local batch, avoiding a needless copy.
  const mesh=cells.size===1?source:new THREE.InstancedMesh(source.geometry,source.material,indices.length);
  if(mesh!==source){
   THREE.Object3D.prototype.copy.call(mesh,source,false);
   mesh.customDepthMaterial=source.customDepthMaterial;mesh.customDistanceMaterial=source.customDistanceMaterial;
   mesh.instanceMatrix.setUsage(source.instanceMatrix.usage);
   indices.forEach((from,to)=>{source.getMatrixAt(from,matrix);mesh.setMatrixAt(to,matrix);if(source.instanceColor){source.getColorAt(from,color);mesh.setColorAt(to,color);}});
   if(source.instanceColor)mesh.instanceColor.setUsage(source.instanceColor.usage);
  }
  mesh.name=source.name;mesh.frustumCulled=true;
  mesh.userData.spatialCell=key;mesh.userData.spatialCellSize=cellSize;
  // Bounds include each complete scaled/rotated instance, including foliage
  // extending across a cell edge. Grounding recomputes these after terrain Y.
  mesh.computeBoundingBox();mesh.computeBoundingSphere();parent.add(mesh);meshes.push(mesh);
 }
 return meshes;
}
