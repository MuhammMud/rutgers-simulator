import {createLandmarks} from './landmarks.js';

// Original café storefront study within source building 251382259. Rutgers and
// Panera confirm the tenant/address; the NJ campus photo shows its glazed,
// pale-roofed southern pavilion. Opening/sign dimensions remain interpreted.
export const PANERA_FACADE_EDGES=[55,59,61];
export function isPaneraFacade(a,c,source){
 return PANERA_FACADE_EDGES.some(i=>Math.hypot(a[0]-source[i][0],a[1]-source[i][1])<.03&&Math.hypot(c[0]-source[i+1][0],c[1]-source[i+1][1])<.03);
}
export function addPaneraFrontage(points,api){
 const {edge}=createLandmarks(api),{sign}=api;
 const iron='#35443b',silver='#b9c0b0',band='#344d3b';
 for(const index of PANERA_FACADE_EDGES){
  const e=edge(points,index),width=e.length-.32,center=e.length/2;
  const panes=index===55?4:Math.max(3,Math.round(width/1.45)),bay=width/panes;
  e.block(center,1.77,width,2.95,.075,'#263b36',.08);
  for(let i=0;i<panes;i++){
   const u=center-width/2+(i+.5)*bay;
   e.block(u,1.77,bay-.075,2.81,.045,'@studentCenterGlass',.145);
   e.block(u,2.90,bay-.09,.24,.018,i%3===0?'#b6b69e':'#9eaa99',.18);
   e.block(u,.39,bay-.07,.14,.05,'#788b7a',.19);
  }
  for(let i=0;i<=panes;i++)e.block(center-width/2+i*bay,1.77,.065,2.97,.14,silver,.22);
  for(const y of [.30,2.53,3.24])e.block(center,y,width+.10,.075,.14,iron,.23);
  e.block(center,3.62,width+.28,.62,.19,band,.17);
  e.block(center,3.96,e.length+.13,.13,.30,'@campusLimestone',.19);
  for(const u of [.08,e.length-.08])e.block(u,1.97,.23,3.72,.26,'@campusLimestone',.16);
  if(index===55){
   // North-facing recessed entrance beside the main forecourt. Exterior-only:
   // the existing source building collision remains closed beyond the doors.
   for(const side of [-1,1]){
    const u=center+side*bay*.5;
    e.block(u,1.43,bay-.08,2.12,.035,'@studentCenterGlass',.25);
    e.block(u-side*.13,1.35,.035,.43,.11,'#d3cdb4',.34);
    e.block(u,.43,bay-.10,.22,.04,iron,.29);
   }
   const q=e.point(center,.285);
   sign('PANERA BREAD',q[0],3.62,q[1],width*.94,e.normal,null,'Georgia','#eee9d5');
  }
 }
 return {buildingId:251382259,tenant:'Panera Bread',facadeEdges:[...PANERA_FACADE_EDGES]};
}
