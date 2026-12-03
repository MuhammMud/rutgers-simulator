// Local entrance surfaces supply WORLD elevations for rendering and movement.
// Terrain is a fallback, never an offset added to an already raised landing.
export function createWalkSurfaces(surfaces=[],{baseHeightAt=()=>0}={}) {
 // Tread triangles stay local: scenery grounding must not scan every staircase
 // in the campus. Keep fallback support for callers without an inverse frame.
 const cells=new Map(),fallback=[],size=8,key=(x,z)=>`${x},${z}`;
 for(const s of surfaces){
  if(!s.at){fallback.push(s);continue;}
  const p=s.vertices?s.vertices.map(v=>[v[0],v[2]]):[[s.u0,s.d0],[s.u1,s.d0],[s.u1,s.d1],[s.u0,s.d1]].map(v=>s.at(...v));
  const xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);
  for(let x=Math.floor((Math.min(...xs)-1e-6)/size);x<=Math.floor((Math.max(...xs)+1e-6)/size);x++)for(let z=Math.floor((Math.min(...zs)-1e-6)/size);z<=Math.floor((Math.max(...zs)+1e-6)/size);z++){
   const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s);
  }
 }
 const heightAt=(x,z)=>{
  let height=-Infinity;
  for(const s of [...(cells.get(key(Math.floor(x/size),Math.floor(z/size)))||[]),...fallback]){const [u,d]=s.local(x,z);if(u>=s.u0-1e-7&&u<=s.u1+1e-7&&d>=s.d0-1e-7&&d<=s.d1+1e-7)height=Math.max(height,s.height(u,d));}
  return height===-Infinity?baseHeightAt(x,z):height;
 };
 // Ordinary risers can be climbed; high platform sides cannot be stepped through
 // or dropped off. The physics solver evaluates this at every small substep.
 const canTraverse=(x0,z0,x1,z1)=>{
  const count=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/.16));let previous=heightAt(x0,z0);
  for(let i=1;i<=count;i++){
   const t=i/count,current=heightAt(x0+(x1-x0)*t,z0+(z1-z0)*t);
   if(!Number.isFinite(current)||!Number.isFinite(previous)||Math.abs(current-previous)>.23+1e-7)return false;
   previous=current;
  }
  return true;
 };
 // Teleports need standing room. Rail/building collision remains separate.
 const isSafeGround=(x,z)=>{
  const h=heightAt(x,z);if(!Number.isFinite(h))return false;
  for(let i=0;i<8;i++){const a=i*Math.PI/4,near=heightAt(x+Math.cos(a)*.45,z+Math.sin(a)*.45);if(!Number.isFinite(near)||Math.abs(near-h)>.23+1e-7)return false;}
  return true;
 };
 // Reuse the height-query index for landscaping clearance. A rotated local
 // rectangle expanded by r can reach sqrt(2)*r in either world direction.
 const exclude=(x,z,r=0)=>{
  const candidates=new Set(fallback),reach=Math.max(0,r)*Math.SQRT2+1e-6;
  for(let cx=Math.floor((x-reach)/size);cx<=Math.floor((x+reach)/size);cx++)for(let cz=Math.floor((z-reach)/size);cz<=Math.floor((z+reach)/size);cz++)for(const s of cells.get(key(cx,cz))||[])candidates.add(s);
  for(const s of candidates){const [u,d]=s.local(x,z);if(u>=s.u0-r&&u<=s.u1+r&&d>=s.d0-r&&d<=s.d1+r)return true;}
  return false;
 };
 return {surfaces,heightAt,canTraverse,isSafeGround,exclude};
}
