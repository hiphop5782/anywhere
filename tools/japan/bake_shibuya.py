"""시부야 중심부 실제 배치 굽기: OSM 응답(osm_jp_tokyo_shibuya.json) + 표고(elev_...json) → src/data/shibuya.js

좌표는 모델 로컬 m 의 10배 정수 (x 동, z 남). © OpenStreetMap contributors, ODbL.
사용: python tools/japan/bake_shibuya.py <자료 폴더>
"""
import json, math, re, sys
from pathlib import Path

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parents[2] / "src" / "data" / "shibuya.js"
LAT0, LON0, BASE = 35.6595, 139.7006, 14.0
CX, CZ, R = 60.0, 20.0, 450.0
K = 111320.0
C = math.cos(math.radians(LAT0))
els = json.loads((SRC / "osm_jp_tokyo_shibuya.json").read_text(encoding="utf-8"))["elements"]
elev = json.loads((SRC / "elev_jp_tokyo_shibuya.json").read_text(encoding="utf-8"))


def loc(g):
    return [((p["lon"] - LON0) * K * C, -(p["lat"] - LAT0) * K) for p in g]


def num(s, d=0.0):
    m = re.search(r"[\d.]+", str(s or ""))
    return float(m.group()) if m else d


def near(q, r=R):
    return any(math.hypot(x - CX, z - CZ) < r for x, z in q)


def flat(q):
    return [int(round(v * 10)) for p in q for v in p]


def area(q):
    return sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q))) / 2


def join(lines):
    """끝점이 맞닿는 길 조각을 한 줄로 이음"""
    lines = [list(q) for q in lines]
    key = lambda p: (round(p[0], 1), round(p[1], 1))
    done = False
    while not done:
        done = True
        for i in range(len(lines)):
            for j in range(len(lines)):
                if i == j:
                    continue
                a, b = lines[i], lines[j]
                if key(a[-1]) == key(b[0]):
                    d = (a[-1][0] - a[-2][0], a[-1][1] - a[-2][1])
                    e = (b[1][0] - b[0][0], b[1][1] - b[0][1])
                    if d[0] * e[0] + d[1] * e[1] < 0:
                        continue
                    lines[i] = a + b[1:]
                    del lines[j]
                    done = False
                    break
            if not done:
                break
    return lines


blds, parts, roads, ways, cross, jr, ginza, expy, parks, plats = [], [], [], [], [], [], [], [], [], []
WIDTH = {"trunk": 3.3, "primary": 3.3, "secondary": 3.3, "tertiary": 3.4, "trunk_link": 3.3, "primary_link": 3.3}
SKIP_NAMES = ("Cat Street",)
for e in els:
    t = e.get("tags", {})
    geos = [loc(e["geometry"])] if "geometry" in e else [loc(m["geometry"]) for m in e.get("members", []) if m.get("role") == "outer" and "geometry" in m]
    for q in geos:
        if len(q) < 2:
            continue
        if t.get("building") and near(q) and len(q) > 3:
            if q[0] == q[-1]:
                q = q[:-1]
            if area(q) < 0:
                q = q[::-1]
            a = area(q)
            h = num(t.get("height")) or num(t.get("building:levels")) * 3.6 or (9 if a < 90 else 14 if a < 260 else 20)
            blds.append([e["id"], int(round(h * 10)), t.get("name", ""), t["building"], flat(q)])
        hw = t.get("highway")
        layer = int(num(t.get("layer"))) * (-1 if str(t.get("layer", "")).startswith("-") else 1)
        if hw in WIDTH and near(q, R + 25):
            one = t.get("oneway") == "yes"
            ln = num(t.get("lanes"), 1 if one else 2) or 2
            if layer < 2:
                roads.append([1, int(round((ln * WIDTH[hw] + 1.2) * 10)), int(ln), int(one), flat(q)])
        elif hw in ("residential", "unclassified", "living_street") and near(q, R + 25) and layer >= 0:
            roads.append([2, 52, 1, int(t.get("oneway") == "yes"), flat(q)])
        elif hw == "service" and near(q) and layer == 0 and not t.get("tunnel"):
            roads.append([4, 34, 1, 0, flat(q)])
        elif hw == "pedestrian" and near(q) and layer == 0 and q[0] != q[-1]:
            roads.append([3, 60, 0, 0, flat(q)])
        if hw == "footway" and t.get("footway") == "crossing" and near(q) and layer == 0:
            cross.append(flat(q))
        if hw == "motorway" or (hw == "motorway_link" and layer > 0):
            expy.append((1 if hw == "motorway" else 0, q))
        if t.get("railway") == "rail" and t.get("name", "").startswith("山手") and not t.get("tunnel"):
            jr.append(q)
        if t.get("railway") == "subway" and "銀座線" in t.get("name", "") and t.get("bridge"):
            ginza.append(q)
        if (t.get("leisure") in ("park", "garden") or t.get("landuse") in ("grass", "forest") or t.get("natural") == "wood") and len(q) > 3:
            parks.append(flat(q))

n = elev["nx"]
data = {
    "c": [CX, CZ, R],
    "elev": {"x0": elev["x_min"], "x1": elev["x_max"], "n": n, "h": [int(round((v - BASE) * 10)) for v in elev["elevations"]]},
    "buildings": blds,
    "roads": roads,
    "crossings": cross,
    "jr": [flat(q) for q in join(jr)],
    "ginza": [flat(q) for q in join(ginza)],
    "expy": [[1, flat(q)] for q in join([q for k, q in expy if k])] + [[0, flat(q)] for q in join([q for k, q in expy if not k])],
    "parks": parks,
}
OUT.write_text(
    "// 시부야 중심부 실제 배치 (tools/japan/bake_shibuya.py 로 구움. 손으로 고치지 말 것)\n"
    "// 좌표 = 모델 로컬 m × 10 (x 동, z 남). © OpenStreetMap contributors (ODbL), 표고 国土地理院\n"
    "export const SHIBUYA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n",
    encoding="utf-8", newline="\n")
print({k: len(v) for k, v in data.items()}, OUT.stat().st_size // 1024, "KB")
for k in ("jr", "ginza"):
    print(k, [(q[:2], q[-2:], len(q) // 2) for q in data[k]])
print("expy", [(k, q[:2], q[-2:], len(q) // 2) for k, q in data["expy"]])
h = data["elev"]["h"]
def E(x, z):
    f = (x - elev["x_min"]) / (elev["x_max"] - elev["x_min"]) * (n - 1); g = (z - elev["y_min"]) / (elev["y_max"] - elev["y_min"]) * (n - 1)
    i, j = int(f), int(g); u, v = f - i, g - j
    return ((h[j*n+i]*(1-u)+h[j*n+i+1]*u)*(1-v)+(h[(j+1)*n+i]*(1-u)+h[(j+1)*n+i+1]*u)*v)/10
print("elev", {p: round(E(*p), 1) for p in [(0,0),(60,0),(-150,-10),(170,0),(360,-20),(80,-280),(85,-430),(100,160),(170,260),(300,450),(-120,300),(120,200),(400,130),(-300,150)]})
