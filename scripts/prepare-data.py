"""Rebuild the runtime OSM extract from a preserved API response. No network.

The expanded College Avenue snapshot is selected by its download manifest.
The original sources/osm.xml and v07-runtime-osm.json remain archived unchanged.
Standalone tree/bench positions are retained as pointFeatures; no imagery copied.
Single-outer closed building relations are resolved with relation IDs retained.
Relations with multiple outers or holes remain excluded rather than filled in.
"""
import json
import xml.etree.ElementTree as ET
from pathlib import Path
root = Path(__file__).resolve().parents[1]
manifest_path = root / 'sources/college-avenue/download.json'
if manifest_path.exists():
    metadata = json.loads(manifest_path.read_text())
    source_path = root / 'sources/college-avenue/osm-expanded.xml'
else:
    metadata = {'bounds': [-74.4500, 40.4978, -74.4440, 40.5015], 'downloaded':'2026-12-01'}
    source_path = root / 'sources/osm.xml'
west, south, east, north = metadata['bounds']
r = ET.parse(source_path).getroot()
nodes = {n.attrib['id']: {'lat': float(n.attrib['lat']), 'lon': float(n.attrib['lon'])} for n in r.findall('node')}
elements = []
for way in r.findall('way'):
    tags = {t.attrib['k']: t.attrib['v'] for t in way.findall('tag')}
    refs = [n.attrib['ref'] for n in way.findall('nd')]
    if any(ref not in nodes for ref in refs):
        raise ValueError('Incomplete source way '+way.attrib['id'])
    geometry = [nodes[ref] for ref in refs]
    if not any(south <= p['lat'] <= north and west <= p['lon'] <= east for p in geometry):
        continue
    if any(k in tags for k in ['building', 'highway', 'landuse', 'leisure', 'natural', 'area']) or tags.get('amenity')=='parking':
        elements.append({'id': int(way.attrib['id']), 'tags': tags, 'geometry': geometry})
# These campus buildings moved their tags to a simple multipolygon relation.
# Only a single closed outer with no inner ring is safe for this polygon renderer.
source_ways={w.attrib['id']:w for w in r.findall('way')}
resolved_relations=[]
for relation in r.findall('relation'):
    tags={t.attrib['k']:t.attrib['v'] for t in relation.findall('tag')}
    if tags.get('type')!='multipolygon' or not tags.get('building'): continue
    members=relation.findall('member')
    if len(members)!=1 or members[0].attrib.get('role')!='outer' or members[0].attrib.get('type')!='way': continue
    outer_id=members[0].attrib['ref'];way=source_ways.get(outer_id)
    if way is None: continue
    refs=[n.attrib['ref'] for n in way.findall('nd')]
    if len(refs)<4 or refs[0]!=refs[-1] or any(ref not in nodes for ref in refs): continue
    geometry=[nodes[ref] for ref in refs]
    if not any(south <= p['lat'] <= north and west <= p['lon'] <= east for p in geometry): continue
    elements=[e for e in elements if e['id']!=int(outer_id)]
    elements.append({'id':int(outer_id),'sourceType':'relation','sourceRelationId':int(relation.attrib['id']),'tags':tags,'geometry':geometry})
    resolved_relations.append(int(relation.attrib['id']))
point_features=[]
for node in r.findall('node'):
    tags={t.attrib['k']:t.attrib['v'] for t in node.findall('tag')}
    if tags.get('natural')=='tree' or tags.get('amenity')=='bench':
        point_features.append({'id':int(node.attrib['id']),'tags':tags,**nodes[node.attrib['id']]})
data = {'source': 'OpenStreetMap API 0.6 map', 'downloaded': metadata['downloaded'], 'bounds': metadata['bounds'], 'sourceFile':str(source_path.relative_to(root)), 'elements': elements, 'pointFeatures':point_features,'resolvedBuildingRelations':resolved_relations}
(root / 'public/data/osm.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
print(f'Prepared {len(elements)} ways and {len(point_features)} point features from {source_path.relative_to(root)}')
