#!/usr/bin/env python3
"""Make a small, unchanged-point Scott subset from the official USGS tile.
Usage: python scripts/clip-scott-lidar.py /path/to/USGS_tile.laz
Optional tooling: pip install laspy lazrs pyproj numpy
No network access; runtime does not need Python or the regional tile.
"""
import argparse,copy,hashlib,json
from pathlib import Path
import laspy,numpy as np
from pyproj import Transformer
parser=argparse.ArgumentParser();parser.add_argument('tile',type=Path);args=parser.parse_args()
root=Path(__file__).resolve().parents[1];dest=root/'sources/scott-survey'
# Bounds include Scott's whole footprint and its College Avenue approach.
bounds={'minX':-57,'maxX':57,'minZ':-64,'maxZ':38}
scale=111320*np.cos(np.deg2rad(40.4997))
with laspy.open(args.tile) as reader:
 crs=reader.header.parse_crs();horizontal=crs.sub_crs_list[0] if crs.is_compound else crs
 transform=Transformer.from_crs(horizontal,4326,always_xy=True)
 inverse=Transformer.from_crs(4326,horizontal,always_xy=True)
 corners=[inverse.transform(-74.4477+x/scale,40.4997-z/111320) for x in (bounds['minX'],bounds['maxX']) for z in (bounds['minZ'],bounds['maxZ'])]
 lower=np.min(corners,axis=0);upper=np.max(corners,axis=0)
 header=copy.deepcopy(reader.header);count=0
 # Output is ordinary LAZ: discard the source COPC spatial index, keep CRS.
 header.vlrs=laspy.vlrs.vlrlist.VLRList(v for v in header.vlrs if v.user_id != 'copc')
 header.evlrs=None
 with laspy.open(dest/'scott-crop.laz',mode='w',header=header) as writer:
  for points in reader.chunk_iterator(1_000_000):
   m=(points.x>=lower[0])&(points.x<=upper[0])&(points.y>=lower[1])&(points.y<=upper[1])
   subset=points[m]
   if not len(subset):continue
   lon,lat=transform.transform(subset.x,subset.y);x=(lon+74.4477)*scale;z=-(lat-40.4997)*111320
   m=(x>=bounds['minX'])&(x<=bounds['maxX'])&(z>=bounds['minZ'])&(z<=bounds['maxZ'])
   writer.write_points(subset[m]);count+=int(m.sum())
 digest=hashlib.file_digest(open(args.tile,'rb'),'sha256').hexdigest()
 record={'sourceTile':args.tile.name,'sourceSha256':digest,'sourcePointCount':reader.header.point_count,'cropPointCount':count,'cropBoundsMetres':bounds,'operation':'Spatial subset only; point coordinates, classifications and CRS preserved.','retrieved':'2026-12-01'}
 (dest/'crop-manifest.json').write_text(json.dumps(record,indent=2)+'\n')
 print(json.dumps(record,indent=2))
