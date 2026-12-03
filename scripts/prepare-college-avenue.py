#!/usr/bin/env python3
"""Curated College Avenue identity/navigation manifest from preserved OSM/GIS.
The poses are authored exterior review viewpoints, not surveyed entrances.
Run after prepare-data.py. No network requests.
"""
import json,math
from pathlib import Path
root=Path(__file__).resolve().parents[1]
osm=json.loads((root/'public/data/osm.json').read_text());ways={e['id']:e for e in osm['elements']}
gis=json.loads((root/'sources/college-avenue/rutgers-buildings.json').read_text())['features'];by_num={int(f['attributes']['BldgNum']):f for f in gis if f['attributes'].get('BldgNum') is not None}
# IDs are OSM way IDs even where tags come from a preserved simple relation.
items=[
 ('queens','Old Queens','oldQueens',251382204,3000,(119,158),(.058,.09),'The historic heart of College Avenue'),
 ('chapel','Kirkpatrick Chapel','kirkpatrick',251381943,3003,(184,122),(.747,.16),'Stone, steep roofs and a quieter lawn'),
 ('library','Alexander Library','alexander',251381216,3107,(-480.5,-523.9),(-1.277,.16),'A different scale at the north end of campus'),
 ('studentcenter','College Avenue Student Center','studentCenter',251382259,3133,(-327.044,-367.812),(2.182,.08),'Where the avenue meets campus life'),
 ('gym','College Avenue Gym','gym',251381434,3097,(-380,-434),(2.652,.21),'The gym and its long campus history'),
 ('honors','Honors College','honorsCollege',372377096,3197,(18,-285),(-.841,.25),'Contemporary brick around a shared courtyard')]
project=lambda p:((p['lon']+74.4477)*111320*math.cos(math.radians(40.4997)),-(p['lat']-40.4997)*111320)
landmarks=[]
for id,name,style,osm_id,num,(x,z),(yaw,pitch),description in items:
    e=ways[osm_id];p=[project(p) for p in e['geometry']];record=by_num[num]
    landmarks.append({'id':id,'name':name,'sourceName':e['tags']['name'],'style':style,'osmId':osm_id,'rutgersBuildingNumber':num,'rutgersObjectId':record['attributes']['OBJECTID'],'sourceGeometry':'OSM footprint; Rutgers GIS cross-check for identity only','center':{'x':round(sum(q[0] for q in p[:-1])/len(p[:-1]),3),'z':round(sum(q[1] for q in p[:-1])/len(p[:-1]),3)},'spawn':{'x':x,'z':z,'yaw':yaw,'pitch':pitch,'description':description},'heightStatus':'Authored estimate; no lidar height import for this expansion','facadeStatus':'Reference-informed original model; not a construction survey'})
campus_ids=[e['id'] for e in osm['elements'] if e['tags'].get('building') and (e['tags'].get('rutgers:building_no') or e['id'] in {a['osmId'] for a in landmarks}|{436905035,441863926,441863927})]
result={'version':1,'scope':'College Avenue first broad pass; Busch, Livingston and Cook/Douglass are future phases','downloaded':'2026-12-01','bounds':{'minX':-650,'maxX':245,'minZ':-720,'maxZ':255},'geographicSourceBounds':osm['bounds'],'coordinateSystem':{'origin':{'lat':40.4997,'lon':-74.4477},'units':'metres','x':'east','z':'south','compression':False},'landmarks':landmarks,'campusBuildingIds':campus_ids,'sourceCounts':{'ways':len(osm['elements']),'buildingWays':sum(bool(e['tags'].get('building')) for e in osm['elements']),'pointFeatures':len(osm['pointFeatures']),'rutgersCrossCheckFeatures':len(gis),'resolvedBuildingRelations':osm['resolvedBuildingRelations']},'sources':{'osm':{'file':'sources/college-avenue/osm-expanded.xml','manifest':'sources/college-avenue/download.json','license':'ODbL 1.0','attribution':'© OpenStreetMap contributors'},'rutgers':{'file':'sources/college-avenue/rutgers-buildings.json','service':'https://services7.arcgis.com/tw1Lbqbml2quI9YZ/ArcGIS/rest/services/Rutgers_University_Buildings/FeatureServer/61','role':'Identity and coverage cross-check; no automatic footprint replacement','reuse':'Archived university GIS metadata permits copying with attribution appreciated'}},'limitations':['Map data may lag current campus conditions. These are source footprints, not verified as-built geometry.','Expanded landmarks use estimated heights and authored facade details; only Scott retains its earlier historical lidar-derived roof model.','Review spawns are authored exterior viewpoints, not surveyed entrances or navigation instructions.','The map remains at local metre scale; no distance compression is implemented.','Terrain remains flat. Standalone OSM tree records in this broad extract lie outside the campus walking bounds; College Avenue planting is not a surveyed inventory.','Simple closed single-outer building relations are resolved; multipolygons with holes or multiple outer rings are not assembled.','Brower Commons remains in the mapped source, but Rutgers reports dining closure and a demolition/redevelopment project. Physical completion/current site status is unverified; render only dated context, not active dining.']}
(root/'public/data/college-avenue.json').write_text(json.dumps(result,indent=2)+'\n');print(f'Prepared {len(landmarks)} new landmarks and {len(campus_ids)} campus building identifiers')
