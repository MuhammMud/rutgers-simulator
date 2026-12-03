// Accessible arcade travel: the same navigation and collision rules in both modes.
// This is a faster exploration option, not simulated bicycle physics or routing.
export const TRAVEL_MODES=['walk','bike'];
export const TRAVEL_SPEEDS={walk:{normal:3.5,fast:7},bike:{normal:9,fast:12}};
export function validTravelMode(mode){return TRAVEL_MODES.includes(mode)?mode:'walk';}
export function updateTravelVelocity(velocity,direction,dt,{mode='walk',fast=false,brake=false}={}){
 mode=validTravelMode(mode);dt=Math.max(0,Math.min(Number.isFinite(dt)?dt:0,.05));
 const magnitude=Math.hypot(direction.x,direction.z),normalizer=Math.max(1,magnitude),speed=TRAVEL_SPEEDS[mode][fast?'fast':'normal'];
 const target=brake&&mode==='bike'?{x:0,z:0}:{x:direction.x/normalizer*speed,z:direction.z/normalizer*speed};
 if(mode==='walk'){
  const t=1-Math.exp(-12*dt);velocity.x+=(target.x-velocity.x)*t;velocity.z+=(target.z-velocity.z)*t;
 }else{
  const dx=target.x-velocity.x,dz=target.z-velocity.z,distance=Math.hypot(dx,dz);
  const slowing=brake||magnitude<.001||target.x*velocity.x+target.z*velocity.z<0;
  const step=Math.min(distance,(brake?22:slowing?12:8)*dt),t=distance?step/distance:0;
  velocity.x+=dx*t;velocity.z+=dz*t;
 }
 if(Math.hypot(velocity.x,velocity.z)<.002){velocity.x=0;velocity.z=0;}
 return velocity;
}
