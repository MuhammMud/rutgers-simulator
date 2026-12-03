// Camera-relative navigation without requiring simultaneous keyboard + trackpad.
export const NAVIGATION_MODES=['keyboard','drag','mouse'];
export const MODE_LABELS={keyboard:'Laptop keys',drag:'Drag to look',mouse:'Mouse capture'};
export const MAX_PITCH=1.15;
export function validMode(mode){return NAVIGATION_MODES.includes(mode)?mode:'keyboard';}
export function lookInput(view,keys,dt,mode='keyboard'){
 const turn=mode==='keyboard'?Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')):0;
 const tilt=Number(keys.has('KeyR')||keys.has('PageUp'))-Number(keys.has('PageDown'));
 return {yaw:view.yaw+turn*1.5*dt,pitch:keys.has('Digit0')?0:Math.max(-MAX_PITCH,Math.min(MAX_PITCH,view.pitch+tilt*.9*dt))};
}
export function walkInput(keys,yaw,mode='keyboard'){
 const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
 const left=keys.has('KeyA')||(mode!=='keyboard'&&keys.has('ArrowLeft'));
 const right=keys.has('KeyD')||(mode!=='keyboard'&&keys.has('ArrowRight'));
 const side=Number(right)-Number(left),length=Math.hypot(forward,side)||1,f=forward/length,r=side/length;
 return {x:-Math.sin(yaw)*f+Math.cos(yaw)*r,z:-Math.cos(yaw)*f-Math.sin(yaw)*r};
}
export const WALK_KEYS=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyR','PageUp','PageDown','Digit0','ShiftLeft','ShiftRight']);
