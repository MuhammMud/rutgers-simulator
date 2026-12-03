import {streetWidth} from './city-streets.js';
import {isUnderground} from './map-semantics.js';

// Authored furniture positions, not a survey. Match world.strip's rectangular
// surface, including its 0.15 * width extension at EACH segment end.
export function streetStripDistance(x,z,a,b,width){
 const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
 if(length<=.01)return Infinity;
 const tx=dx/length,tz=dz/length,px=x-(a[0]+b[0])/2,pz=z-(a[1]+b[1])/2;
 const along=Math.abs(px*tx+pz*tz)-(length+width*.3)/2;
 const across=Math.abs(-px*tz+pz*tx)-width/2;
 return Math.hypot(Math.max(0,along),Math.max(0,across))+Math.min(0,Math.max(along,across));
}

export function planAvenueBanners({roads,paths=[],ways=[],blockedAt=()=>false,maxCount=38}){
 const radius=.22,curbOffset=.5,sidewalkWidth=2;
 const segments=(list,widthFor)=>list.flatMap(w=>w.points.slice(1).map((b,i)=>({a:w.points[i],b,width:widthFor(w),way:w})));
 const roadSegments=segments(roads,streetWidth);
 const crossingSegments=segments(paths,w=>w.tags.highway==='pedestrian'?4:2.4);
 const driveSegments=segments(ways.filter(w=>w.tags.highway==='service'&&!isUnderground(w)),()=>4);
 const lamps=[];
 for(const way of roads.filter(w=>w.tags.name==='College Avenue'))for(let i=1;i<way.points.length;i++){
  const a=way.points[i-1],b=way.points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),width=streetWidth(way);
  if(length<8)continue;
  for(let along=Math.min(12,length/2);along<length-3&&lamps.length<maxCount;along+=34){
   const preferred=lamps.length%2?1:-1;
   for(const side of [preferred,-preferred]){
    const offset=width/2+curbOffset,x=a[0]+dx*along/length-dz/length*side*offset,z=a[1]+dz*along/length+dx/length*side*offset;
    // A complete base stays on this sidewalk, away from every intersecting
    // asphalt strip. Keep mapped pedestrian/drive entrances unobstructed.
    if(roadSegments.some(s=>streetStripDistance(x,z,s.a,s.b,s.width)<radius+.1)||crossingSegments.some(s=>streetStripDistance(x,z,s.a,s.b,s.width)<radius+.12)||driveSegments.some(s=>streetStripDistance(x,z,s.a,s.b,s.width)<radius+.25)||blockedAt(x,z,radius)||lamps.some(p=>Math.hypot(x-p.x,z-p.z)<22))continue;
    lamps.push({x,z,rotation:Math.atan2(dx,dz)+(side<0?Math.PI:0),sourceRoadId:way.id,sourceSegment:i-1,curbOffset,sidewalkClearWidth:sidewalkWidth-curbOffset-radius,source:'Authored curb-side placement on rendered OSM-aligned sidewalk'});
    break;
   }
  }
 }
 return lamps;
}
