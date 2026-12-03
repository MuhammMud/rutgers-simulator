#!/usr/bin/env python3
"""Derive compact runtime terrain from the verified, unmodified USGS source crop.
Run with work/geo-venv/bin/python. No network or source-data mutations.
"""
from pathlib import Path
import hashlib,json,math
import numpy as np
import rasterio
from pyproj import Transformer
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'sources/terrain'
manifest=json.loads((SOURCE/'manifest.json').read_text())
path=SOURCE/manifest['cropFile']
assert hashlib.sha256(path.read_bytes()).hexdigest()==manifest['cropSha256']
DATUM=19.091
bounds=manifest['runtimeBounds'];origin=manifest['runtimeOrigin']
nominal=2.0
cols=math.ceil((bounds['maxX']-bounds['minX'])/nominal)+1
rows=math.ceil((bounds['maxZ']-bounds['minZ'])/nominal)+1
stepX=(bounds['maxX']-bounds['minX'])/(cols-1)
stepZ=(bounds['maxZ']-bounds['minZ'])/(rows-1)
xs=np.linspace(bounds['minX'],bounds['maxX'],cols)
zs=np.linspace(bounds['minZ'],bounds['maxZ'],rows)
X,Z=np.meshgrid(xs,zs)
scale=111320*math.cos(math.radians(origin['lat']))
with rasterio.open(path) as src:
 assert src.crs.to_epsg()==26918 and src.res==(1,1)
 a=src.read(1,masked=True)
 assert a.count()==a.size,'Unresolved NoData must not be interpolated silently'
 convert=Transformer.from_crs(4326,src.crs,always_xy=True)
 def sample(x,z):
  east,north=convert.transform(origin['lon']+np.asarray(x)/scale,origin['lat']-np.asarray(z)/111320)
  c,r=(~src.transform)*(east,north)
  # Raster affine addresses pixel corners; bilinear samples use pixel centres.
  c=np.clip(c-.5,0,src.width-1);r=np.clip(r-.5,0,src.height-1)
  c0=np.floor(c).astype(int);r0=np.floor(r).astype(int)
  c1=np.minimum(c0+1,src.width-1);r1=np.minimum(r0+1,src.height-1)
  u=c-c0;v=r-r0
  return np.asarray((a[r0,c0]*(1-u)+a[r0,c1]*u)*(1-v)+(a[r1,c0]*(1-u)+a[r1,c1]*u)*v)
 heights=sample(X,Z)
 # Centimetre quantization keeps the browser data compact; this is a storage
 # precision, not a centimetre accuracy claim for the DEM or our terrain.
 values=np.rint((heights-DATUM)*100).astype(np.int32)
 review=[('Scott datum area',0,0),('Gym door',-399.779,-396.956),('Gym stairs bottom',-396.4,-399.615),('Gym apron middle',-388.776,-405.613),('Gym sidewalk',-379.895,-412.6),('Gym ramp top',-394.519,-392.696),('Gym ramp bottom',-387.594,-383.894),('Gym ramp tail',-385.121,-380.75),('Panera entry',-334.591,-334.322),('Panera approach',-330.7,-330.4),('Panera forecourt',-327,-325),('River edge sample',200,-600)]
 samples=[{'name':n,'x':x,'z':z,'sourceElevationM':round(float(sample(x,z)),3),'sourceRelativeM':round(float(sample(x,z))-DATUM,3)} for n,x,z in review]
 result={'version':1,'generatedBy':'scripts/prepare-terrain.py','datumM':DATUM,'datumDescription':'Fixed local zero at historical Scott entrance datum, NAVD88 metres; no measured campus-wide datum adjustment.','bounds':bounds,'origin':origin,'columns':cols,'rows':rows,'stepX':stepX,'stepZ':stepZ,'heightScale':.01,'heights':values.ravel().tolist(),'source':{'title':manifest['sourceTitle'],'url':manifest['sourceURL'],'metadataUrl':manifest['metadataURL'],'acquisitionWindow':manifest['projectAcquisitionWindow'],'publicationDate':manifest['publicationDate'],'horizontalCRS':src.crs.to_string(),'verticalDatum':'NAVD88','originalResolutionM':1,'cropSha256':manifest['cropSha256'],'license':manifest['license']},'operation':'Bilinear sampling of original 1m bare-earth DEM onto <=2m local x-east/z-south grid, then centimetre quantization relative to fixed19.091m datum. No smoothing, zero-floor clipping or source-file modification.','outsideBounds':'Clamp query coordinates to nearest grid edge; extrapolated context is not surveyed.','sourceReviewSamples':samples,'limitations':['Project acquisition window is not a campus-specific flight date or current as-built survey.','2m runtime sampling and DEM interpolation cannot establish individual stair treads or covered thresholds.','Runtime building foundation plateaus and blends are explicit modeling adjustments, not source observations.','Quantization precision is not terrain accuracy.']}
 contextPath=SOURCE/'context-manifest.json'
 if contextPath.exists():
  cm=json.loads(contextPath.read_text());cp=SOURCE/cm['cropFile']
  assert hashlib.sha256(cp.read_bytes()).hexdigest()==cm['cropSha256']
  cb=cm['runtimeBounds'];cc=math.ceil((cb['maxX']-cb['minX'])/8)+1;cr=math.ceil((cb['maxZ']-cb['minZ'])/8)+1
  sx=(cb['maxX']-cb['minX'])/(cc-1);sz=(cb['maxZ']-cb['minZ'])/(cr-1)
  xx,zz=np.meshgrid(np.linspace(cb['minX'],cb['maxX'],cc),np.linspace(cb['minZ'],cb['maxZ'],cr))
  with rasterio.open(cp) as ctx:
   assert ctx.crs.to_epsg()==26918 and ctx.res==(4,4)
   ca=ctx.read(1,masked=True);assert ca.count()==ca.size
   ct=Transformer.from_crs(4326,ctx.crs,always_xy=True);east,north=ct.transform(origin['lon']+xx/scale,origin['lat']-zz/111320)
   c,r=(~ctx.transform)*(east,north);c=np.clip(c-.5,0,ctx.width-1);r=np.clip(r-.5,0,ctx.height-1)
   c0=np.floor(c).astype(int);r0=np.floor(r).astype(int);c1=np.minimum(c0+1,ctx.width-1);r1=np.minimum(r0+1,ctx.height-1);u=c-c0;v=r-r0
   ch=(ca[r0,c0]*(1-u)+ca[r0,c1]*u)*(1-v)+(ca[r1,c0]*(1-u)+ca[r1,c1]*u)*v
   cv=np.rint((np.asarray(ch)-DATUM)*100).astype(np.int32)
  result['context']={'bounds':cb,'columns':cc,'rows':cr,'stepX':sx,'stepZ':sz,'heightScale':.01,'heights':cv.ravel().tolist(),'sourceResolutionM':4,'sourceCrop':cp.name,'sourceCropSha256':cm['cropSha256'],'operation':'Bilinear sampling of official native4m overview crop onto <=8m nonplayable context grid; centimetre quantization. Shares datum with inner2m grid. Runtime joins across12m inward border band.'}
  result['outsideBounds']='Clamp outside context bounds to nearest context edge; no surveyed extrapolation.'
 (ROOT/'public/data/terrain.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
 print(json.dumps({'shape':[rows,cols],'gridSpacing':[stepX,stepZ],'fileBytes':(ROOT/'public/data/terrain.json').stat().st_size,'sourceReviewSamples':samples},indent=2))
