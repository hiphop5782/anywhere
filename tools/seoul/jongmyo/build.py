"""종묘 배치 자료: OpenStreetMap 윤곽(ODbL) → src/data/jongmyo.js
python tools/seoul/jongmyo/build.py <network.json> <원본 trails.f32 묶음 폴더(없어도 됨)>"""
import json, math, sys, random
import numpy as np
from matplotlib.path import Path
D = 'tools/seoul/jongmyo/'
O = {b['id']: b for b in json.load(open(D + 'osm-ways.json', encoding='utf8'))}
RING = np.array(json.load(open(D + 'osm-ring.json')))
NET = json.load(open(sys.argv[1], encoding='utf8'))
SPLIT = -2480  # 북쪽은 창덕궁 구역, 남쪽은 을지로·종로 구역
# 이름: 정전·영녕전은 따로 지음. gate=문, open=기둥만, wall=막힌 채, hall=창호
KIND = {170403782: 'gate3', 170403786: 'gate3', 170403796: 'gate3', 170403781: 'gate', 382428482: 'gate', 382428477: 'gate', 382428478: 'gate',
        170403790: 'gongsin', 170403807: 'closed', 382428479: 'openW', 382428476: 'closed', 382428474: 'closed', 382428480: 'openW',
        382428483: None, 382428484: 'gate', 1488534054: 'gate', 170403802: None, 170403828: None, 170403820: None, 170403795: None}
halls = []
def rect(b): return [b['cx'], b['cz'], b['w'], b['d'], b['yaw']]
for i, b in O.items():
    if b['k'] != 'b': continue
    k = KIND.get(i, 'hall')
    if k: halls.append(rect(b) + [k])
def wing(a, b, d, side):  # 바깥 변 a→b 를 따라 안쪽으로 폭 d
    a, b = np.array(a), np.array(b); u = (b - a) / np.hypot(*(b - a)); n = np.array([-u[1], u[0]]) * side; c = (a + b) / 2 + n * d / 2
    return [round(float(c[0]), 1), round(float(c[1]), 1), round(float(np.hypot(*(b - a))), 1), d, round(math.atan2(u[1], u[0]), 3), 'hall']
halls += [wing((590.4, -2623.7), (599.0, -2649.6), 5.6, -1), wing((571.2, -2630.1), (584.9, -2625.6), 5.2, -1), wing((593.6, -2651.4), (579.8, -2656.0), 5.3, -1)]
halls += [wing((610.6, -2382.6), (607.5, -2398.3), 8, -1), wing((597.0, -2379.9), (603.0, -2381.1), 5.8, -1)]
# 앞면(마당 쪽)이 +z 가 되게 방향 정리
FACE = {}
def corners(h, m=0):
    c, s = math.cos(h[4]), math.sin(h[4]); a, b = h[2] / 2 + m, h[3] / 2 + m
    return [(h[0] + c * p - s * q, h[1] + s * p + c * q) for p, q in((-a, -b), (a, -b), (a, b), (-a, b))]
def flip(h, tx, tz):
    if -math.sin(h[4]) * (tx - h[0]) + math.cos(h[4]) * (tz - h[1]) < 0: h[4] = round(h[4] + math.pi, 3)
COURTS = [(505, -2605), (393, -2738), (561, -2529), (583, -2640), (590, -2441)]
for h in halls:
    t = min(COURTS, key=lambda c: math.dist(c, h[:2]))
    if math.dist(t, h[:2]) > 80 or 'gate' in h[5]: t = (h[0], h[1] + 50)
    flip(h, *t)
big = [rect(O[170403802]), rect(O[170403828])]
blocks = [Path(corners(h, .1)) for h in halls + big]
def pieces(line, close, step=1.0, gaps=()):
    P = [np.array(p, float) for p in line] + ([np.array(line[0], float)] if close else [])
    out = []
    for a, b in zip(P, P[1:]):
        L = np.hypot(*(b - a)); n = max(1, round(L / step)); run = None
        for i in range(n):
            q0, q1 = a + (b - a) * i / n, a + (b - a) * (i + 1) / n; m = (q0 + q1) / 2
            ok = not any(k.contains_point(m) for k in blocks) and not any(math.dist(m, g[:2]) < g[2] for g in gaps)
            if ok and run is None: run = q0
            if (not ok or i == n - 1) and run is not None:
                e = q1 if ok else q0
                if np.hypot(*(e - run)) > .6: out.append([round(float(v), 1) for v in (*run, *e)])
                run = None
    return out
court = [pieces(O[i]['pts'], True) for i in (170403817, 170403830, 382428456)]
# 바깥 담: 찻길 위에 얹히면 안쪽으로 밀어 넣음
roads = []
for r in NET['roads']:
    p = np.array(r['p'])[:, [0, 2]]
    if p[:, 0].max() < 250 or p[:, 0].min() > 790 or p[:, 1].max() < -2960 or p[:, 1].min() > -2290 or r.get('ly', 0) < 0: continue
    roads.append((p, max(3.2, r.get('ln', 2) * 1.75) + 1))
def onroad(q, m=0):
    for p, h in roads:
        a, b = p[:-1], p[1:]; d = b - a; t = np.clip(((q - a) * d).sum(1) / np.maximum((d ** 2).sum(1), 1e-9), 0, 1)
        if np.hypot(*(a + d * t[:, None] - q).T).min() < h + m: return True
    return False
R = RING if np.hypot(*(RING[0] - RING[-1])) > .5 else RING[:-1]
pts = []
for a, b in zip(R, np.roll(R, -1, 0)):
    n = max(1, round(np.hypot(*(b - a)) / 8)); pts += [a + (b - a) * i / n for i in range(n)]
P = np.array(pts); T = np.roll(P, -1, 0) - np.roll(P, 1, 0); N = np.stack([-T[:, 1], T[:, 0]], 1) / np.hypot(*T.T)[:, None]
RP = Path(RING)
if not RP.contains_point(P[40] + N[40] * 3): N = -N
push = np.array([next((s for s in range(0, 15) if not onroad(p + n * s)), 0) for p, n in zip(P, N)], float)
push = np.array([max(push[i - 1], push[i], push[(i + 1) % len(push)]) for i in range(len(push))]); push = (np.roll(push, 1) + push * 2 + np.roll(push, -1)) / 4
W = P + N * (push[:, None] + .6)
ring = pieces(W.tolist(), True, 1, [(564, -2331, 7.6), (579, -2860, 3)])
print('담이 찻길에 걸린 조각', sum(onroad(np.array([(w[0] + w[2]) / 2, (w[1] + w[3]) / 2]), -1) for w in ring), '/', len(ring), 'push max', push.max())
# 숲: OSM 나무 구역 안에서 전각·마당·길을 피해 심음
woods = [Path(b['pts']) for b in O.values() if b['k'] == 'o' and b['t'].get('natural') == 'wood']
avoid = [Path(corners(h, 5)) for h in halls + big] + [Path(O[i]['pts']).transformed(__import__('matplotlib').transforms.Affine2D()) for i in (170403817, 170403830, 382428456)]
trail = np.fromfile(sys.argv[2], '<f4').reshape(-1, 3, 3)[:, :, [0, 2]] if len(sys.argv) > 2 else np.zeros((0, 3, 2))
WP = Path(W); rng = random.Random(7); cell = {}; trees = []; G = 6.8
tc = [Path(t) for t in trail if RP.contains_point(t.mean(0)) or RP.contains_point(t[0])]
tb = np.array([[*t.vertices.min(0) - 3, *t.vertices.max(0) + 3] for t in tc]) if tc else np.zeros((0, 4))
for _ in range(30000):
    q = np.array([rng.uniform(284, 748), rng.uniform(-2933, -2320)])
    if not WP.contains_point(q) or not any(w.contains_point(q) for w in woods) or any(a.contains_point(q) for a in avoid): continue
    if min(np.abs(W - q).sum(1)) < 4: continue
    c = (int(q[0] // G), int(q[1] // G))
    if any(math.dist(q, t) < G for i in(-1, 0, 1) for j in(-1, 0, 1) for t in cell.get((c[0] + i, c[1] + j), [])): continue
    near = np.nonzero((tb[:, 0] < q[0]) & (tb[:, 2] > q[0]) & (tb[:, 1] < q[1]) & (tb[:, 3] > q[1]))[0]
    if any(tc[k].contains_point(q + d) for k in near for d in((0, 0), (2.5, 0), (-2.5, 0), (0, 2.5), (0, -2.5))): continue
    cell.setdefault(c, []).append(tuple(q)); trees.append([round(float(q[0])), round(float(q[1]))])
js = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
half = lambda L, f: [[x for x in L if f(x) < SPLIT], [x for x in L if f(x) >= SPLIT]]
quad = [[[537.2, -2553.3], [416.7, -2603.7], [450.7, -2685.1], [566.8, -2636.6]], [[405, -2693.6], [339.5, -2730.2], [373.3, -2790.7], [438.8, -2754.2]], [[544.3, -2522.9], [553, -2548.1], [585.7, -2536.9], [577.1, -2511.7]]]
open('src/data/jongmyo.js', 'w', encoding='utf8').write(
    '// tools/seoul/jongmyo/build.py 가 만듦. 배치: © OpenStreetMap contributors (ODbL). [북쪽 구역, 남쪽 구역]\n'
    f'export const HALLS = {js(half(halls, lambda h: h[1]))};\nexport const COURT_WALLS = {js(court)};\nexport const COURTS = {js(quad)};\n'
    f'export const RING_WALL = {js(half(ring, lambda w: (w[1] + w[3]) / 2))};\nexport const PRECINCT = {js([[round(float(a), 1), round(float(b), 1)] for a, b in RING])};\nexport const TREES = {js(half(trees, lambda t: t[1]))};\n')
print('전각', len(halls), '나무', len(trees), '담', len(ring), [len(c) for c in court])
