// Reference-informed exterior studies, not survey-derived elevations. Source
// footprints remain untouched; all heights, glazing and roof slopes are estimates.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
import {roofFacetGeometry} from './college-landmarks.js';

export const ROUTE_STUDIES={441863926:'Academic Building West',441863927:'Academic Building East',251382381:'Zimmerli Art Museum'};
const ring=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p;
function clip(p,axis,value,positive){const out=[];for(let i=0;i<p.length;i++){
 const a=p[i],b=p[(i+1)%p.length],da=a[0]*axis[0]+a[1]*axis[1]-value,db=b[0]*axis[0]+b[1]*axis[1]-value;
 const ia=positive?da>=-1e-7:da<=1e-7,ib=positive?db>=-1e-7:db<=1e-7;
 if(ia)out.push(a);if(ia!==ib){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
}return out;}
export function academicRoof(points,eave=19.6,rise=5.4){
 const p=ring(points),segments=p.map((a,i)=>{const b=p[(i+1)%p.length],d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d);return {d,l};}),long=segments.reduce((a,b)=>a.l>b.l?a:b);
 const across=[-long.d[1]/long.l,long.d[0]/long.l],values=p.map(q=>q[0]*across[0]+q[1]*across[1]),min=Math.min(...values),max=Math.max(...values),mid=(min+max)/2;
 const y=q=>eave+rise*(1-Math.abs((q[0]*across[0]+q[1]*across[1]-mid)/((max-min)/2)));
 const facets=[false,true].map(positive=>({kind:'slope',points:clip(p,across,mid,positive).map(q=>[q[0],y(q),q[1]])}));
 // Split each perimeter face at the ridge before triangulation. Collinear OSM
 // points stay in the exact footprint; the two wings never bridge their gap.
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],va=a[0]*across[0]+a[1]*across[1]-mid,vb=b[0]*across[0]+b[1]*across[1]-mid;
  const chain=[a];if(va*vb<0){const t=va/(va-vb);chain.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}chain.push(b);
  for(let j=0;j<chain.length-1;j++){
   const q=chain[j],r=chain[j+1],yq=y(q),yr=y(r);
   if(Math.max(yq,yr)<eave+.01)continue;
   for(const triangle of [[[q[0],eave,q[1]],[r[0],eave,r[1]],[r[0],yr,r[1]]],[[q[0],eave,q[1]],[r[0],yr,r[1]],[q[0],yq,q[1]]]]){const [a,b,c]=triangle,area=new THREE.Vector3().subVectors(new THREE.Vector3(...b),new THREE.Vector3(...a)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...c),new THREE.Vector3(...a))).length();if(area>1e-7)facets.push({kind:'gable',points:triangle});}
  }
 }
 return facets;
}
// The source records ground outlines, not separate roof volumes. These internal
// subdivisions are interpreted from the inspected architect/DEVCO wide views.
export function academicMassing(points,id){
 const p=ring(points),frontA=p[3],frontB=p[4],sideA=p[2],sideB=p[3];
 const inwardCut=(poly,a,b,setback)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),axis=[-dz/len,dx/len];
  const center=p.reduce((v,q)=>[v[0]+q[0]/p.length,v[1]+q[1]/p.length],[0,0]);
  if((center[0]-a[0])*axis[0]+(center[1]-a[1])*axis[1]<0){axis[0]*=-1;axis[1]*=-1;}
  return clip(poly,axis,a[0]*axis[0]+a[1]*axis[1]+setback,true);
 };
 const upper=inwardCut(inwardCut(p,frontA,frontB,4.2),sideA,sideB,id===441863926?4.2:3.4);
 return {lower:p,upper,lowerTop:16.15,eave:20.1,rise:5.1};
}
export function createAcademicLandmarks(api){
 const {box,polygon,add,sign}=api,{edge}=createLandmarks(api);
 function glazing(e,u,y,w,h,{pale=false,offset=.15,mullions=1}={}){
  const trim=pale?'@campusMetal':'#435250';
  e.block(u,y,w+.18,h+.18,.12,'#394541',offset);
  e.block(u,y,w,h,.07,'@campusGlass',offset+.08);
  for(const s of [-1,1]){e.block(u+s*w/2,y,.09,h+.22,.25,trim,offset+.17);e.block(u,y+s*h/2,w+.22,.09,.25,trim,offset+.17);}
  for(let i=1;i<=mullions;i++)e.block(u-w/2+i*w/(mullions+1),y,.065,h,.18,trim,offset+.18);
  e.block(u,y-h*.18,w,.07,.19,trim,offset+.18);
 }
 function academic(b){
  const p=ring(b.points),m=academicMassing(p,b.id);
  const drop=Math.max(0,Number.isFinite(b.academicLowerLevelDrop)?b.academicLowerLevelDrop:0),low=.06-drop;
  const stone='@campusLimestone',metal='@campusMetal',brick='@campusBrickWarm';
  // Preserve the complete ground footprint. The pale projecting lower volumes
  // now have their own flat roofs; the brick gables rise behind, not on their edge.
  polygon(p,low,m.lowerTop-low,brick);polygon(p,m.lowerTop,0,'#666f69');
  polygon(m.upper,m.lowerTop,m.eave-m.lowerTop,brick);
  for(const f of academicRoof(m.upper,m.eave,m.rise))add(roofFacetGeometry(f),f.kind==='gable'?brick:'@campusSlate');
  const front=edge(p,3),passage=edge(p,2),bayWidth=5.15;
  for(let i=0;i<p.length;i++){
   const e=edge(p,i);if(e.length<3)continue;
   const isPassage=i===2,isFront=i===3,featured=isPassage||isFront;
   if(featured)e.block(e.length/2,(low+m.lowerTop)/2,e.length,m.lowerTop-low,.14,stone,.12);
   e.block(e.length/2,low+.35,e.length,.7,.18,'#a29d8b',.15);
   e.block(e.length/2,m.lowerTop-.05,e.length+.12,.23,.42,metal,.18);
   const count=Math.max(1,Math.floor(e.length/(featured?4.8:5.6))),wide=e.length/count;
   for(let k=0;k<count;k++){
    const u=(k+.5)*wide;
    // The glass entrance occupies the inner corner on two adjoining faces.
    if((isFront&&u<bayWidth+.45)||(isPassage&&u>e.length-bayWidth-.45))continue;
    const w=Math.max(.8,wide-(featured?1.45:2.1));
    if(drop>.1)glazing(e,u,low+2.0,wide-.8,3.65,{pale:true,mullions:2,offset:.24});
    for(const [y,wh] of [[2.45,4.1],[7.7,4.6],[12.95,4.6]]){
     glazing(e,u,y,w,wh,{pale:true,mullions:featured?1:2,offset:.24});
     if(featured)for(const side of [-1,1])e.block(u+side*(w/2+.1),y,.12,wh+.28,.42,metal,.29);
    }
    if(featured){
     // Continuous stone piers and a restrained seam rhythm bind three floors
     // together; thin metal spandrels keep the glazing vertically legible.
     for(const y of [4.82,10.12])e.block(u,y,w,.36,.22,metal,.23);
    }
   }
   if(featured)for(let y=1.1;y<m.lowerTop-.4;y+=1.1){
    // Fine horizontal joints are localized to the pale piers rather than a
    // second oversized brick grid across every surface.
    for(let k=0;k<=count;k++){
     const u=k*wide;if(u<.2||u>e.length-.2)continue;
     if((isFront&&u<bayWidth+.4)||(isPassage&&u>e.length-bayWidth-.4))continue;
     e.block(u,y,Math.min(.72,wide*.18),.018,.018,'#c1bda7',.21);
    }
   }
  }
  // Actual upper-wall edges follow the setback polygon, including the front
  // gable and passage-side brick bar. No windows float over the lower roof.
  for(let i=0;i<m.upper.length;i++){
   const e=edge(m.upper,i);if(e.length<2)continue;
   e.block(e.length/2,m.eave-.04,e.length+.12,.2,.3,stone,.16);
   const count=Math.max(1,Math.floor(e.length/4.8)),wide=e.length/count;
   for(let k=0;k<count;k++){
    const u=(k+.5)*wide,w=Math.min(3.05,wide-1.1);
    glazing(e,u,18.05,w,2.6,{pale:true,offset:.17,mullions:2});
    e.block(u,19.49,w+.3,.18,.24,stone,.18);
   }
  }
  // Localized silver-framed circulation bay at the passage/street junction.
  // Source outlines do not resolve the glazing recess; shallow facade relief
  // leaves the mapped exterior circulation and building collision unchanged.
  const bayTop=16.75;
  for(const [e,u] of [[front,bayWidth/2],[passage,passage.length-bayWidth/2]]){
   e.block(u,(low+bayTop)/2,bayWidth+.28,bayTop-low,.48,metal,.32);
   const bottom=low+.18,levels=drop>.5?5:4,step=(bayTop-bottom-.55)/levels;
   for(let k=0;k<levels;k++){
    const y=bottom+(k+.5)*step;
    glazing(e,u,y,bayWidth-.48,step-.2,{pale:true,offset:.64,mullions:3});
   }
   e.block(u,bayTop,bayWidth+.5,.24,.76,metal,.44);
   for(const side of [-1,1])e.block(u+side*bayWidth/2,(low+bayTop)/2,.16,bayTop-low,.68,'#adb5ac',.46);
  }
  const doorBase=low+.08,u=bayWidth/2;
  glazing(front,u,doorBase+1.6,3.25,3.1,{pale:true,offset:.78,mullions:3});
  front.block(u,doorBase+3.38,4.5,.16,1.15,metal,.91);
  for(const d of [-.18,.18])front.block(u+d,doorBase+1.55,.035,.65,.08,'#d6d3be',1.0);
  // No invented large facade plaque: the destination UI supplies identification.
  b.academicStudy={lowerTop:m.lowerTop,upperEave:m.eave,roofHeight:m.eave+m.rise,
   upperPoints:m.upper,sourceId:b.id,accuracy:'Source ground outline; photo-informed volume subdivision, setback distances and facade dimensions are estimates.'};
 }
 function museum(b){
  const p=ring(b.points),h=8.6;polygon(p,.1,h,'@campusRedstone');polygon(p,h+.1,0,'@campusSlate');
  for(let i=0;i<p.length;i++){
   const e=edge(p,i);if(e.length<2)continue;
   e.block(e.length/2,h-.05,e.length,.2,.27,'#a5917a',.13);
   e.block(e.length/2,.35,e.length,.55,.15,'@campusBrownstone',.08);
   // Sparse high windows on side/service elevations; the Hamilton facade
   // remains largely solid masonry, as shown in the Rutgers exterior photo.
   if(i<14&&e.length>12)for(let u=3;u<e.length-2;u+=5.7)glazing(e,u,6.1,1.7,1.1);
  }
  // OSM main entrance node 4404640335 is source vertex 23, at the recessed
  // Hamilton-side join toward Voorhees. The old long-wall midpoint was 18.22m
  // east of it. Rutgers' terrace photograph supports this recessed placement;
  // the portal dimensions remain interpreted. Keep the long wall solid.
  const e=edge(p,22),mid=e.length,w=4.8;
  e.block(mid,3.1,w,5.6,.15,'#4b3930',.18);
  glazing(e,mid,2.25,3.6,3.7,{offset:.28,mullions:3});
  // The 5.9m fascia fits the short source recess around the entrance node.
  // Terrace stays flat: actual steps, grades and accessible ramps are unmodeled.
  for(const s of [-1,1])e.block(mid+s*(w/2+.23),3,.46,6.1,.8,'@campusRedstone',.5);
  e.block(mid,6.2,w+1.1,1.3,1.1,'@campusRedstone',.52);
  const wall=edge(p,20),q=wall.point(wall.length*.5,1.1);
  sign('ZIMMERLI ART MUSEUM',q[0],7.25,q[1],Math.min(wall.length-2,18),wall.normal,null);
 }
 return {build(b){if(!ROUTE_STUDIES[b.id])return false;if(b.id===251382381)museum(b);else academic(b);return true;}};
}
