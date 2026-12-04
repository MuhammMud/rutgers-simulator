import * as THREE from 'three';

// Original geometry remains in local campus metres. Only vertical support is
// changed: buildings use one rigid foundation, ground skins follow the DEM.
export function drapeGeometry(input,heightAt,{spacing=2,maxDepth=14}={}){
 let g=input.index?input.toNonIndexed():input;
 if(g!==input)input.dispose();
 const names=Object.keys(g.attributes).filter(n=>n!=='normal'),attributes=names.map(n=>g.attributes[n]),out=names.map(()=>[]),p=g.attributes.position;
 const vertex=i=>attributes.map(a=>Array.from({length:a.itemSize},(_,k)=>a.array[i*a.itemSize+k]));
 const pi=names.indexOf('position');
 const midpoint=(a,b)=>a.map((v,j)=>v.map((n,k)=>(n+b[j][k])/2));
 const emit=(a,b,c,depth)=>{
  const v=[a,b,c],lens=v.map((a,i)=>{const b=v[(i+1)%3];return Math.hypot(a[pi][0]-b[pi][0],a[pi][2]-b[pi][2]);});
  const edge=lens.indexOf(Math.max(...lens));
  if(lens[edge]>spacing&&depth<maxDepth){const next=(edge+1)%3,last=(edge+2)%3,m=midpoint(v[edge],v[next]);emit(v[edge],m,v[last],depth+1);emit(m,v[next],v[last],depth+1);return;}
  for(const a of v)for(let j=0;j<names.length;j++){const values=a[j];if(j===pi)out[j].push(values[0],values[1]+heightAt(values[0],values[2]),values[2]);else out[j].push(...values);}
 };
 for(let i=0;i<p.count;i+=3)emit(vertex(i),vertex(i+1),vertex(i+2),0);
 const result=new THREE.BufferGeometry();names.forEach((n,j)=>result.setAttribute(n,new THREE.Float32BufferAttribute(out[j],attributes[j].itemSize)));result.computeVertexNormals();result.userData.grounded=true;g.dispose();return result;
}

export function createGrounding(heightAt){
 let frame=null;
 const scoped=(next,fn)=>{const previous=frame;frame=next;try{return fn();}finally{frame=previous;}};
 const offsetAt=(x,z)=>frame==='absolute'?0:typeof frame==='number'?frame:heightAt(x,z);
 const geometry=(g,{surface=false}={})=>{
  if(g.userData.grounded)return g;
  if(frame==='absolute'){g.userData.grounded=true;return g;}
  g.computeBoundingBox();const b=g.boundingBox;
  if(typeof frame==='number'){g.translate(0,frame,0);g.userData.grounded=true;return g;}
  if(surface||b.max.y<.32&&b.min.y>-.5){
   const extent=Math.max(b.max.x-b.min.x,b.max.z-b.min.z);
   if(extent<=2.1){const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+heightAt(p.getX(i),p.getZ(i)));g.computeVertexNormals();g.userData.grounded=true;return g;}
   return drapeGeometry(g,heightAt,{spacing:extent>250?12:extent>60?4:2});
  }
  g.translate(0,heightAt((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2),0);g.userData.grounded=true;return g;
 };
 function object(root){
  if(root.userData.grounded)return;
  if(root.isInstancedMesh){
   const m=new THREE.Matrix4();
   for(let i=0;i<root.count;i++){root.getMatrixAt(i,m);m.elements[13]+=heightAt(m.elements[12]+root.position.x,m.elements[14]+root.position.z);root.setMatrixAt(i,m);}
   root.instanceMatrix.needsUpdate=true;root.computeBoundingBox();root.computeBoundingSphere();root.userData.grounded=true;
  }else if(root.isMesh){
   if(root.geometry.userData.grounded){root.userData.grounded=true;return;}
   // Direct scene ground overlays use world-coordinate vertices; small positioned
   // meshes (signs) are anchored by their transform instead.
   if(root.position.lengthSq()>1e-8){root.position.y+=heightAt(root.position.x,root.position.z);}
   else root.geometry=geometry(root.geometry);
   root.userData.grounded=true;
  }
  for(const child of root.children)object(child);
 }
 return {scoped,offsetAt,geometry,object,currentFrame:()=>frame};
}

export function createTerrainTiles(bounds,heightAt,add,{spacing=2,tileSize=128}={}){
 let count=0;
 for(let x=bounds.minX;x<bounds.maxX-.01;x+=tileSize)for(let z=bounds.minZ;z<bounds.maxZ-.01;z+=tileSize){
  const w=Math.min(tileSize,bounds.maxX-x),d=Math.min(tileSize,bounds.maxZ-z),nx=Math.ceil(w/spacing),nz=Math.ceil(d/spacing);
  const g=new THREE.PlaneGeometry(w,d,nx,nz);g.rotateX(-Math.PI/2);g.translate(x+w/2,0,z+d/2);
  const p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){const px=p.getX(i),pz=p.getZ(i);p.setY(i,heightAt(px,pz)-.03);uv.setXY(i,px,pz);}
  g.computeVertexNormals();g.userData.grounded=true;add(g,'@grass');count++;
 }
 return count;
}
