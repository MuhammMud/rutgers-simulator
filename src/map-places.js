// Public destinations are landmarks, not the architectural review cameras in
// world.PLACES. Keep internal links working while exposing one marker for each
// named place. The chosen coordinates are existing reviewed, walkable viewpoints.
// Ordering follows College Avenue from its Somerset/bookstore end toward the
// Gym/library. Axis approximates the mapped street's main northwest alignment;
// it does not relocate buildings, compress geography or claim walking distances.
export const COLLEGE_AVENUE_AXIS=Object.freeze({x:-.6139,z:-.7894});
export const MAP_LANDMARKS=Object.freeze([
 ['bookstore','Barnes & Noble',['bookstoreWalk']],
 ['johnston','Johnston Hall',[]],
 ['miller','Miller Hall',[]],
 ['bildner','Bildner Center',[]],
 ['winants','Winants Hall',[]],
 ['gate1882','Class of 1882 Gateway',[]],
 ['somerset','St. Peter’s Church',[]],
 ['queens','Old Queens',['queensNorth']],
 ['chapel','Kirkpatrick Chapel',['chapelEast']],
 ['geology','Geology Hall',[]],
 ['vanNest','Van Nest Hall',[]],
 ['schanck','Schanck Observatory',[]],
 ['willsWay','Class of 1902 Gateway',[]],
 ['newJersey','New Jersey Hall',['newJerseyMall']],
 ['voorhees','Voorhees Hall',[]],
 ['zimmerli','Zimmerli Art Museum',[]],
 ['yard','The Yard',['yardSteps','yardPromenade']],
 ['scott','Scott Hall',['scottPassage']],
 ['murray','Murray Hall',['murrayRear']],
 ['mall','Voorhees Mall',[]],
 ['milledoler','Milledoler Hall',[]],
 ['vanDyck','Van Dyck Hall',[]],
 ['ford','Ford Hall',[]],
 ['hillel','Rutgers Hillel',[]],
 ['education','Graduate School of Education',[]],
 ['academic','Academic Building',['academicWest','academicEast']],
 ['seminary','New Brunswick Theological Seminary',['seminaryStreet']],
 ['sage','Sage Library',[]],
 ['honors','Honors College',['honorsLower']],
 ['hurtado','Hurtado Health Center',[]],
 ['bishopHouse','Bishop House',[]],
 ['bishopQuad','Bishop Quad',['bishopArcade']],
 ['cilru','Center for Islamic Life at Rutgers',[]],
 ['lot35','Stonier & Mettler Halls',[]],
 ['panera','Panera Bread',[]],
 ['studentcenter','College Avenue Student Center',[]],
 ['brower','Brower Commons',['browerRear','browerField','browerService']],
 ['gym','College Avenue Gym',['gymSteps']],
 ['library','Alexander Library',['libraryColonnade','libraryCourt']],
].map(([id,name,aliases])=>Object.freeze({id,name,aliases:Object.freeze(aliases)})));
const canonicalIds=new Map(MAP_LANDMARKS.flatMap(p=>[p.id,...p.aliases].map(id=>[id,p.id])));
export function canonicalPlaceId(id){return canonicalIds.get(id)??null;}

export function createMapPlaces(places={}){
 const origin=places.bookstore||{x:79,z:218};
 const entries=MAP_LANDMARKS.flatMap((landmark,order)=>{
  const sourceId=[landmark.id,...landmark.aliases].find(id=>Number.isFinite(places[id]?.x)&&Number.isFinite(places[id]?.z));
  if(!sourceId)return[];
  const p=places[sourceId];
  const along=(p.x-origin.x)*COLLEGE_AVENUE_AXIS.x+(p.z-origin.z)*COLLEGE_AVENUE_AXIS.z;
  return[{landmark,order,p,sourceId,along}];
 });
 entries.sort((a,b)=>a.landmark.id==='bookstore'?(b.landmark.id==='bookstore'?0:-1):b.landmark.id==='bookstore'?1:a.along-b.along||a.order-b.order);
 return Object.fromEntries(entries.map(({landmark,p,sourceId},i)=>[landmark.id,{...p,name:landmark.name,mapNumber:i+1,sourcePlaceId:sourceId}]));
}
