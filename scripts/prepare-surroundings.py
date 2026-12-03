"""Derive distant context from preserved OSM XML; no network and no map edits."""
from pathlib import Path
import json, math, hashlib, xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
folder=root/'sources/surroundings'
bbox=[-74.465,40.487,-74.434,40.514]
source=folder/'osm-surroundings.xml'
r=ET.parse(source).getroot()
nodes={n.attrib['id']:{'lat':float(n.attrib['lat']),'lon':float(n.attrib['lon'])} for n in r.findall('node')}
ways={w.attrib['id']:w for w in r.findall('way')}
tags=lambda e:{t.attrib['k']:t.attrib['v'] for t in e.findall('tag')}
project=lambda p:[round((p['lon']+74.4477)*111320*math.cos(math.radians(40.4997)),3),round(-(p['lat']-40.4997)*111320,3)]
def geometry(way):
 refs=[n.attrib['ref'] for n in way.findall('nd')]
 return [nodes[q] for q in refs] if all(q in nodes for q in refs) else []
def closed(p):return len(p)>3 and p[0]==p[-1]
elements=[];water=[]
for id,w in ways.items():
 t=tags(w);p=geometry(w)
 if not p or not any(bbox[0]<=q['lon']<=bbox[2] and bbox[1]<=q['lat']<=bbox[3] for q in p):continue
 if t.get('natural')=='water' and closed(p):water.append({'id':int(id),'sourceType':'way','name':t.get('name'),'outers':[[project(q) for q in p]],'inners':[]})
 if t.get('building') or t.get('highway') in ['primary','secondary','tertiary','residential','unclassified'] or t.get('natural')=='wood' or t.get('landuse')=='forest' or t.get('leisure')=='park':
  keep={k:v for k,v in t.items() if k in ['building','building:levels','height','name','highway','landuse','natural','leisure','bridge','layer','tunnel','location','roof:shape','roof:height','roof:levels']}
  elements.append({'id':int(id),'tags':keep,'points':[project(q) for q in p]})
# The complete river relation is preserved separately because map-bbox responses
# may omit remote outer members, preventing correct assembly of the bank.
river=ET.parse(folder/'raritan-relation.xml').getroot()
nodes.update({n.attrib['id']:{'lat':float(n.attrib['lat']),'lon':float(n.attrib['lon'])} for n in river.findall('node')})
ways.update({w.attrib['id']:w for w in river.findall('way')})
def rings(members):
 segments=[]
 for m in members:
  w=ways.get(m.attrib['ref'])
  if w is None:raise ValueError('Missing river member '+m.attrib['ref'])
  refs=[n.attrib['ref'] for n in w.findall('nd')]
  if not all(n in nodes for n in refs):raise ValueError('Incomplete river nodes')
  segments.append(refs)
 result=[]
 while segments:
  chain=segments.pop(0)
  while chain[0]!=chain[-1]:
   for i,s in enumerate(segments):
    if chain[-1]==s[0]:chain+=s[1:];break
    if chain[-1]==s[-1]:chain+=s[-2::-1];break
    if chain[0]==s[-1]:chain=s[:-1]+chain;break
    if chain[0]==s[0]:chain=s[:0:-1]+chain;break
   else:raise ValueError('Unclosed river boundary')
   segments.pop(i)
  result.append([project(nodes[n]) for n in chain])
 return result
# Clip only at the distant context envelope. Original complete rings stay in XML.
sw=project({'lon':bbox[0],'lat':bbox[1]});ne=project({'lon':bbox[2],'lat':bbox[3]})
def clip(poly):
 out=poly[:-1]
 for axis,bound,greater in [(0,sw[0],True),(0,ne[0],False),(1,ne[1],True),(1,sw[1],False)]:
  src=out;out=[]
  if not src:break
  inside=lambda p:(p[axis]>=bound if greater else p[axis]<=bound)
  for i,b in enumerate(src):
   a=src[i-1];ina,inb=inside(a),inside(b)
   if ina!=inb:
    t=(bound-a[axis])/(b[axis]-a[axis]);out.append([round(a[j]+(b[j]-a[j])*t,3) for j in range(2)])
   if inb:out.append(b)
 return out+[out[0]] if len(out)>2 else []
rel=next(e for e in river.findall('relation') if e.attrib['id']=='6428945')
outer=[clip(p) for p in rings([m for m in rel.findall('member') if m.attrib.get('role')=='outer'])];inner=[clip(p) for p in rings([m for m in rel.findall('member') if m.attrib.get('role')=='inner'])]
water.append({'id':6428945,'sourceType':'relation','name':'Raritan River','outers':[p for p in outer if p],'inners':[p for p in inner if p]})
metadata={'source':'OpenStreetMap API 0.6 map + complete Raritan relation','downloaded':'2026-12-01','bounds':bbox,'coordinateSystem':{'origin':{'lat':40.4997,'lon':-74.4477},'units':'metres','x':'east','z':'south','compression':False},'attribution':'© OpenStreetMap contributors','license':'ODbL 1.0','urls':['https://api.openstreetmap.org/api/0.6/map?bbox=-74.465,40.487,-74.434,40.514','https://api.openstreetmap.org/api/0.6/relation/6428945/full'],'sourceFiles':[{'file':str(p.relative_to(root)),'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in [source,folder/'raritan-relation.xml']],'limitations':['Only tagged heights/levels are source values; missing elevations, facades, roof finish and all tree models/planting remain interpretations.','This data expands non-playable visual surroundings; it does not add a new campus or measured terrain.','Raritan outer and island rings are assembled from complete source members and clipped at the distant rectangular envelope.','General building multipolygon relations are not reconstructed; simple tagged building ways only.','Overpass mirrors failed; the final preserved data came from the official OpenStreetMap API.']}
(folder/'download.json').write_text(json.dumps(metadata,indent=2)+'\n')
result={**metadata,'elements':elements,'waterAreas':water}
(root/'public/data/surroundings.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
print(json.dumps({'elements':len(elements),'buildings':sum(bool(e['tags'].get('building')) for e in elements),'roads':sum(bool(e['tags'].get('highway')) for e in elements),'waterAreas':len(water),'riverOuterRings':len(water[-1]['outers']),'islandRings':len(water[-1]['inners']),'runtimeBytes':(root/'public/data/surroundings.json').stat().st_size}))
