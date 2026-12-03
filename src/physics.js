export const ORIGIN = { lat: 40.4997, lon: -74.4477 };
export const BOUNDS = { minX: -650, maxX: 245, minZ: -720, maxZ: 255 };
export function project({lat, lon}) { return [(lon-ORIGIN.lon)*111320*Math.cos(ORIGIN.lat*Math.PI/180), -(lat-ORIGIN.lat)*111320]; }
export function inside(x,z,poly) {
  let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const [ax,az]=poly[i], [bx,bz]=poly[j];
    if((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) hit=!hit;
  }
  return hit;
}
export function segmentDistance(x,z,a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1],d=dx*dx+dz*dz;
  const t=d?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/d)):0;
  return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
}
// Footprints are immutable after world construction. Cached bounding boxes
// avoid testing every segment of distant buildings across the larger campus.
const polygonBounds=new WeakMap();
function boundsFor(p){let b=polygonBounds.get(p);if(!b){b={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity};for(const [x,z] of p){b.minX=Math.min(b.minX,x);b.maxX=Math.max(b.maxX,x);b.minZ=Math.min(b.minZ,z);b.maxZ=Math.max(b.maxZ,z);}polygonBounds.set(p,b);}return b;}
export function blocked(x,z,polys,circles=[],radius=.38) {
  if(x<BOUNDS.minX+radius||x>BOUNDS.maxX-radius||z<BOUNDS.minZ+radius||z>BOUNDS.maxZ-radius) return true;
  for(const p of polys) {
    const b=boundsFor(p);if(x<b.minX-radius||x>b.maxX+radius||z<b.minZ-radius||z>b.maxZ+radius)continue;
    if(inside(x,z,p)&&!(p.holes||[]).some(h=>inside(x,z,h))) return true;
    for(const ring of [p,...(p.holes||[])])for(let i=0;i<ring.length;i++) if(segmentDistance(x,z,ring[i],ring[(i+1)%ring.length])<radius) return true;
  }
  return circles.some(c=>Math.hypot(x-c.x,z-c.z)<radius+c.r);
}
// Terrain suitability supplements the same obstacle/bounds checks used on foot.
export function safeLanding(x,z,polys,circles=[],isSafeGround){
  return Number.isFinite(x)&&Number.isFinite(z)&&!blocked(x,z,polys,circles)&&isSafeGround?.(x,z)!==false;
}
// Exponential ground following is independent of frame rate. Discontinuous
// relocations explicitly reset; negative terrain elevations are valid.
export function followGroundHeight(current,target,dt,{reset=false,reducedMotion=false}={}){
  if(!Number.isFinite(target))return Number.isFinite(current)?current:0;
  if(reset||reducedMotion||!Number.isFinite(current))return target;
  const elapsed=Number.isFinite(dt)?Math.max(0,dt):0;
  return current+(target-current)*(-Math.expm1(-14*elapsed));
}
// Substeps smaller than the player radius prevent tunnelling at sprint speed.
export function move(position,dx,dz,polys,circles=[],canTraverse=()=>true) {
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16));
  for(let i=0;i<steps;i++) {
    if(!blocked(position.x+dx/steps,position.z,polys,circles)&&canTraverse(position.x,position.z,position.x+dx/steps,position.z)) position.x+=dx/steps;
    if(!blocked(position.x,position.z+dz/steps,polys,circles)&&canTraverse(position.x,position.z,position.x,position.z+dz/steps)) position.z+=dz/steps;
  }
  return position;
}
export function movementInput(keys,yaw) {
  let f=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
  let r=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
  const length=Math.hypot(f,r)||1; f/=length;r/=length;
  return {x:-Math.sin(yaw)*f+Math.cos(yaw)*r,z:-Math.cos(yaw)*f-Math.sin(yaw)*r};
}
