#!/usr/bin/env python3
"""Derive the Scott pilot's measured roof summaries from the bundled 2014 crop.

Run from any directory with Python + laspy/lazrs/pyproj/numpy/scipy/shapely.
The sampling windows below are explicit analyst choices, not automatic building
classification. Source classes 1 and 2 mean unclassified and ground. Elevation
summaries are measured; facade design and fitted rectangular volumes are models.
"""
import hashlib,json,math
from pathlib import Path
import laspy,numpy as np
from pyproj import Transformer
from shapely.geometry import Polygon
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'sources/scott-survey'
ORIGIN={'lat':40.4997,'lon':-74.4477}
SCALE=111320*math.cos(math.radians(ORIGIN['lat']))
def project(lon,lat): return np.c_[(np.asarray(lon)-ORIGIN['lon'])*SCALE,-(np.asarray(lat)-ORIGIN['lat'])*111320]
def rounded(v): return np.round(v,6).tolist()
def summarize(values):
 assert len(values)>=20,'Insufficient points for a roof/datum estimate'
 return {'sampleCount':int(len(values)),'elevationM':round(float(np.median(values)),3),'p10M':round(float(np.percentile(values,10)),3),'p90M':round(float(np.percentile(values,90)),3)}
las=laspy.read(SOURCE/'scott-crop.laz');crs=las.header.parse_crs()
assert crs.sub_crs_list[0].to_epsg()==6347 and crs.sub_crs_list[1].to_epsg()==5703,'Unexpected crop CRS'
assert all(abs(a.unit_conversion_factor-1)<1e-9 for a in crs.axis_info),'This 2014 NOAA crop uses metres, unlike the unused 2023-25 tile'
lon,lat=Transformer.from_crs(crs.sub_crs_list[0],4326,always_xy=True).transform(las.x,las.y)
xy=project(lon,lat);x,z=xy.T;y=np.asarray(las.z);classes=np.asarray(las.classification)
osm=json.loads((ROOT/'public/data/osm.json').read_text());feature=next(e for e in osm['elements'] if e['id']==251382286)
p=project([v['lon'] for v in feature['geometry']],[v['lat'] for v in feature['geometry']])
rutgers=json.loads((SOURCE/'rutgers-scott.json').read_text())['features'][0];ring=np.asarray(rutgers['geometry']['rings'][0]);r=project(ring[:,0],ring[:,1])
def frame(points,index):
 origin=points[index];t=(points[index+1]-origin);length=np.linalg.norm(t);t=t/length;n=np.array([t[1],-t[0]])
 return origin,t,n,length
origin,tangent,outward,length=frame(p,26);runtimeOrigin,rt,rn,rlen=frame(r,25)
u,d=(xy-origin)@tangent,(xy-origin)@outward
ur,dr=(xy-runtimeOrigin)@rt,(xy-runtimeOrigin)@rn
frameJson=lambda o,t,n,l,i:{'origin':rounded(o),'tangent':rounded(t),'outward':rounded(n),'length':round(float(l),6),'frontEdgeIndex':i}
# Ground at the approach, away from mapped walls; 2014 ground remains a datum,
# not a terrain mesh or an accessibility measurement.
groundMask=(classes==2)&(abs(u-9.3)<4)&(d>2)&(d<7)
datum=summarize(y[groundMask]);datum['samplingWindowOSM']={'u':[5.3,13.3],'d':[2,7]}
windows={
 'front':((u>1)&(u<44)&(d> -5)&(d< -2)&(y>25.8)&(y<26.6),{'u':[1,44],'d':[-5,-2],'elevation':[25.8,26.6]}),
 'upper':((u>5)&(u<40)&(d> -19)&(d< -5)&(y>30.15)&(y<30.65),{'u':[5,40],'d':[-19,-5],'elevation':[30.15,30.65]}),
 'connector':((u>15)&(u<22)&(d> -42)&(d< -22)&(y>29.2)&(y<30.2),{'u':[15,22],'d':[-42,-22],'elevation':[29.2,30.2]}),
 'rear':((u>0)&(u<40)&(d> -60)&(d< -54)&(y>22)&(y<24),{'u':[0,40],'d':[-60,-54],'elevation':[22,24]})}
roofs={}
for name,(mask,window) in windows.items():
 s=summarize(y[mask&(classes==1)]);s['heightAboveEntranceM']=round(s['elevationM']-datum['elevationM'],3);s['samplingWindowOSM']=window;roofs[name]=s
upperMask=windows['upper'][0]&(classes==1)
def halfbounds(a):return [math.floor(float(np.percentile(a,2))*2)/2,math.ceil(float(np.percentile(a,98))*2)/2]
uMin,uMax=halfbounds(u[upperMask]);dMin,dMax=halfbounds(d[upperMask])
upper={'frame':'OSM edge 26','uMin':uMin,'uMax':uMax,'dMin':dMin,'dMax':dMax,'interpretation':'Rectangle fitted to 2nd–98th percentile roof-return extents, rounded outward to 0.5 m. Not surveyed wall corners.'}
upperWorld=np.array([origin+tangent*a+outward*b for a,b in [(uMin,dMin),(uMax,dMin),(uMax,dMax),(uMin,dMax)]])
ru,rd=(upperWorld-runtimeOrigin)@rt,(upperWorld-runtimeOrigin)@rn
runtimeUpper={**upper,'frame':'Rutgers GIS edge 25','uMin':round(float(ru.min()),3),'uMax':round(float(ru.max()),3),'dMin':round(float(rd.min()),3),'dMax':round(float(rd.max()),3),'points':rounded(upperWorld)}
assert Polygon(r).buffer(.1).covers(Polygon(upperWorld)), 'Upper roof volume must remain inside chosen footprint'
bands=[]
for a in range(2,44,6):
 b=min(a+6,44);m=(classes==1)&(u>a)&(u<b)&(d> -5)&(d<4)&(y>25.8)&(y<26.7)
 bands.append({'uRange':[a,b],'sampleCount':int(m.sum()),'roofOuterEdgeP95RelativeToOSMM':round(float(np.percentile(d[m],95)),3)})
shift=runtimeOrigin-origin;polyO,polyR=Polygon(p),Polygon(r)
# Leaf-off unclassified returns can include branches and wires. Candidate
# groups are historical canopy proxies, never exact trunk positions/species.
g=classes==2;_,idx=cKDTree(xy[g]).query(xy,k=16);localGround=np.median(y[g][idx],axis=1);height=y-localGround
m=(ur>-6)&(ur<53)&(dr>2)&(dr<16.25)&(height>5)&(height<25)&(classes==1)
candidatePoints=xy[m];pairs=cKDTree(candidatePoints).query_pairs(2,output_type='ndarray')
graph=coo_matrix((np.ones(len(pairs)),(pairs[:,0],pairs[:,1])),shape=(len(candidatePoints),len(candidatePoints)))
count,labels=connected_components(graph,directed=False);canopies=[]
for i in range(count):
 sel=labels==i
 if sel.sum()<20:continue
 center=np.median(candidatePoints[sel],axis=0);cu=float((center-runtimeOrigin)@rt);cd=float((center-runtimeOrigin)@rn);radius=float(np.percentile(np.linalg.norm(candidatePoints[sel]-center,axis=1),90));h=float(np.percentile(height[m][sel],95))
 if radius>8 or not 5<h<22:continue
 canopies.append({'u':round(cu,3),'d':round(cd,3),'x':round(float(center[0]),3),'z':round(float(center[1]),3),'heightM':round(h,3),'radiusM':round(radius,3),'sampleCount':int(sel.sum()),'confidence':'Low: 2014 leaf-off elevated-return cluster; centroid is not a surveyed trunk. Species unknown.'})
canopies.sort(key=lambda a:a['u'])
result={
 'version':1,'generatedBy':'scripts/prepare-scott-survey.py','surveyYear':2014,'representsCurrentConditions':False,
 'sources':{
  'lidar':{'provider':'USGS CMGP, distributed by NOAA Office for Coastal Management','url':'https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/laz/geoid18/4921/20140322_usgsnj_18twk460820.copc.laz','metadataUrl':'https://www.fisheries.noaa.gov/inport/item/49867','acquisitionYear':2014,'filenameDate':'2014-03-22','license':'Public domain USGS data; NOAA metadata lists no use/access restrictions. Temporal-change limitations apply.','cropPointCount':len(las.points),'cropSha256':hashlib.sha256((SOURCE/'scott-crop.laz').read_bytes()).hexdigest()},
  'osm':{'wayId':251382286,'license':'ODbL 1.0','role':'Surrounding map, preserved historical analysis frame; original data unchanged'},
  'rutgers':{'objectId':203,'buildingNumber':3038,'layer':61,'role':'Selected Scott runtime footprint','reuse':'Archived ArcGIS metadata permits copying with attribution appreciated.'}},
 'coordinateSystem':{'runtime':'Local equirectangular x=east,z=south, metres','origin':ORIGIN,'inputHorizontalEPSG':6347,'inputVerticalEPSG':5703,'inputUnits':'metre','verticalDatum':'NAVD88','runtimeTerrain':'Flat; heights anchored to sampled entrance ground, not a terrain reconstruction.'},
 'frame':{**frameJson(origin,tangent,outward,length,26),'source':'OSM','osmEdgeIndex':26},
 'runtimeFrame':{**frameJson(runtimeOrigin,rt,rn,rlen,25),'source':'Rutgers GIS'},
 'selectedRuntimeFootprint':{'source':'Rutgers GIS','points':rounded(r),'frontEdgeIndex':25},
 'footprintComparison':{'osmAreaM2':round(polyO.area,3),'rutgersAreaM2':round(polyR.area,3),'intersectionOverUnion':round(polyO.intersection(polyR).area/polyO.union(polyR).area,6),'hausdorffDistanceM':round(polyO.hausdorff_distance(polyR),3),'frontOriginShiftMetres':rounded(shift),'rutgersWallOutwardFromOSMM':round(float(shift@outward),3),'frontageBands':bands,'decision':'Use Rutgers footprint for Scott: its frontage is consistently closer to the outer roof returns in seven bands. Roof edges do not measure facade walls directly; datum/registration, return spacing and roof inset remain uncertain.'},
 'entranceDatum':datum,'roofs':roofs,'upperVolume':upper,'runtimeUpperVolume':runtimeUpper,
 'runtimePartitions':{'frontRearD':round(float((origin+outward*-21.2-runtimeOrigin)@rn),3),'connectorRearD':round(float((origin+outward*-44-runtimeOrigin)@rn),3),'interpretation':'Artist-selected cross-sections through the source footprint, guided by the measured roof groups. Not surveyed internal wall lines.'},
 'canopyCandidates':canopies,
 'limitations':['Survey is historical (2014), not verified present-day conditions.','Roof sample windows and fitted volumes are analyst interpretations of unclassified returns, not automatic semantic labels.','Point elevations measure the sampled surfaces; p10/p90 describe spread, not formal accuracy bounds.','Footprint choice is supported by relative roof alignment, not proof of cadastral or construction accuracy.','Terrain remains flat: lower rear ground is not reproduced, so side/rear contact is approximate.','Canopy candidates may contain branches or wires; positions are cluster centers, not trunks, and species are unknown.','Facade openings, materials, parapets, planting beds and small landscape details remain authored estimates.']}
(ROOT/'public/data/scott-survey.json').write_text(json.dumps(result,indent=2)+'\n')
manifest=json.loads((SOURCE/'crop-manifest.json').read_text());manifest.update({'sourceUrl':result['sources']['lidar']['url'],'sourceOriginalFilename':'20140322_usgsnj_18twk460820.copc.laz','surveyYear':2014,'cropSha256':result['sources']['lidar']['cropSha256'],'cropHorizontalEPSG':6347,'cropVerticalEPSG':5703,'cropUnits':'metre','operation':'Spatial subset only; point coordinates, classifications and CRS preserved. COPC index discarded; ordinary LAZ container written.'});(SOURCE/'crop-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps({'entranceDatum':datum,'roofs':roofs,'runtimeUpperVolume':runtimeUpper,'runtimePartitions':result['runtimePartitions'],'canopyCandidates':canopies},indent=2))
