"""Synthetic raster conversion and pack validation; no internet access."""
from pathlib import Path
from tempfile import TemporaryDirectory
import struct, json, hashlib, subprocess, sys
import numpy as np
import rasterio
from rasterio.transform import Affine
from prepare_offline_dem import convert, tile_name, N, MAGIC, DATASET

with TemporaryDirectory() as temp:
    d=Path(temp);p=d/(tile_name(39,32)+'.tif')
    a=np.full((N,N),850.4,dtype='float32');a[0,0]=-10.6;a[0,1]=-99999;a[0,2]=0
    tr=Affine(1/N,0,32-.5/N,0,-1/N,40+.5/N)
    with rasterio.open(p,'w',driver='GTiff',width=N,height=N,count=1,dtype='float32',crs='EPSG:4326',transform=tr,nodata=-99999) as dst:dst.write(a,1)
    data=convert(p,39,32)
    assert len(data)==N*N*2 and struct.unpack_from('<hhhh',data)==(-11,-32768,0,850)
    try:convert(p,39,33)
    except ValueError as e:assert 'grid' in str(e)
    else:raise AssertionError('wrong tile location accepted')
    out=d/'test.tdempack';script=Path(__file__).with_name('prepare_offline_dem.py')
    subprocess.run([sys.executable,str(script),'--tiles','39,32','--tiff-dir',str(d),'--output',str(out)],check=True,capture_output=True)
    blob=out.read_bytes();assert blob.startswith(MAGIC);n=struct.unpack_from('<I',blob,len(MAGIC))[0];m=json.loads(blob[14:14+n]);assert m['dataset']==DATASET and m['tiles'][0]['sha256']==hashlib.sha256(blob[14+n:]).hexdigest() and blob[14+n:]==data
print('OK: native WGS84 pixel centers, wrong location rejected, rounding, negative/zero/no-data, binary pack and checksum')
