// Local experiment: approximate trace of the user's red startup-area outline.
// This is a loading policy, NOT surveyed geography or a campus boundary. Source
// buildings, streets, terrain and collision coordinates remain unchanged.
const screenshotOutline = [
 [427,377],[478,348],[506,322],[546,272],[610,250],[662,211],
 [716,250],[743,296],[768,300],[827,323],[840,350],[845,378],
 [855,395],[859,445],[882,449],[897,444],[916,450],[995,496],
 [1098,585],[1153,685],[1161,762],[1174,779],[1206,849],
 [1170,874],[1210,895],[1197,934],[1174,971],[1165,995],
 [1146,1028],[1113,1049],[1071,1057],[1022,1057],[995,1048],
 [970,1029],[956,1001],[924,973],[901,957],[865,910],[840,861],
 [818,816],[772,774],[761,739],[773,695],[737,654],[708,615],
 [684,575],[659,556],[626,558],[579,574],[564,569],[551,549],
 [530,534],[523,510],[509,495],[501,475],
];
// Screenshot map rectangle (282,54)-(1226,1082), matching the world's map bounds.
export const STARTUP_REGION = Object.freeze(screenshotOutline.map(([x,y]) =>
 Object.freeze([-650 + (x - 282) * 895 / 944, -720 + (y - 54) * 975 / 1028])));
export const STARTUP_REGION_PADDING = 8;
const EPSILON = 1e-8;
const cross = (a,b,p) => (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function onSegment(a,b,p) {
 return Math.abs(cross(a,b,p)) <= EPSILON &&
  p[0] >= Math.min(a[0],b[0])-EPSILON && p[0] <= Math.max(a[0],b[0])+EPSILON &&
  p[1] >= Math.min(a[1],b[1])-EPSILON && p[1] <= Math.max(a[1],b[1])+EPSILON;
}
function segmentsIntersect(a,b,c,d) {
 const ca=cross(a,b,c),da=cross(a,b,d),ac=cross(c,d,a),bc=cross(c,d,b);
 return ((ca > EPSILON && da < -EPSILON || ca < -EPSILON && da > EPSILON) &&
         (ac > EPSILON && bc < -EPSILON || ac < -EPSILON && bc > EPSILON)) ||
  onSegment(a,b,c)||onSegment(a,b,d)||onSegment(c,d,a)||onSegment(c,d,b);
}
export function pointInStartupRegion(x,z) {
 let inside=false;const p=[x,z];
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 for(let i=0,j=STARTUP_REGION.length-1;i<STARTUP_REGION.length;j=i++){
  const a=STARTUP_REGION[j],b=STARTUP_REGION[i];
  if(onSegment(a,b,p))return true;
  if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 }
 return inside;
}
export function intersectsStartupRegion(bounds, padding=STARTUP_REGION_PADDING) {
 // Nonspatial/global scene entries must remain available everywhere.
 if(bounds==null)return true;
 if(!['minX','maxX','minZ','maxZ'].every(k=>Number.isFinite(bounds[k])) ||
    bounds.minX>bounds.maxX || bounds.minZ>bounds.maxZ || !Number.isFinite(padding)||padding<0)
  throw new TypeError('Startup-region intersection needs finite ordered bounds and nonnegative padding');
 const minX=bounds.minX-padding,maxX=bounds.maxX+padding,minZ=bounds.minZ-padding,maxZ=bounds.maxZ+padding;
 const corners=[[minX,minZ],[maxX,minZ],[maxX,maxZ],[minX,maxZ]];
 if(corners.some(([x,z])=>pointInStartupRegion(x,z)))return true;
 if(STARTUP_REGION.some(([x,z])=>x>=minX&&x<=maxX&&z>=minZ&&z<=maxZ))return true;
 for(let i=0,j=STARTUP_REGION.length-1;i<STARTUP_REGION.length;j=i++)
  for(let edge=0;edge<4;edge++)
   if(segmentsIntersect(STARTUP_REGION[j],STARTUP_REGION[i],corners[edge],corners[(edge+1)%4]))return true;
 return false;
}
