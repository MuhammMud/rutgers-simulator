// Source tags distinguish ground surfaces from subterranean/elevated features.
// A layer number alone is relative ordering, not a measured height.
export function isUnderground(way){
 const t=way.tags||{};
 return t.tunnel==='yes'||t.tunnel==='culvert'||t.location==='underground';
}
export function isGroundBuilding(way){
 const t=way.tags||{};
 return !!t.building&&!['no','roof','bridge'].includes(t.building)&&
  !(parseFloat(t.min_height)>0||parseFloat(t['building:min_level'])>0);
}
