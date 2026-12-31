# 리우: 고도 타일(AWS Terrain Tiles) + OSM(해안선·숲·길·건물) → src/assets/models/rio-site.bin, rio-land.webp, rio-lights.webp
# 작업 폴더에 land.json roads.json b0..b6.json statue.npz (build_rio_statue.py) 가 있어야 함.  python build_rio.py <출력 폴더>
import json, math, struct, sys, os
import numpy as np, cv2
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from rio_dem import grid
OUT = sys.argv[1]; LA, LO, K = -22.95190, -43.21050, 110750; C = 111320 * math.cos(math.radians(LA))
X0, X1, Z0, Z1, ST = -2750, 7000, -6000, 4500, 30          # 가까운 땅
FX0, FX1, FZ0, FZ1, FS = -15950, 18100, -16950, 15900, 150 # 먼 산·만
PX0, PX1, PZ0, PZ1, PS = -440, 220, -300, 300, 5           # 정상 둘레 (가까운 땅 격자에 맞물림)
PPM = 1 / 3.4; TW, TH = round((X1 - X0) * PPM), round((Z1 - Z0) * PPM)
load = lambda f: json.load(open(f, encoding='utf-8'))['elements']
xy = lambda p: ((p['lon'] - LO) * C, -(p['lat'] - LA) * K)
def cached(n, f):
    if not os.path.exists(n): np.save(n, f())
    return np.load(n)
near = cached('near2.npy', lambda: grid(14, X0, X1, Z0, Z1, ST)); far = cached('far2.npy', lambda: grid(11, FX0, FX1, FZ0, FZ1, FS))
for h in (near, far): h[h < -60] = -20
tp = lambda P: np.round((np.array(P) - [X0, Z0]) * PPM * 16).astype(np.int32)
land = load('land.json'); roads = load('roads.json')
def rings(e):
    if e['type'] == 'way': return [[xy(p) for p in e['geometry']]]
    W = [[xy(p) for p in m['geometry']] for m in e.get('members', []) if m['type'] == 'way' and m.get('geometry')]; R = []
    while W:                                              # 조각난 관계 테두리를 이어 붙임
        r = W.pop()
        go = True
        while go and math.dist(r[0], r[-1]) > 0.5:
            go = False
            for i, w in enumerate(W):
                if math.dist(r[-1], w[0]) < 0.5: r += W.pop(i)[1:]; go = True; break
                if math.dist(r[-1], w[-1]) < 0.5: r += W.pop(i)[::-1][1:]; go = True; break
        R.append(r)
    return R
def fill(im, e, v): cv2.fillPoly(im, [tp(r) for r in rings(e) if len(r) > 2], v, cv2.LINE_AA, 4)
# ── 바다: 해안선을 벽으로 세우고 고도 0 근처의 확실한 바다에서 채워 나감
wall = np.zeros((TH, TW), np.uint8)
for e in land:
    if e.get('tags', {}).get('natural') == 'coastline': cv2.polylines(wall, [tp(rings(e)[0])], False, 255, 2, 8, 4)
seed = cv2.resize((near < 0.4).astype(np.uint8), (TW, TH), interpolation=cv2.INTER_NEAREST); seed = cv2.erode(seed, np.ones((61, 61), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats((wall == 0).astype(np.uint8), connectivity=4)
sea = np.zeros((TH, TW), np.uint8)
for i in range(1, n):
    m = lab[st[i][1]:st[i][1] + st[i][3], st[i][0]:st[i][0] + st[i][2]] == i; s = seed[st[i][1]:st[i][1] + st[i][3], st[i][0]:st[i][0] + st[i][2]]
    if s[m].mean() > 0.30: sea[st[i][1]:st[i][1] + st[i][3], st[i][0]:st[i][0] + st[i][2]][m] = 255
for e in land:
    if e.get('tags', {}).get('natural') == 'water': fill(sea, e, 255)
print('sea', (sea > 0).mean().round(3))
# ── 땅 그림 (sRGB)
rs = np.random.default_rng(7); nz = lambda s: gaussian_filter(rs.standard_normal((TH // 4 + 1, TW // 4 + 1)), s)
def noise(s): a = nz(s); a = cv2.resize(a / a.std(), (TW, TH), interpolation=cv2.INTER_CUBIC); return np.clip(a, -2.2, 2.2)[..., None]
n1, n2 = noise(1), noise(7); H = cv2.resize(near, (TW, TH), interpolation=cv2.INTER_CUBIC)
forest = np.zeros((TH, TW), np.uint8); rock = forest.copy(); park = forest.copy(); sand = forest.copy(); pitch = forest.copy(); aero = forest.copy()
for e in land:
    t = e.get('tags', {}); k = t.get('natural'); u = t.get('landuse'); l = t.get('leisure')
    if k in ('wood', 'scrub', 'heath') or u == 'forest': fill(forest, e, 255)
    elif k == 'bare_rock': fill(rock, e, 255)
    elif k == 'beach': fill(sand, e, 255)
    elif u in ('grass', 'recreation_ground') or l in ('park', 'garden', 'golf_course'): fill(park, e, 255)
    elif l == 'pitch': fill(pitch, e, 255)
    elif t.get('aeroway') in ('apron',): fill(aero, e, 255)
B = []
for i in range(7): B += load(f'b{i}.json')
B = list({e['id']: e for e in B if len(e.get('geometry', [])) > 3}.values()); foot = np.zeros((TH, TW), np.uint8)
cv2.fillPoly(foot, [tp([xy(p) for p in e['geometry']]) for e in B], 255, 8, 4) if False else [cv2.fillPoly(foot, [tp([xy(p) for p in e['geometry']])], 255, 8, 4) for e in B]
dens = cv2.GaussianBlur(foot, (0, 0), 22).astype(float) / 255
wild = ((forest > 0) | ((dens < 0.03) & (H > 45)))                         # 이름표 없는 산자락도 숲
wild = cv2.GaussianBlur((wild & (foot == 0)).astype(np.float32), (0, 0), 1.6)[..., None]
img = np.array([146, 140, 129.0]) * (1 + 0.05 * n1 + 0.05 * n2)            # 시가지 바닥
yard = np.clip(1 - dens[..., None] * 3.2, 0, 1) * 0.55; img = img * (1 - yard) + np.array([92, 108, 66.0]) * (1 + 0.1 * n1) * yard
mix = lambda m, c: img * (1 - m) + c * m
img = mix((park[..., None] / 255), np.array([84, 112, 56.0]) * (1 + 0.10 * n1 + 0.08 * n2))
img = mix(wild, np.array([44, 68, 34.0]) * (1 + 0.20 * n1 + 0.16 * n2))
img = mix(rock[..., None] / 255.0, np.array([122, 114, 104.0]) * (1 + 0.10 * n1 + 0.10 * n2))
img = mix(sand[..., None] / 255.0, np.array([231, 214, 178.0]) * (1 + 0.02 * n1)); img = mix(pitch[..., None] / 255.0, np.array([88, 132, 62.0]) * (1 + 0.04 * n2))
img = mix(aero[..., None] / 255.0, np.array([136, 136, 134.0]))
img = mix((foot[..., None] > 0) * 0.55, np.array([150, 122, 104.0]))
img = np.clip(img, 0, 255).astype(np.uint8); lights = np.zeros((TH, TW), np.uint8)
WID = dict(motorway=20, trunk=18, primary=15, secondary=12, tertiary=9.5, residential=7.5, unclassified=6.5, motorway_link=8, trunk_link=8, primary_link=8)
for w in sorted(roads, key=lambda e: WID[e['tags']['highway']]):
    t = w['tags']
    if t.get('tunnel') in ('yes', 'building_passage'): continue
    r = WID[t['highway']]; P = tp([xy(p) for p in w['geometry']]); g = 92 if r > 9 else 104
    cv2.polylines(img, [P], False, (g, g, g + 1), max(2, round(r * PPM)), cv2.LINE_AA, 4); cv2.polylines(lights, [P], False, 255 if r > 9 else 130, 2 if r > 9 else 1, cv2.LINE_AA, 4)
for e in land:
    if e.get('tags', {}).get('aeroway') == 'runway': P = tp(rings(e)[0]); cv2.polylines(img, [P], False, (84, 84, 86), round(42 * PPM), cv2.LINE_AA, 4); cv2.polylines(lights, [P], False, 110, 1, cv2.LINE_AA, 4)
shore = distance_transform_edt(sea == 0); img[sea > 0] = (26, 52, 58)       # 물 밑 (가장자리만 비침)
cv2.imwrite(f'{OUT}/rio-land.webp', img[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 58]); cv2.imwrite('land.png', cv2.resize(img[..., ::-1], None, fx=.45, fy=.45, interpolation=cv2.INTER_AREA))
glow = np.clip(cv2.GaussianBlur(lights, (0, 0), 0.8).astype(float) * 1.3, 0, 255); glow[sea > 0] = 0
cv2.imwrite(f'{OUT}/rio-lights.webp', cv2.resize(glow.astype(np.uint8), (TW // 2, TH // 2), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 45])
# ── 높이: 바다는 바닥으로 내리고, 집이 빽빽한 곳은 건물 잡음을 눌러 평평하게
g = np.arange(X0, X1 + 1, ST), np.arange(Z0, Z1 + 1, ST); at = lambda im, x, z: im[np.clip(((z - Z0) * PPM).astype(int), 0, TH - 1), np.clip(((x - X0) * PPM).astype(int), 0, TW - 1)]
XX, ZZ = np.meshgrid(*g); sm = gaussian_filter(np.minimum(near, 400), 2.2); k = np.clip(at(dens, XX, ZZ) * 4, 0, 1) * np.clip((60 - near) / 40, 0, 1)
near = near * (1 - k) + np.minimum(near, sm) * k
ds = distance_transform_edt(sea > 0) / PPM; inl = at(shore, XX, ZZ) / PPM; dep = at(ds, XX, ZZ); wet = at(sea, XX, ZZ) > 0
near = np.where(wet, -np.clip(1.2 + dep * 0.10, 1.2, 16), np.maximum(near, np.minimum(1.3 + inl * 0.02, 3.5)))
lg = (XX > -900) & (XX < 1500) & (ZZ > 1050) & (ZZ < 3700) & ~wet; near = np.where(lg, np.minimum(near, 3 + inl * 0.35), near)  # 석호 물가: 고도 타일이 물 위를 90m 로 적어 둔 곳
# 물가는 해안선까지의 거리로 높이를 정해 30m 격자에서도 선이 매끈하게 지나가게 (땅·물 쪽 기울기가 같아야 0 이 해안선에 옴)
bl = np.clip((inl - 32) / 30, 0, 1); near = np.where(wet, np.where(dep < 35, -0.06 * dep - 0.02, near), 0.06 * inl * (1 - bl) + near * bl)
mr = np.hypot(XX + 2030, ZZ + 4440); lv = float(np.median(near[mr < 170])); f = np.clip((290 - mr) / 90, 0, 1); near = near * (1 - f) + lv * f  # 마라카낭 터를 평평하게
# 슈거로프: 고도 자료(30m)가 뭉갠 꼭대기를 실제 높이 396m 로, 우르카 언덕 220m
for (px, pz, top, r) in ((5530, -262, 396, 170), (4735, -60, 220, 150)):
    d = np.hypot(XX - px, ZZ - pz); m = near[d < r].max(); near += np.where(d < r, (top - m) * np.clip(1 - (d / r) ** 2, 0, 1) ** 1.2, 0)
from scipy.ndimage import median_filter
fm = median_filter(far, 5); far = np.where(np.abs(far - fm) > 190, fm, far)  # 고도 타일의 튀는 값(1,127m 짜리 뾰족탑)을 주변 값으로
far = np.where(far < 1.0, -14, far)
far_at = lambda x, z: map_coordinates(far, [(z - FZ0) / FS, (x - FX0) / FS], order=1, mode='nearest')
# 가까운 땅 테두리는 먼 땅의 모서리 선 위로
edge = np.minimum.reduce([XX - X0, X1 - XX, ZZ - Z0, Z1 - ZZ]); f = np.clip(1 - edge / 240, 0, 1); near = near * (1 - f) + far_at(XX, ZZ) * f
near_at = lambda x, z: map_coordinates(near, [(z - Z0) / ST, (x - X0) / ST], order=1, mode='nearest')
# ── 정상: 건물 바닥 높이(OSM ele)와 전망대 높이를 못으로 박고 주위를 끌어올림. 남·동쪽은 바위 절벽
PX, PZ = np.meshgrid(np.arange(PX0, PX1 + 1, PS), np.arange(PZ0, PZ1 + 1, PS)); patch = map_coordinates(near, [(PZ - Z0) / ST, (PX - X0) / ST], order=3, mode='nearest')
PIN = [(4, 3, 697, 19), (12, 2, 696, 12), (24, -1, 690, 8), (38, -3, 689, 9), (52, -6, 688, 9), (-14, 8, 693, 11), (-24, 14, 687, 13), (-27, 4, 685, 9), (-40, 6, 678, 9), (-48, 3, 667, 9), (-60, 14, 666, 12), (-66, 28, 663, 12), (-59, 39, 662, 8), (-10, -29, 661, 9), (8, -29, 662, 10), (-22, -21, 660.5, 8), (-40, -18, 657, 9),
       (-62, -8, 663, 10), (-86, -10, 653, 10), (-86, 1, 658, 9), (-103, 11, 653, 13), (-118, 8, 652, 12), (-140, 8, 648, 12), (-145, -22, 645, 14), (-95, 28, 653, 10), (-120, -30, 643, 12), (-85, -36, 640, 10), (-185, -5, 628, 18), (-215, -30, 612, 18)]
base = patch.copy(); num = np.zeros_like(patch); den = np.zeros_like(patch) + 0.02; top = -1e9 * np.ones_like(patch)
for x, z, h, r in PIN:
    d = np.hypot(PX - x, PZ - z); w = np.exp(-(d / (r * 1.25)) ** 2) + 0.004 * np.exp(-(d / 70) ** 2); num += w * h; den += w
    south = np.clip((PZ - z) / np.maximum(d, 1), 0, 1); top = np.maximum(top, h - np.maximum(d - r, 0) * (1.15 + 1.6 * south ** 2))
plate = num / den; near_pin = np.min([np.hypot(PX - x, PZ - z) - r for x, z, h, r in PIN], 0); m = 1 / (1 + np.exp(near_pin / 2.2))
patch = np.maximum(patch, top); patch = patch * (1 - m) + np.where(den > 0.3, plate, patch) * m
rough = gaussian_filter(rs.standard_normal(patch.shape), 1.3); patch += rough / rough.std() * 1.1 * (1 - m)
ed = np.minimum.reduce([PX - PX0, PX1 - PX, PZ - PZ0, PZ1 - PZ]); f = np.clip(1 - ed / 60, 0, 1); f = f * f * (3 - 2 * f); patch = patch * (1 - f) + near_at(PX, PZ) * f
print('summit', patch.max().round(1), 'patch at 0,0', patch[60, 88].round(1))
# ── 건물: 가장 작은 네모로 줄임, 큰 것부터
R = []; num_ = lambda s: float(''.join(c for c in str(s) if c in '0123456789.') or 0)
for e in B:
    t = e['tags']; P = np.array([xy(p) for p in e['geometry']], np.float32); (cx, cz), (w, d), a = cv2.minAreaRect(P); A = cv2.contourArea(P)
    if A < 45 or not (X0 + 60 < cx < X1 - 60 and Z0 + 60 < cz < Z1 - 60) or math.hypot(cx, cz) < 150: continue
    if t.get('leisure') == 'stadium' or t.get('building') in ('stadium', 'roof') or math.hypot(cx + 2030, cz + 4440) < 190: continue
    h = num_(t.get('height', 0)) if t.get('height') else num_(t.get('building:levels', 0)) * 3.1
    if h <= 0: h = 5 + min(14, A / 90)
    s = math.sqrt(A / max(w * d, 1)); R.append((A * min(h, 60) ** 1.3, cx, cz, w * s, d * s, a, min(h, 200), A))
R.sort(reverse=True); R = R[:42000]; rec = np.zeros((len(R), 4), np.uint16)
for i, (_, cx, cz, w, d, a, h, A) in enumerate(R):
    rec[i] = (round((cx - X0) * 6), round((cz - Z0) * 6), min(255, round(w * 2)) | min(255, round(d * 2)) << 8, round((a % 180) / 180 * 255) | min(255, round(h)) << 8)
print('buildings', len(B), '->', len(R), 'height tag', sum('height' in e['tags'] for e in B))
# ── 나무 심을 자리: 정상 둘레의 숲 (바위·길·건물·가파른 곳은 뺌)
gy, gx = np.gradient(patch, PS); slope = np.hypot(gx, gy); T = []
def clear(x, z): return min(math.hypot(x - a, z - b) - r for a, b, _, r in PIN[:26]) < 1.0
rd = [xy(p) for e in load('summit.json') if e.get('tags', {}).get('highway') in ('unclassified', 'residential') for p in e.get('geometry', [])]
rl = [[xy(p) for p in e['geometry']] for e in load('summit.json') if e.get('tags', {}).get('railway') == 'narrow_gauge'][0] if any(e.get('tags', {}).get('railway') == 'narrow_gauge' for e in load('summit.json')) else [xy(p) for e in load('summit.json') if e.get('tags', {}).get('rack') for p in e['geometry']]
def dens_line(L, s=4): return [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(L, L[1:]) for t in np.arange(0, 1, s / max(s, math.dist(a, b)))]
keep = np.array(dens_line(rl) + [q for e in load('summit.json') if e.get('tags', {}).get('highway') in ('unclassified', 'residential') for q in dens_line([xy(p) for p in e['geometry']])])
r2 = np.random.default_rng(3)
for _ in range(60000):
    if len(T) >= 7000: break
    a, q = r2.random() * 6.283, 1100 * r2.random() ** 0.72; x, z = -60 + math.cos(a) * q, math.sin(a) * q
    if at(rock, np.array(x), np.array(z)) or at(sea, np.array(x), np.array(z)) or at(foot, np.array(x), np.array(z)) or wild[int((z - Z0) * PPM), int((x - X0) * PPM), 0] < 0.6 or clear(x, z) or np.hypot(*(keep - [x, z]).T).min() < 6: continue
    if PX0 < x < PX1 and PZ0 < z < PZ1 and slope[int((z - PZ0) / PS), int((x - PX0) / PS)] > 1.35: continue
    T.append((round((x - X0) * 6), round((z - Z0) * 6)))
T.sort(key=lambda t: math.hypot(t[0] / 6 + X0, t[1] / 6 + Z0)); T = np.array(T, np.uint16)
# ── 바위 표시(정상 조각 꼭짓점마다)
rk = np.clip(at(rock, PX, PZ) / 255 * 200 + np.clip((slope - 1.3) * 160, 0, 200), 0, 255).astype(np.uint8)
S = np.load('statue.npz'); parts = {}
blobs = [('near', np.round(near * 10).astype(np.int16)), ('far', np.round(far * 10).astype(np.int16)), ('patch', np.round(patch * 10).astype(np.int16)), ('rock', rk), ('bld', rec), ('tree', T), ('rail', np.round(np.array(rl) * 10).astype(np.int16))]
for k in ('body', 'head', 'handL', 'handR'):
    V, N, Q = S[k + 'V'], S[k + 'N'], S[k + 'Q']; blobs += [(k + 'V', np.round(V * 1000).astype(np.int16)), (k + 'N', np.round(N * 127).astype(np.int8)), (k + 'Q', Q.astype(np.uint16))]
head, off, data = {}, 0, b''
for k, a in blobs:
    b = a.tobytes(); b += b'\0' * (-len(b) % 4); head[k] = [off, a.size, a.dtype.name, *a.shape]; off += len(b); data += b
head['meta'] = dict(near=[X0, Z0, ST], far=[FX0, FZ0, FS], patch=[PX0, PZ0, PS])
j = json.dumps(head).encode(); j += b' ' * (-len(j) % 4); open(f'{OUT}/rio-site.bin', 'wb').write(struct.pack('<I', len(j)) + j + data)
print({k: v[1:] for k, v in head.items() if k != 'meta'}, 'trees', len(T), 'bin', off)
