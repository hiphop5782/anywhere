# 준비물 만들기: python -X utf8 tools/seoul/roads/prepare.py <osm 폴더> <작업폴더>
#   <작업폴더>/seoul_ways.json : 저장해 둔 OSM 응답에서 서울의 highway 길만 모음
#   <작업폴더>/ground/dem.*    : 청크 밖 바탕 지형 높이 (seoul-height.png)
import json, glob, os, sys
import numpy as np
from PIL import Image
OSM, OUT = sys.argv[1], sys.argv[2]
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../src/assets/terrain/')
ways = {}
for f in glob.glob(os.path.join(OSM, 'osm_*.json')):
    try: d = json.load(open(f, encoding='utf8'))
    except Exception: continue
    for e in d.get('elements', []):
        if e.get('type') != 'way' or 'geometry' not in e: continue
        g = e['geometry'][0]
        if 37.4 < g['lat'] < 37.72 and 126.75 < g['lon'] < 127.2 and e.get('tags', {}).get('highway'): ways[e['id']] = e
json.dump(list(ways.values()), open(os.path.join(OUT, 'seoul_ways.json'), 'w'))
os.makedirs(os.path.join(OUT, 'ground'), exist_ok=True)
m = json.load(open(R + 'seoul-terrain.json', encoding='utf8'))
im = np.array(Image.open(R + 'seoul-height.png')).astype(int)
e = (im[..., 0] * 256 + im[..., 1] if im.ndim == 3 else im) / m['heightScale'] - m['heightOffset']
(e - m['baseElev']).astype('<f4').tofile(os.path.join(OUT, 'ground/dem.f32'))
json.dump({'x0': m['xMin'], 'z0': -m['yMax'], 'cell': m['heightCell'], 'w': e.shape[1], 'h': e.shape[0]}, open(os.path.join(OUT, 'ground/dem.json'), 'w'))
print(len(ways), 'ways')
