// A short optional discovery walk through existing source-aligned paths.
// These are authored viewpoints, not new mapped landmarks or compressed metres.
export const WALK_PATH=[{x:33,z:-74},{x:66.14,z:-91.55},{x:52,z:-120},{x:41.74,z:-137.58},{x:35,z:-135}];
export const CAMPUS_ARRIVAL={name:'Scott → Voorhees Mall',...WALK_PATH[0],yaw:Math.atan2(33-66.14,-74+91.55),pitch:.055};
export const WALK_STOPS=[
 {id:'murray',name:'Murray Hall',point:1,radius:4.2,target:[87,-110],pitch:.14,lead:'Follow the path toward the columned entrance.',detail:'Look for the pale entrance columns and the small cupola above the brick facade.'},
 {id:'rest',name:'A pause under the trees',point:2,radius:4.2,target:[57,-116],pitch:-.04,lead:'Follow the path beside Murray to the benches.',detail:'A place to pause between classes. The path continues toward Milledoler Hall.'},
 {id:'milledoler',name:'Milledoler Hall',point:4,radius:4.2,target:[61,-148],pitch:.12,lead:'Keep to the path, then follow its left bend.',detail:'Round-headed lower windows and a red entrance mark this end of the walk.'}
];
export function createCampusWalk(enabled=true){return {enabled,stage:0,waypoint:1,discovered:[],lastDiscovery:null};}
export function advanceCampusWalk(walk,position){
 if(!walk.enabled||walk.stage>=WALK_STOPS.length)return null;
 const stop=WALK_STOPS[walk.stage],p=WALK_PATH[stop.point];
 if(Math.hypot(position.x-p.x,position.z-p.z)<=stop.radius){
  walk.discovered.push(stop.id);walk.lastDiscovery=stop.id;walk.stage++;walk.waypoint=Math.min(stop.point+1,WALK_PATH.length-1);return stop;
 }
 while(walk.waypoint<stop.point&&Math.hypot(position.x-WALK_PATH[walk.waypoint].x,position.z-WALK_PATH[walk.waypoint].z)<3.5)walk.waypoint++;
 return null;
}
export function campusWalkGuidance(walk,position,yaw){
 if(!walk.enabled)return null;
 const stop=WALK_STOPS[walk.stage];if(!stop)return {complete:true,name:'You’ve found your way through the Mall.',distance:0};
 const waypoint=WALK_PATH[Math.min(walk.waypoint,stop.point)];
 let distance=Math.hypot(waypoint.x-position.x,waypoint.z-position.z);
 for(let i=walk.waypoint;i<stop.point;i++)distance+=Math.hypot(WALK_PATH[i+1].x-WALK_PATH[i].x,WALK_PATH[i+1].z-WALK_PATH[i].z);
 const heading=Math.atan2(position.x-waypoint.x,position.z-waypoint.z),turn=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw));
 return {complete:false,stop,waypoint,distance,turn};
}
