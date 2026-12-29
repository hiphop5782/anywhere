"""오사카성 둘레 1.5km 실제 배치 굽기: OSM(osm_jp_osaka_castle.json) + 5m 표고(dem5_osaka.json) → src/data/osaka.js

좌표는 모델 로컬 m 의 10배 정수 (x 동, z 남). © OpenStreetMap contributors (ODbL), 표고 国土地理院
사용: python tools/japan/bake_osaka.py <자료 폴더>
"""
import json, math, re, sys
from collections import deque
from pathlib import Path

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parents[2] / "src" / "data" / "osaka.js"
LAT0, LON0, BASE = 34.6873, 135.5259, 2.0
X0, X1, Z0, Z1 = -640.0, 860.0, -860.0, 700.0
CELL = 6.0
K = 111320.0
C = math.cos(math.radians(LAT0))
els = json.loads((SRC / "osm_jp_osaka_castle.json").read_text(encoding="utf-8"))["elements"]
dem = json.loads((SRC / "dem5_osaka.json").read_text(encoding="utf-8"))
coarse = json.loads((SRC / "elev_jp_osaka_castle.json").read_text(encoding="utf-8"))

loc = lambda g: [((p["lon"] - LON0) * K * C, -(p["lat"] - LAT0) * K) for p in g]
flat = lambda q: [int(round(v * 10)) for p in q for v in p]


def num(s, d=0.0):
    m = re.search(r"[\d.]+", str(s or ""))
    return float(m.group()) if m else d


def near(q, m=0.0):
    return any(X0 - m < x < X1 + m and Z0 - m < z < Z1 + m for x, z in q)


def area(q):
    return sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q))) / 2


def ccw(q):
    q = q[:-1] if q[0] == q[-1] else q
    return q if area(q) > 0 else q[::-1]


def inside(x, z, q):
    c = False
    j = len(q) - 1
    for i in range(len(q)):
        if (q[i][1] > z) != (q[j][1] > z) and x < (q[j][0] - q[i][0]) * (z - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]:
            c = not c
        j = i
    return c


# 물이 없는 마른 해자(空堀): 표고에서 읽은 윤곽
DRY = [
    [(-150, 63), (-108, 60), (-96, 57), (-124, 80), (-124, 201), (-96, 206), (-91, 240), (-26, 236), (-26, 264), (-120, 264), (-123, 229), (-150, 229)],
    [(-5, 236), (105, 229), (112, 214), (147, 217), (147, 228), (107, 265), (-5, 264)],
]
MOAT = {375025972: 6.3, 37401880: 7.4, 37401883: 1.7, 37401884: 1.7, 154410769: 11.2}  # 물 높이 (로컬 m)
SKIP_WATER = {303446431, 240797872, 240797882, 19261262}

blds, roads, paths, waters, green, rails, expy, plaza, yard = [], [], [], [], [], [], [], [], []
WIDTH = {"trunk": 3.3, "primary": 3.3, "secondary": 3.3, "tertiary": 3.3}
KNOWN = {41758955: 157, 42031164: 125, 176306980: 24}
for e in els:
    t = e.get("tags", {})
    geos = [loc(e["geometry"])] if "geometry" in e else [loc(m["geometry"]) for m in e.get("members", []) if m.get("role") == "outer" and "geometry" in m]
    layer = int(num(t.get("layer"))) * (-1 if str(t.get("layer", "")).startswith("-") else 1)
    br = bool(t.get("bridge")) and t.get("bridge") != "no"
    for q in geos:
        if len(q) < 2 or not near(q, 30):
            continue
        closed = q[0] == q[-1] and len(q) > 3
        if t.get("building") and near(q) and closed:
            p = ccw(q)
            a = area(p)
            roof = t["building"] == "roof"
            h = KNOWN.get(e["id"]) or num(t.get("height")) or num(t.get("building:levels")) * 3.7 or (4 if roof else 7 if a < 90 else 11 if a < 260 else 16)
            blds.append([e["id"], int(round(h * 10)), t["building"], flat(p)])
        hw = (t.get("highway") or "").replace("_link", "")
        one = t.get("oneway") == "yes"
        if hw in WIDTH and not t.get("tunnel"):
            ln = num(t.get("lanes"), 2 if one and hw == "primary" else 1 if one else 2) or 2
            roads.append([1, int(round((ln * WIDTH[hw] + 1.2) * 10)), int(ln), int(one), layer if br else 0, flat(q)])
        elif hw in ("residential", "unclassified", "living_street", "service") and layer >= 0 and not t.get("tunnel"):
            roads.append([2, 34 if hw == "service" else 50, 1, int(one), layer if br else 0, flat(q)])
        elif hw == "motorway" and not t.get("tunnel"):
            expy.append([layer if br else 0, int(t["highway"] == "motorway"), flat(q)])
        elif hw in ("pedestrian", "footway", "path", "steps") and layer >= 0 and not t.get("tunnel") and not t.get("indoor"):
            if closed and (hw == "pedestrian" or t.get("area") == "yes"):
                plaza.append(flat(ccw(q)))
            else:
                w = {"pedestrian": 60, "footway": 26, "path": 20, "steps": 30}[hw]
                paths.append([w, layer if br else 0, int(t.get("footway") == "crossing"), int(hw == "steps"), flat(q)])
        if t.get("railway") == "rail" and not t.get("tunnel") and not t.get("service") and layer >= 0:
            n = t.get("name", "")
            rails.append([1 if "環状" in n else 2 if "京阪" in n else 3, layer if br else 0, flat(q)])
        if t.get("railway") == "rail" and t.get("service") and not t.get("tunnel") and layer == 0:
            yard.append(flat(q))
        if closed:
            k = 0
            if t.get("landuse") == "forest" or t.get("natural") in ("wood", "scrub"):
                k = 2
            elif t.get("landuse") == "grass" or t.get("leisure") == "garden":
                k = 1
            elif t.get("leisure") == "park":
                k = 3
            elif t.get("leisure") == "pitch":
                k = 4
            if k:
                green.append([k, e["id"] if k in (1, 4) else 0, flat(ccw(q))])
        if t.get("natural") == "water" and closed and e["id"] not in SKIP_WATER:
            p = ccw(q)
            m = MOAT.get(e["id"])
            waters.append([1 if m is not None else 0 if t.get("water") == "river" or area(p) > 6000 else 2, int(round((m or 0) * 10)), p])
for p in DRY:
    waters.append([3, 0, ccw([tuple(map(float, v)) for v in p + [p[0]]])])

# ── 표고: 해자·강 둘레의 비탈까지 비운 뒤 가장 가까운 땅 높이로 채움 → 돌담 윗변이 평평해짐
W, H, ST = dem["w"], dem["h"], dem["st"]
g = dem["g"][:]
raw = dem["g"]


def clear(p, r):
    xs, zs = [a for a, _ in p], [b for _, b in p]
    for j in range(max(0, int((min(zs) - r - dem["z0"]) / ST)), min(H, int((max(zs) + r - dem["z0"]) / ST) + 2)):
        z = dem["z0"] + j * ST
        for i in range(max(0, int((min(xs) - r - dem["x0"]) / ST)), min(W, int((max(xs) + r - dem["x0"]) / ST) + 2)):
            x = dem["x0"] + i * ST
            if g[j * W + i] is None:
                continue
            hit = inside(x, z, p)
            if not hit:
                for k in range(len(p)):
                    a, b = p[k], p[(k + 1) % len(p)]
                    dx, dz = b[0] - a[0], b[1] - a[1]
                    u = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / ((dx * dx + dz * dz) or 1)))
                    if math.hypot(a[0] + dx * u - x, a[1] + dz * u - z) < r:
                        hit = True
                        break
            if hit:
                g[j * W + i] = None


for kind, _, p in waters:
    if near(p, 40):
        clear(p, {0: 7, 1: 8.5, 2: 2, 3: 7.5}[kind])
src = list(range(W * H))
dq = deque(i for i in range(W * H) if g[i] is not None)
seen = [v is not None for v in g]
while dq:
    c = dq.popleft()
    i, j = c % W, c // W
    for a, b in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)):
        if 0 <= a < W and 0 <= b < H and not seen[b * W + a]:
            seen[b * W + a] = True
            g[b * W + a] = g[c]
            dq.append(b * W + a)


def samp(x, z):
    u, v = (x - dem["x0"]) / ST, (z - dem["z0"]) / ST
    i, j = min(W - 2, max(0, int(u))), min(H - 2, max(0, int(v)))
    a, b = u - i, v - j
    return (g[j * W + i] * (1 - a) + g[j * W + i + 1] * a) * (1 - b) + (g[(j + 1) * W + i] * (1 - a) + g[(j + 1) * W + i + 1] * a) * b


nx, nz = int((X1 - X0) / CELL), int((Z1 - Z0) / CELL)
grid = []
for j in range(nz + 1):
    prev = 0
    for i in range(nx + 1):
        x, z = X0 + i * CELL, Z0 + j * CELL
        h = samp(x, z)
        if -24 < x < 15 and -32 < z < 14:
            h = 31.2  # 천수대 자리는 본성 바닥 높이 (돌대는 따로 지음)
        v = int(round((h - BASE) * 10))
        grid.append(v - prev)
        prev = v
el = [max(-1.0, min(v, 32.0 if math.hypot(coarse["x_min"] + (i % 32) * 85.806, coarse["y_max"] - (i // 32) * 85.806) < 120 else 99)) for i, v in enumerate(coarse["elevations"])]
data = {
    "box": [X0, Z0, X1, Z1], "cell": CELL, "nx": nx, "nz": nz, "dh": grid,
    "elev": {"x0": coarse["x_min"], "x1": coarse["x_max"], "n": 32, "h": [int(round((v - BASE) * 10)) for v in el]},
    "buildings": blds, "roads": roads, "paths": paths, "plaza": plaza,
    "waters": [[k, y, flat(p)] for k, y, p in waters], "green": green, "rails": rails, "yard": yard, "expy": expy,
}
OUT.write_text(
    "// 오사카성 둘레 실제 배치 (tools/japan/bake_osaka.py 로 구움. 손으로 고치지 말 것)\n"
    "// 좌표 = 모델 로컬 m × 10 (x 동, z 남). © OpenStreetMap contributors (ODbL), 표고 国土地理院 DEM5A\n"
    "export const OSAKA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8", newline="\n")
print({k: len(v) for k, v in data.items() if isinstance(v, list)}, OUT.stat().st_size // 1024, "KB")
