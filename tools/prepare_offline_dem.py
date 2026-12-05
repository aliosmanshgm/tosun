#!/usr/bin/env python3
"""Prepare a TOSUN DEM pack from public AWS Copernicus GLO-90 COG tiles.
Requires Python 3.10+, numpy, rasterio. No AWS account or API key.
Only native 1200x1200 tiles in latitudes [-50, 50) are supported.
"""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import struct
import sys
import tempfile
import time
from urllib.request import urlopen, Request
from urllib.error import HTTPError, URLError

N = 1200
MAGIC = b'TOSUNDEM1\n'
DATASET = 'copernicus-glo90-aws-2021'
FORMAT = 'tosun-dem-pack-v1'
BASE = 'https://copernicus-dem-90m.s3.amazonaws.com/'
ATTRIBUTION = ('produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and '
               '© Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS '
               'by the European Union and ESA; all rights reserved')
REGIONS = {'ankara-aydin': (27, 37, 34, 41), 'ankara': (32, 39, 34, 41),
           'turkiye': (25, 35, 46, 43)}


def tile_name(south, west):
    return f'Copernicus_DSM_COG_30_{"N" if south >= 0 else "S"}{abs(south):02d}_00_{"E" if west >= 0 else "W"}{abs(west):03d}_00_DEM'


def tiles_for(args):
    if args.tiles:
        items = []
        for token in args.tiles.split(';'):
            match = re.fullmatch(r'\s*(-?\d+)\s*,\s*(-?\d+)\s*', token)
            if not match:
                raise ValueError('Tile list format: "39,32;38,30" (south,west).')
            items.append(tuple(map(int, match.groups())))
    else:
        west, south, east, north = args.bbox or REGIONS[args.region or 'ankara-aydin']
        if not (-180 <= west < east <= 180 and -50 <= south < north <= 50):
            raise ValueError('Invalid bbox; longitude -180..180 and latitude -50..50 supported.')
        items = [(y, x) for y in range(south, north) for x in range(west, east)]
    items = sorted(set(items))
    if not items or len(items) > 256 or any(not (-50 <= y < 50 and -180 <= x < 180) for y, x in items):
        raise ValueError('Choose 1-256 tiles at supported latitudes.')
    return items


def convert(path, south, west):
    import numpy as np
    import rasterio
    with rasterio.open(path) as src:
        if src.count != 1 or (src.height, src.width) != (N, N) or not src.crs or not src.crs.is_geographic or src.crs.to_epsg() not in (4326, 9707):
            raise ValueError('Not a native GLO-90 1200x1200 WGS84 tile.')
        tr = src.transform
        x0, y0 = tr * (.5, .5)
        if not (abs(x0-west) < 1e-7 and abs(y0-(south+1)) < 1e-7 and abs(tr.a-1/N) < 1e-10 and abs(tr.e+1/N) < 1e-10 and abs(tr.b)<1e-12 and abs(tr.d)<1e-12):
            raise ValueError(f'Unexpected pixel center/grid: {tr}; {x0}, {y0}. No resampling performed.')
        z = src.read(1, masked=True).astype('float64')
        a = z.filled(np.nan)
        good = np.isfinite(a)
        if not good.any() or np.any(np.abs(a[good]) >= 9999.5):
            raise ValueError('No valid raster or invalid elevation range.')
        out = np.full((N, N), -32768, dtype='<i2')
        out[good] = np.rint(a[good]).astype('<i2')
        return out.tobytes(order='C')


def fetch_tile(url, target):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={'User-Agent':'TOSUN-DEM-prepare/1.0'}), timeout=45) as response, open(target, 'wb') as f:
                total = 0
                while chunk := response.read(1024*1024):
                    total += len(chunk)
                    if total > 40*1024*1024:
                        raise ValueError('Unexpected TIFF size > 40 MiB.')
                    f.write(chunk)
            return True
        except HTTPError as e:
            if e.code == 404:
                return False
            if e.code not in (429, 500, 502, 503, 504) or attempt == 2:
                raise
        except (URLError, TimeoutError, OSError):
            if attempt == 2:
                raise
        time.sleep(2**attempt)
    return False


def main():
    p = argparse.ArgumentParser(description=__doc__)
    g = p.add_mutually_exclusive_group()
    g.add_argument('--region', choices=REGIONS)
    g.add_argument('--bbox', nargs=4, type=int, metavar=('WEST','SOUTH','EAST','NORTH'))
    g.add_argument('--tiles', help='semicolon-separated south,west pairs')
    p.add_argument('--tiff-dir', type=Path, help='Use downloaded native COG TIFF files, no network.')
    p.add_argument('--output', type=Path, default=Path('ankara-aydin.tdempack'))
    p.add_argument('--dry-run', action='store_true')
    p.add_argument('--allow-partial', action='store_true', help='Write available tiles even if non-404 downloads/conversions fail.')
    args = p.parse_args()
    try:
        coords = tiles_for(args)
        print(f'{len(coords)} planned tiles; up to {len(coords)*N*N*2/1024**2:.1f} MiB uncompressed.')
        if args.dry_run:
            for y,x in coords:
                n=tile_name(y,x);print(BASE+n+'/'+n+'.tif')
            return 0
        import numpy, rasterio  # fail before network if dependencies missing
        args.output.parent.mkdir(parents=True,exist_ok=True)
        if args.output.exists():
            raise ValueError(f'Output already exists: {args.output}. Choose another path.')
        records=[];missing=[];failed=[]
        with tempfile.TemporaryDirectory(dir=args.output.parent) as tmp:
            tmp=Path(tmp);payload=tmp/'payload.bin';tiff=tmp/'tile.tif'
            with payload.open('wb') as body:
                for i,(y,x) in enumerate(coords,1):
                    name=tile_name(y,x);print(f'[{i}/{len(coords)}] {name}',flush=True)
                    try:
                        if args.tiff_dir:
                            source=args.tiff_dir/(name+'.tif')
                            if not source.exists():
                                source=args.tiff_dir/name/(name+'.tif')
                            if not source.exists():
                                raise FileNotFoundError(source)
                        else:
                            source=tiff
                            if not fetch_tile(BASE+name+'/'+name+'.tif',source):
                                missing.append((y,x));print('  Missing (HTTP 404), never filled with zero.');continue
                        data=convert(source,y,x)
                        records.append({'south':y,'west':x,'sha256':hashlib.sha256(data).hexdigest()});body.write(data)
                    except Exception as e:
                        failed.append((y,x,str(e)));print(f'  ERROR: {e}',file=sys.stderr)
                        # Avoid sending dozens of requests if credentials/network fail.
                        if not args.allow_partial:
                            break
            if failed and not args.allow_partial:
                raise ValueError(f'Failed tile(s): {failed}; no output written. Fix the error or use --allow-partial.')
            if not records:
                raise ValueError('No valid tiles; no pack written.')
            manifest=json.dumps({'format':FORMAT,'dataset':DATASET,'tiles':records,'attribution':ATTRIBUTION,'missing':missing,'failed':failed},ensure_ascii=False,separators=(',',':')).encode()
            out=tmp/'pack.tmp'
            with out.open('wb') as f, payload.open('rb') as body:
                f.write(MAGIC+struct.pack('<I',len(manifest))+manifest)
                while chunk:=body.read(1024*1024):f.write(chunk)
            os.replace(out,args.output)
        print(f'Pack: {args.output} | {len(records)} tiles | {args.output.stat().st_size/1024**2:.1f} MiB | missing: {missing} | errors: {failed}')
        print(ATTRIBUTION)
        return 2 if failed else 0
    except (ValueError, OSError, ImportError) as e:
        print(f'ERROR: {e}', file=sys.stderr);return 1

if __name__=='__main__':
    sys.exit(main())
