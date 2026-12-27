"""서대문독립공원(독립문·서대문형무소) 배치 자료: OpenStreetMap 윤곽(ODbL) → src/data/independence-park.js
python tools/seoul/independence/build.py <network.json>"""
import json, math, random, sys
import numpy as np
from matplotlib.path import Path
D = 'tools/seoul/independence/'
O = {o['id']: o for o in json.load(open(D + 'osm.json', encoding='utf8'))}
def rect(p):  # 가장 작은 둘레 사각형 [cx, cz, 긴 변, 짧은 변, 긴 변 방향]
    P = np.array(p, float); best = None
    for a, b in zip(P, np.roll(P, -1, 0)):
        if math.dist(a, b) < .5: continue
        t = math.atan2(b[1] - a[1], b[0] - a[0]); R = np.array([[math.cos(t), math.sin(t)], [-math.sin(t), math.cos(t)]]); q = P @ R.T
        lo, hi = q.min(0), q.max(0); w, d = hi - lo; c = (lo + hi) / 2 @ R
        if best is None or w * d < best[0]: best = (w * d, c, w, d, t)
    _, c, w, d, t = best
    if d > w: w, d, t = d, w, t + math.pi / 2
    t = (t + math.pi / 2) % math.pi - math.pi / 2
    return [round(float(v), 1) for v in (*c, w, d)] + [round(t, 3)]
B = dict(gate=777660094, dokripgwan=777652962, main=196064790, center=196064787, link=196064789, b9=196064794, b10=196064796, b11=196064800, b12=196064788, work=196064797,
         women=777882486, womenwork=196064801, kitchen=607879742, exec=607879740, hansen=1564887981)
rects = {k: rect(O[i]['p']) for k, i in B.items()}
poly = lambda i: [[round(a, 1), round(b, 1)] for a, b in (O[i]['p'][:-1] if O[i]['p'][0] == O[i]['p'][-1] else O[i]['p'])]
WALL = poly(447956855)
yard = Path(WALL + [WALL[0]])
box = lambda p: -2900 < np.mean([a[0] for a in p]) < -2500 and -2760 < np.mean([a[1] for a in p]) < -2325
paved, grass, woods = [], [], []
for o in O.values():
    t, p = o['t'], o['p']
    if o['ty'] == 'node' or len(p) < 4 or p[0] != p[-1] or not box(p): continue
    if t.get('highway') == 'pedestrian' and t.get('area') == 'yes': paved.append(poly(o['id']))
    elif t.get('landuse') == 'grass' or (t.get('leisure') == 'garden' and p[0][1] > -2380): grass.append(poly(o['id']))
    elif t.get('landuse') == 'forest' or t.get('natural') == 'wood': woods.append(poly(o['id']))
ponds = [poly(i) for i in (777660089, 777660090, 1565059819)]
# 옛 상자 건물 지울 자리: 새로 짓는 건물과 공원 안 작은 건물(윤곽 + 3m)
gone = [O[i]['p'] for i in B.values()] + [o['p'] for o in O.values() if o['id'] in (1564874090, 1564887982, 1565059818, 1564887983, 1565059823, 1565075254, 1565078068, 1565083661, 1565047218, 607879741, 1565036849, 320796135, 320796138)]
clear = []
for p in gone:
    c = rect(p); a, b, s, k = c[2] / 2 + 3, c[3] / 2 + 3, math.sin(c[4]), math.cos(c[4])
    clear.append([[round(c[0] + k * u - s * v, 1), round(c[1] + s * u + k * v, 1)] for u, v in ((-a, -b), (a, -b), (a, b), (-a, b))])
# 나무: 지도의 숲 구역. 길·건물·찻길은 피함
roads = [(np.array(r['p'])[:, [0, 2]], max(3.2, r.get('ln', 2) * 1.75) + 2.5) for r in json.load(open(sys.argv[1], encoding='utf8'))['roads'] if any(-2960 < q[0] < -2440 and -2800 < q[2] < -2260 for q in r['p'])]
def onroad(q):
    for p, h in roads:
        a, b = p[:-1], p[1:]; d = b - a; t = np.clip(((q - a) * d).sum(1) / np.maximum((d ** 2).sum(1), 1e-9), 0, 1)
        if np.hypot(*(a + d * t[:, None] - q).T).min() < h: return True
    return False
solid = [Path(c) for c in clear] + [Path(p) for p in paved + ponds] + [Path(o['p']) for o in O.values() if 'building' in o['t'] and len(o['p']) > 3]
# 독립문 앞뒤 길과 동상·기념탑·독립관 앞은 트이게
G = rects['gate']; gx, gz = -math.sin(G[4]), math.cos(G[4])
def view(q):
    dx, dz = q[0] - G[0], q[1] - G[1]
    return (-70 < dx * gx + dz * gz < 60 and abs(dx * gz - dz * gx) < 13) or any(math.dist(q, c[:2]) < c[2] for c in ((-2579.5, -2400, 9), (-2657, -2480, 9), (-2641, -2499, 16), (-2632, -2452, 16), (-2760, -2441, 16), (-2760, -2590, 14)))
rng = random.Random(5); trees = []
def plant(polys, gap, n, kind):
    for P in polys:
        A = np.array(P); lo, hi = A.min(0), A.max(0); W = Path(P + [P[0]])
        for _ in range(int((hi - lo).prod() / gap / gap * n)):
            q = [rng.uniform(lo[0], hi[0]), rng.uniform(lo[1], hi[1])]
            if W.contains_point(q) and not view(q) and not any(s.contains_point(q) for s in solid) and all(math.dist(q, t[:2]) > gap for t in trees) and not onroad(np.array(q)): trees.append([round(q[0], 1), round(q[1], 1), kind if kind < 2 else int(rng.random() < .35)])
plant(woods, 6.5, 12, 2)
out = grass[:]
plant([g for g in grass if not yard.contains_point(np.mean(g, 0))], 13, 8, 1)
J = lambda v: json.dumps(v, separators=(',', ':'))
open('src/data/independence-park.js', 'w', encoding='utf8', newline='\n').write('// tools/seoul/independence/build.py 가 만듦. 배치: © OpenStreetMap contributors (ODbL)\n' + ''.join(f'export const {k} = {J(v)};\n' for k, v in dict(
    RECTS=rects, WALL=WALL, FENCES=[poly(1565059817), poly(1565064658)], PAVED=paved, GRASS=grass, PONDS=ponds, MEMORIAL=poly(1564874090), EXERCISE=poly(1564887982), CLEAR=clear, TREES=trees).items()))
for k, v in rects.items(): print(k, v)
print('main', poly(B['main'])); print('fence', poly(1565059817), poly(1565064658)); print('paved', len(paved), 'grass', len(grass), 'woods', len(woods), 'trees', len(trees))
