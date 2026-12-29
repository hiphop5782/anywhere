"""교토 히가시야마(기요미즈데라~지온인) 실제 배치 굽기: OSM(osm_jp_kyoto_kiyomizu.json) + 5m 표고(dem5_kyoto.json) → src/data/kyoto.js

좌표는 모델 로컬 m 의 10배 정수 (x 동, z 남). 집은 네모 조각 [가운데 x, z, 길 쪽 폭, 깊이, 방향(도×10), 층, 종류] 로 바꿔 담음.
© OpenStreetMap contributors (ODbL), 표고 国土地理院
사용: python tools/japan/bake_kyoto.py <자료 폴더>
"""
import json, math, re, sys
from collections import defaultdict
from pathlib import Path

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parents[2] / "src" / "data" / "kyoto.js"
LAT0, LON0, BASE = 34.9968, 135.7785, 30.0
X0, X1, Z0, Z1 = -470.0, 790.0, -980.0, 430.0
CELL = 6.0
K = 111320.0
C = math.cos(math.radians(LAT0))
els = json.loads((SRC / "osm_jp_kyoto_kiyomizu.json").read_text(encoding="utf-8"))["elements"]
dem = json.loads((SRC / "dem5_kyoto.json").read_text(encoding="utf-8"))
coarse = json.loads((SRC / "elev_jp_kyoto_kiyomizu.json").read_text(encoding="utf-8"))
loc = lambda g: [((p["lon"] - LON0) * K * C, -(p["lat"] - LAT0) * K) for p in g]
flat = lambda q: [int(round(v * 10)) for p in q for v in p]


def delta(q):  # 첫 점은 그대로, 다음부터는 앞 점과의 차이
    f = flat(q)
    return f[:2] + [f[i] - f[i - 2] for i in range(2, len(f))]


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


def rects(q):
    """발자국을 벽 방향으로 돌려 0.5m 칸에 찍고 가장 큰 네모부터 최대 4개 떼어 냄 → [(cx, cz, w, d, yaw)]"""
    acc = defaultdict(float)
    for i in range(len(q)):
        a, b = q[i], q[(i + 1) % len(q)]
        acc[round(math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])) % 90 / 3) % 30] += math.hypot(b[0] - a[0], b[1] - a[1])
    k = max(acc, key=acc.get)
    best = max(((math.hypot(q[(i + 1) % len(q)][0] - q[i][0], q[(i + 1) % len(q)][1] - q[i][1]), math.atan2(q[(i + 1) % len(q)][1] - q[i][1], q[(i + 1) % len(q)][0] - q[i][0])) for i in range(len(q)) if round(math.degrees(math.atan2(q[(i + 1) % len(q)][1] - q[i][1], q[(i + 1) % len(q)][0] - q[i][0])) % 90 / 3) % 30 == k))
    t = best[1]
    c, s = math.cos(t), math.sin(t)
    u = [(x * c + z * s, -x * s + z * c) for x, z in q]
    x0, z0 = min(a for a, _ in u), min(b for _, b in u)
    W, H = max(a for a, _ in u) - x0, max(b for _, b in u) - z0
    st = 0.5 if max(W, H) < 60 else 1.0
    nx, nz = max(1, round(W / st)), max(1, round(H / st))
    sx, sz = W / nx, H / nz
    g = [[inside(x0 + (i + 0.5) * sx, z0 + (j + 0.5) * sz, u) for i in range(nx)] for j in range(nz)]
    total = sum(map(sum, g))
    left, out = total, []
    while total and left > total * 0.12 and len(out) < 4:
        hist, b = [0] * nx, (0, 0, 0, 0, 0)
        for j in range(nz):
            for i in range(nx):
                hist[i] = hist[i] + 1 if g[j][i] else 0
            stack = []
            for i in range(nx + 1):
                h = hist[i] if i < nx else 0
                p = i
                while stack and stack[-1][1] >= h:
                    p, hh = stack.pop()
                    if hh * (i - p) > b[0]:
                        b = (hh * (i - p), p, i, j - hh + 1, j + 1)
                stack.append((p, h))
        n, a0, a1, b0, b1 = b
        if n == 0 or min((a1 - a0) * sx, (b1 - b0) * sz) < 1.8:
            break
        for j in range(b0, b1):
            for i in range(a0, a1):
                g[j][i] = False
        left -= n
        mx, mz = x0 + (a0 + a1) / 2 * sx, z0 + (b0 + b1) / 2 * sz
        out.append((mx * c - mz * s, mx * s + mz * c, (a1 - a0) * sx, (b1 - b0) * sz, t))
    return out


# 손으로 짓는 명소와 그 안쪽 조각
HERO = {102164590, 340294693, 102164608, 102164638, 102164575, 371717416, 186983976, 105449683, 88108397, 105449709, 88108386, 801400579, 102164614}
STONE = {"paving_stones", "sett", "paved", "cobblestone"}
raw_b, roads, paths, waters, green, hero = [], [], [], [], [], {}
W_ = {"trunk": 3.3, "primary": 3.2, "secondary": 3.0, "tertiary": 3.1}
for e in els:
    t = e.get("tags", {})
    geos = [loc(e["geometry"])] if "geometry" in e else [loc(m["geometry"]) for m in e.get("members", []) if m.get("role") == "outer" and "geometry" in m]
    layer = int(num(t.get("layer"))) * (-1 if str(t.get("layer", "")).startswith("-") else 1)
    br = bool(t.get("bridge")) and t.get("bridge") != "no"
    for q in geos:
        if len(q) < 2 or not near(q, 25):
            continue
        closed = q[0] == q[-1] and len(q) > 3
        if e["id"] in HERO and closed:
            hero[e["id"]] = flat(ccw(q))
            continue
        if t.get("building") and closed and near(q):
            raw_b.append((e["id"], t, ccw(q)))
        hw = (t.get("highway") or "").replace("_link", "")
        one, sf = t.get("oneway") == "yes", t.get("surface") in STONE
        if hw in W_ and not t.get("tunnel"):
            ln = num(t.get("lanes"), 2) or 2
            roads.append([1, int(round((max(1, int(ln)) * W_[hw] + 1.0) * 10)), max(1, int(ln)), int(one), max(0, layer) if br else 0, flat(q)])
        elif hw in ("residential", "unclassified", "living_street", "service", "pedestrian") and layer >= 0 and not t.get("tunnel") and not closed:
            w = 60 if t.get("name") == "清水坂" else 44 if t.get("name") in ("産寧坂", "二寧坂") else 62 if t.get("name") == "花見小路通" else {"service": 30, "unclassified": 58, "pedestrian": 46}.get(hw, 42)
            roads.append([3 if sf or hw == "pedestrian" else 2, w, 1, int(one), layer if br else 0, flat(q)])
        elif hw in ("footway", "path", "steps") and layer >= 0 and not t.get("tunnel") and not t.get("indoor") and not (closed and t.get("area") == "yes"):
            w = 42 if t.get("name") in ("産寧坂", "二寧坂") else {"footway": 22, "path": 14, "steps": 26}[hw]
            paths.append([w, layer if br else 0, int(t.get("footway") == "crossing"), int(hw == "steps"), flat(q)])
        if closed:
            k = 0
            if t.get("landuse") == "forest" or t.get("natural") in ("wood", "scrub"):
                k = 2
            elif t.get("landuse") == "grass" or t.get("leisure") == "garden":
                k = 1
            elif t.get("leisure") == "park":
                k = 3
            elif t.get("landuse") == "cemetery" or t.get("amenity") == "grave_yard":
                k = 4
            elif t.get("amenity") == "place_of_worship" and "building" not in t or t.get("landuse") == "religious":
                k = 5
            if k:
                green.append([k, flat(ccw(q))])
            if t.get("natural") == "water" and near(q):
                waters.append(flat(ccw(q)))

# ── 집: 길 쪽을 앞으로
cells = defaultdict(list)
for src, big in ((roads, 1), (paths, 0)):
    for r in src:
        f = r[-1]
        p = [(f[i] / 10, f[i + 1] / 10) for i in range(0, len(f), 2)]
        for a, b in zip(p, p[1:]):
            n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 2))
            for i in range(n):
                x, z = a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n
                cells[int(x // 10), int(z // 10)].append((x, z, (r[1] / 20) if big else 1.0, 3 if big and r[0] == 1 else 2 if big else 0))


def street(x, z, R=30):
    best = (99.0, 0)
    n = int(R // 10) + 1
    for a in range(int(x // 10) - n, int(x // 10) + n + 1):
        for b in range(int(z // 10) - n, int(z // 10) + n + 1):
            for p in cells.get((a, b), ()):
                d = math.hypot(p[0] - x, p[1] - z) - p[2] + (6 if p[3] == 0 else 0)
                if d < best[0]:
                    best = (d, p[3])
    return best


def main_near(x, z, R):
    return any(p[3] == 3 and math.hypot(p[0] - x, p[1] - z) < R for a in range(int(x // 10) - 3, int(x // 10) + 4) for b in range(int(z // 10) - 3, int(z // 10) + 4) for p in cells.get((a, b), ()))


TEMPLE = re.compile("堂|殿|門|楼|庫裡|塔|社$|方丈|院$|寺$|書院|坊$|霊屋|舞台|稲荷|観音|八幡|拝所|経蔵|宮$")
NOT_T = re.compile("ホテル|食堂|会館|カフェ|京都八坂|商店|薬局|ビル|塔頭|茶寮|本舗|写真")
MODERN = {"apartments", "hotel", "commercial", "office", "school", "public", "university", "dormitory", "hospital"}
grounds = [[(f[i] / 10, f[i + 1] / 10) for i in range(0, len(f), 2)] for k, f in green if k == 5]
houses, blocks = [], []
for i, t, q in raw_b:
    a, x, z = area(q), sum(p[0] for p in q) / len(q), sum(p[1] for p in q) / len(q)
    if a < 5 or any(math.dist(q[k], q[k - 1]) > 400 for k in range(len(q))):
        continue
    n, kind, lv = t.get("name", ""), t["building"], num(t.get("building:levels"))
    rnd = (i * 2654435761 % 4294967296) / 4294967296
    tem = kind in ("temple", "shrine", "gatehouse", "pagoda") or (TEMPLE.search(n) and not NOT_T.search(n)) or any(inside(x, z, g) for g in grounds)
    on_main = main_near(x, z, 24)
    if not tem and (lv >= 3 or (kind in MODERN and a > 130) or a > 520 or (on_main and a > 55 and rnd < 0.6) or (x < -130 and a > 150 and rnd < 0.45)):
        fl = lv or (3 + int(rnd * 97) % 3 if on_main else 2 + int(rnd * 89) % 3)
        if x > -60 and not lv:
            fl = min(fl, 3)
        blocks.append([i, int(round((num(t.get("height")) or min(10, fl) * 3.3 + 0.6) * 10)), delta(q)])
        continue
    for k, (cx, cz, w, d, yaw) in enumerate(rects(q)):
        side = []
        for s, (dx, dz, half) in enumerate(((0, 1, d / 2), (1, 0, w / 2), (0, -1, d / 2), (-1, 0, w / 2))):
            c, s_ = math.cos(yaw), math.sin(yaw)
            ox, oz = dx * (half + 0.4), dz * (half + 0.4)
            side.append((street(cx + ox * c - oz * s_, cz + ox * s_ + oz * c), s))
        (dist, cls), s = min(side)
        ang = -math.degrees(yaw) + (0, 90, 180, 270)[s]  # three.js 회전: 앞면(+z)이 길을 봄
        if s % 2:
            w, d = d, w
        lvl = 1 if min(w, d) < 3.4 or w * d < 16 or kind == "roof" else int(lv) or (2 if rnd < 0.86 else 1)
        style = 2 if tem else 3 if kind == "roof" else 1 if dist < 5.5 and cls >= 2 else 0
        houses.append([int(round(cx * 10)), int(round(cz * 10)), int(round(w * 10)), int(round(d * 10)), int(round(ang % 360 * 10)), min(2, lvl), style])

# ── 표고
DW, DH, ST, G = dem["w"], dem["h"], dem["st"], dem["g"][:]
for _ in range(12):  # 빈 칸은 이웃 평균으로
    for c in [c for c, v in enumerate(G) if v is None]:
        i, j = c % DW, c // DW
        n = [G[b * DW + a] for a, b in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)) if 0 <= a < DW and 0 <= b < DH and G[b * DW + a] is not None]
        if n:
            G[c] = sum(n) / len(n)


def samp(x, z):
    u, v = (x - dem["x0"]) / ST, (z - dem["z0"]) / ST
    i, j = min(DW - 2, max(0, int(u))), min(DH - 2, max(0, int(v)))
    a, b = u - i, v - j
    return (G[j * DW + i] * (1 - a) + G[j * DW + i + 1] * a) * (1 - b) + (G[(j + 1) * DW + i] * (1 - a) + G[(j + 1) * DW + i + 1] * a) * b


nx, nz = int((X1 - X0) / CELL), int((Z1 - Z0) / CELL)
grid = []
for j in range(nz + 1):
    prev = 0
    for i in range(nx + 1):
        v = int(round((samp(X0 + i * CELL, Z0 + j * CELL) - BASE) * 10))
        grid.append(v - prev)
        prev = v
data = {
    "box": [X0, Z0, X1, Z1], "cell": CELL, "nx": nx, "nz": nz, "dh": grid,
    "elev": {"x0": coarse["x_min"], "x1": coarse["x_max"], "n": 32, "h": [int(round((v - BASE) * 10)) for v in coarse["elevations"]]},
    "hero": hero, "houses": houses, "blocks": blocks, "roads": roads, "paths": paths, "waters": waters, "green": green,
}
OUT.write_text(
    "// 교토 히가시야마 실제 배치 (tools/japan/bake_kyoto.py 로 구움. 손으로 고치지 말 것)\n"
    "// 좌표 = 모델 로컬 m × 10 (x 동, z 남). © OpenStreetMap contributors (ODbL), 표고 国土地理院 DEM5A\n"
    "export const KYOTO = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8", newline="\n")
from collections import Counter
print({k: len(v) for k, v in data.items() if isinstance(v, (list, dict))}, OUT.stat().st_size // 1024, "KB", Counter(h[6] for h in houses), Counter(g[0] for g in green), sorted(set(HERO) - set(hero)))
