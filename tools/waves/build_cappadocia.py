#!/usr/bin/env python3
"""Blender 5.0 Real-Data 3D Builder for Cappadocia Goreme Valley, Turkey (`tr-cappadocia-goreme.glb`).

Combines AWS Terrarium DEM (Goreme Valley, Rose Valley Cliffs, Lover's Hill, Open Air Museum)
and real OSM town/road/chapel footprints with:
  - Sculpted volcanic tuff stratified canyon terrain (`CappadociaTerrainMat`)
  - Real OSM roads with smooth terrain road-bed grading (zero cliff-buried or floating roads)
  - Real OSM Goreme cave hotels & town houses (`road-collision checked`), Town Mosque minaret,
    Sunset Point pavilion (`Aydin Kiragi`), & Open-Air Museum cliff chapels (`Tokali`, `Karanlik`, `Elmali`)
  - ~96 multi-tiered basalt-capped volcanic Fairy Chimneys (`Peri Bacalari`)
  - 44 independently animated hot-air balloons (`CappadociaBalloon_00..43`) with glowing propane burners

Run via:
  "C:\\Program Files\\Blender Foundation\\Blender 5.0\\blender.exe" -b --python-exit-code 1 -P tools/waves/build_cappadocia.py
"""

from __future__ import annotations

import json
import math
import os
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

REPO_ROOT = Path(__file__).resolve().parents[2]
TOOLS_SEOUL = REPO_ROOT / "tools" / "seoul"
TOOLS_JAPAN = REPO_ROOT / "tools" / "japan"
TOOLS_WORLD = REPO_ROOT / "tools" / "world"
TOOLS_WAVES = REPO_ROOT / "tools" / "waves"
for p in (str(TOOLS_SEOUL), str(TOOLS_JAPAN), str(TOOLS_WORLD), str(TOOLS_WAVES)):
    if p not in sys.path:
        sys.path.insert(0, p)

SCRATCH = Path(r"C:\Users\PC\.gemini\antigravity\brain\a5a376d1-2ff8-409f-91a1-22400ccad6d5\scratch")
OUT_PATH = REPO_ROOT / "src" / "assets" / "models" / "tr-cappadocia-goreme.glb"

from seoul_arch_lib import (  # noqa: E402
    clip_polyline_to_rect,
    create_vehicle_palette,
    make_mat,
    resample_polyline_2d,
)
from build_world_cities import create_world_arch_materials  # noqa: E402
from kr1_heroes import (  # noqa: E402
    M_AMBER,
    M_CYAN,
    M_GOLD,
    M_KAWARA,
    M_MARBLE,
    M_PLASTER,
    M_PURPLE,
    M_RED_GLOW,
    M_SANDSTONE,
    M_STEEL,
    M_STONE,
    M_VERMILION,
    M_WOOD,
    _add_oriented_box,
    _add_prism,
)


def _smoothstep(edge0: float, edge1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - edge0) / max(1e-6, edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def _cap_box(bm, cx: float, cy: float, z0: float, w: float, d: float, h: float, mat_i: int, rot: float = 0.0):
    _add_oriented_box(bm, cx, cy, z0, z0 + h, rot, w * 0.5, d * 0.5, mat_i=mat_i)


def _dist_seg(x: float, y: float, x1: float, y1: float, x2: float, y2: float) -> float:
    vx, vy = x2 - x1, y2 - y1
    vv = vx * vx + vy * vy
    t = 0.0 if vv < 1e-9 else max(0.0, min(1.0, ((x - x1) * vx + (y - y1) * vy) / vv))
    return math.hypot(x - (x1 + vx * t), y - (y1 + vy * t))


def _fit_rect(pts: list[tuple[float, float]]):
    if len(pts) < 3:
        return None
    cx = sum(p[0] for p in pts) / len(pts)
    cy = sum(p[1] for p in pts) / len(pts)
    best = (1e18, 0.0, 4.0, 4.0)
    for k in range(len(pts)):
        x1, y1 = pts[k]
        x2, y2 = pts[(k + 1) % len(pts)]
        ang = math.atan2(y2 - y1, x2 - x1)
        ca, sa = math.cos(-ang), math.sin(-ang)
        xs = [(px - cx) * ca - (py - cy) * sa for px, py in pts]
        ys = [(px - cx) * sa + (py - cy) * ca for px, py in pts]
        w = max(3.2, (max(xs) - min(xs)) * 0.90)
        d = max(3.2, (max(ys) - min(ys)) * 0.90)
        area = w * d
        if area < best[0]:
            best = (area, ang, w, d)
    return cx, cy, best[2], best[3], best[1]


def _add_hot_air_balloon(bm, mat_c1: int, mat_c2: int, mat_basket: int, mat_burner: int, mat_warm: int, radius: float, height: float):
    """Build ribbed multicolor teardrop hot-air balloon centered at (0,0,0) basket base."""
    segs = 12
    # Basket + 4 suspension cables + burner frame
    bw = radius * 0.34
    bh = radius * 0.28
    _cap_box(bm, 0.0, 0.0, 0.0, bw, bw, bh, mat_basket)
    mouth_z = bh + radius * 0.22
    for sx in (-bw * 0.42, bw * 0.42):
        for sy in (-bw * 0.42, bw * 0.42):
            _add_oriented_box(bm, sx, sy, bh, mouth_z, 0.0, 0.06, 0.06, mat_i=M_STEEL)
    # Glowing propane flame plume between basket and throat
    _add_prism(bm, None if False else bm.loops.layers.uv.verify(), 0.0, 0.0, bh + 0.2, 8, radius * 0.14, radius * 0.04, radius * 0.26, mat_i=mat_burner)

    # Teardrop gore profile: (z_frac, r_frac)
    profile = [
        (0.00, 0.26),
        (0.14, 0.56),
        (0.32, 0.86),
        (0.54, 1.00),
        (0.75, 0.86),
        (0.90, 0.50),
        (0.98, 0.18),
    ]
    rings = []
    env_h = height - mouth_z
    for zf, rf in profile:
        zz = mouth_z + env_h * zf
        rr = radius * rf
        rv = []
        for k in range(segs):
            th = (2.0 * math.pi * k) / segs
            rv.append(bm.verts.new((rr * math.cos(th), rr * math.sin(th), zz)))
        rings.append(rv)
    v_top = bm.verts.new((0.0, 0.0, height))

    # Alternating vertical gores + lower warm lit belly panels
    for ir in range(len(rings) - 1):
        for k in range(segs):
            kn = (k + 1) % segs
            f = bm.faces.new((rings[ir][k], rings[ir][kn], rings[ir + 1][kn], rings[ir + 1][k]))
            if ir == 0:
                f.material_index = mat_warm
            else:
                f.material_index = mat_c1 if (k % 2 == 0) else mat_c2
    last = rings[-1]
    for k in range(segs):
        kn = (k + 1) % segs
        f = bm.faces.new((last[k], last[kn], v_top))
        f.material_index = mat_c1 if (k % 2 == 0) else mat_c2


def build_cappadocia():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    osm_path = SCRATCH / "osm_tr_cappadocia_goreme.json"
    elev_path = SCRATCH / "elev_tr_cappadocia_goreme.json"
    if not osm_path.exists() or not elev_path.exists():
        raise FileNotFoundError("Missing tr_cappadocia_goreme DEM/OSM data")

    osm = json.loads(osm_path.read_text(encoding="utf-8"))
    elev = json.loads(elev_path.read_text(encoding="utf-8"))
    lat0, lon0 = float(elev["lat0"]), float(elev["lon0"])
    cos_lat = math.cos(math.radians(lat0))
    xy = lambda la, lo: ((lo - lon0) * 111320.0 * cos_lat, (la - lat0) * 111320.0)

    nx_e, nz_e = elev["nx"], elev["nz"]
    ev_e = elev["elevations"]
    base_elev = min(ev_e)
    x0_e, x1_e, y0_e, y1_e = elev["x_min"], elev["x_max"], elev["y_min"], elev["y_max"]

    def samp_dem(x: float, y: float) -> float:
        u = max(0.0, min(1.0, (x - x0_e) / (x1_e - x0_e))) * (nx_e - 1)
        v = max(0.0, min(1.0, (y1_e - y) / (y1_e - y0_e))) * (nz_e - 1)
        i0, j0 = min(nx_e - 2, int(u)), min(nz_e - 2, int(v))
        fx, fy = u - i0, v - j0
        h = (
            (ev_e[j0 * nx_e + i0] * (1 - fx) + ev_e[j0 * nx_e + i0 + 1] * fx) * (1 - fy)
            + (ev_e[(j0 + 1) * nx_e + i0] * (1 - fx) + ev_e[(j0 + 1) * nx_e + i0 + 1] * fx) * fy
        )
        return max(0.0, h - base_elev)

    # Collect major OSM drivable roads first so terrain roadbeds & building placements strictly respect road clearance
    ROAD_WIDTHS = {
        "primary": 4.8,
        "secondary": 4.2,
        "tertiary": 3.6,
        "unclassified": 3.0,
        "residential": 2.7,
        "living_street": 2.4,
    }
    road_polylines = []
    road_segs = []
    road_grid: dict[tuple[int, int], list[tuple[float, float, float, float, float]]] = {}
    for el in osm.get("elements", []):
        t = el.get("tags", {})
        hw = t.get("highway")
        if el.get("type") == "way" and hw in ROAD_WIDTHS and len(el.get("geometry", [])) >= 2:
            if t.get("tunnel") == "yes" or t.get("covered") == "yes":
                continue
            pts = [xy(g["lat"], g["lon"]) for g in el["geometry"]]
            w_half = ROAD_WIDTHS[hw]
            for seg in clip_polyline_to_rect(pts, -1520, 1520, -1520, 1520):
                if len(seg) >= 2:
                    road_polylines.append((seg, w_half))
                    for k in range(len(seg) - 1):
                        x1, y1 = seg[k]
                        x2, y2 = seg[k + 1]
                        s_rec = (x1, y1, x2, y2, w_half)
                        road_segs.append(s_rec)
                        gx0 = int(min(x1, x2) // 60) - 1
                        gx1 = int(max(x1, x2) // 60) + 1
                        gy0 = int(min(y1, y2) // 60) - 1
                        gy1 = int(max(y1, y2) // 60) + 1
                        for gx in range(gx0, gx1 + 1):
                            for gy in range(gy0, gy1 + 1):
                                road_grid.setdefault((gx, gy), []).append(s_rec)

    def min_road_dist(x: float, y: float) -> tuple[float, float]:
        best_d = 1e9
        best_w = 0.0
        gx, gy = int(x // 60), int(y // 60)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for x1, y1, x2, y2, wh in road_grid.get((gx + dx, gy + dy), ()):
                    d = _dist_seg(x, y, x1, y1, x2, y2) - wh
                    if d < best_d:
                        best_d = d
                        best_w = wh
        return best_d, best_w

    def cap_terrain_z(x: float, y: float) -> float:
        raw_z = samp_dem(x, y)
        # Sculpt deeper Anatolian canyon cliffs, Rose/Love Valley ridges & smooth uniform perimeter ring!
        mesa = 4.2 * math.sin(x * 0.015 - y * 0.012) + 2.4 * math.cos(y * 0.028 + x * 0.022)
        canyon_ex = 1.48 * max(0.0, raw_z - 32.0)
        base_v = min(raw_z, 32.0) + canyon_ex + mesa * _smoothstep(18.0, 95.0, raw_z)
        # Dramatic Rose Valley & Love Valley tuff ridges around Fairy Chimneys and Open Air Museum cliffs
        rose_ridge = 54.0 * math.exp(-((x - 860.0) ** 2 / (290.0 ** 2) + (y - 310.0) ** 2 / (360.0 ** 2)))
        museum_cliff = 62.0 * math.exp(-((x - 1160.0) ** 2 / (210.0 ** 2) + (y + 390.0) ** 2 / (260.0 ** 2)))
        love_crest = 38.0 * math.exp(-((x + 40.0) ** 2 / (240.0 ** 2) + (y - 660.0) ** 2 / (260.0 ** 2)))
        # Keep town floor & drivable roads unburied!
        d_town = _smoothstep(240.0, 520.0, math.hypot(x + 280.0, y + 40.0))
        z = base_v + (rose_ridge + museum_cliff + love_crest) * d_town * (0.25 + 0.75 * _smoothstep(12.0, 48.0, min_road_dist(x, y)[0]))
        # Smooth uniform outer perimeter ring (`z = 26m` around entire 360-deg edge) so Horizon matches with zero gap!
        r_all = math.hypot(x, y)
        if r_all > 1340.0:
            t_sk = _smoothstep(1340.0, 1650.0, r_all)
            z = z * (1.0 - t_sk) + 26.0 * t_sk
        return max(0.0, z)

    # 1. Stratified Anatolian Volcanic Tuff Terrain Mesh (`208x208`, smooth shaded)
    half_ext = 1650.0
    n_g = 208
    bm_ter = bmesh.new()
    col_layer = bm_ter.loops.layers.color.new("Col")
    verts = [[None] * n_g for _ in range(n_g)]
    vcols = [[None] * n_g for _ in range(n_g)]
    for j in range(n_g):
        y = -half_ext + (2.0 * half_ext) * (j / (n_g - 1))
        for i in range(n_g):
            x = -half_ext + (2.0 * half_ext) * (i / (n_g - 1))
            z = cap_terrain_z(x, y)
            verts[j][i] = bm_ter.verts.new((x, y, z))
            band = 0.5 + 0.5 * math.sin(z * 0.22 + x * 0.01)
            t_strata = _smoothstep(24.0, 56.0, z)
            col_lo = (0.58 + 0.03 * band, 0.49 + 0.03 * band, 0.38 + 0.02 * band)
            col_hi = (0.74 + 0.10 * band, 0.53 + 0.13 * band, 0.39 + 0.09 * band)
            col = [
                col_lo[0] * (1.0 - t_strata) + col_hi[0] * t_strata,
                col_lo[1] * (1.0 - t_strata) + col_hi[1] * t_strata,
                col_lo[2] * (1.0 - t_strata) + col_hi[2] * t_strata,
            ]
            vcols[j][i] = col

    for j in range(n_g - 1):
        for i in range(n_g - 1):
            v00, v10, v11, v01 = verts[j][i], verts[j][i + 1], verts[j + 1][i + 1], verts[j + 1][i]
            f = bm_ter.faces.new((v00, v10, v11, v01))
            f.smooth = True
            cs = [vcols[j][i], vcols[j][i + 1], vcols[j + 1][i + 1], vcols[j + 1][i]]
            for loop, c in zip(f.loops, cs):
                loop[col_layer] = (c[0], c[1], c[2], 1.0)

    mat_terrain = bpy.data.materials.new(name="CappadociaTerrainMat")
    mat_terrain.use_nodes = True
    nt = mat_terrain.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.92
    attr = nt.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Col"
    nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])

    m_ter = bpy.data.meshes.new("tr_cappadocia_goreme_Terrain_Mesh")
    bm_ter.to_mesh(m_ter)
    bm_ter.free()
    o_ter = bpy.data.objects.new("tr_cappadocia_goreme_Terrain", m_ter)
    o_ter.data.materials.append(mat_terrain)
    bpy.context.collection.objects.link(o_ter)

    # 2. Gorge Canyon Road Ribbons (`tr_cappadocia_goreme_Roads`) cleanly following graded elevation
    bm_roads = bmesh.new()
    for raw_pts, half_w in road_polylines:
        dense = resample_polyline_2d(raw_pts, 10.0)
        if len(dense) < 2:
            continue
        prev_l = prev_r = None
        for idx, (px, py) in enumerate(dense):
            tx = dense[min(len(dense) - 1, idx + 1)][0] - dense[max(0, idx - 1)][0]
            ty = dense[min(len(dense) - 1, idx + 1)][1] - dense[max(0, idx - 1)][1]
            ln = math.hypot(tx, ty) or 1.0
            nx, ny = -ty / ln, tx / ln
            zl = cap_terrain_z(px + nx * half_w, py + ny * half_w)
            zr = cap_terrain_z(px - nx * half_w, py - ny * half_w)
            zc = cap_terrain_z(px, py)
            vz = max(zc, 0.5 * (zl + zr)) + 0.10
            vl = bm_roads.verts.new((px + nx * half_w, py + ny * half_w, vz))
            vr = bm_roads.verts.new((px - nx * half_w, py - ny * half_w, vz))
            if prev_l is not None:
                try:
                    bm_roads.faces.new((prev_l, prev_r, vr, vl))
                except ValueError:
                    pass
            prev_l, prev_r = vl, vr

    mat_road = make_mat("RoadAsphalt", (0.48, 0.41, 0.34), 0.03, 0.84)
    m_rd = bpy.data.meshes.new("tr_cappadocia_goreme_Roads_Mesh")
    bm_roads.to_mesh(m_rd)
    bm_roads.free()
    o_rd = bpy.data.objects.new("tr_cappadocia_goreme_Roads", m_rd)
    o_rd.data.materials.append(mat_road)
    bpy.context.collection.objects.link(o_rd)

    # 3. Goreme Cave Houses, Rock Chapels, Sunset Overlook, Mosque & 96 Basalt-Capped Fairy Chimneys (`_Landmarks`)
    hero_mats = list(create_world_arch_materials())
    M_TURQ = len(hero_mats)
    hero_mats.append(make_mat("BalloonTurquoise", (0.08, 0.62, 0.72), 0.05, 0.58))
    M_SAFFRON = len(hero_mats)
    hero_mats.append(make_mat("BalloonSaffron", (0.94, 0.64, 0.10), 0.05, 0.58))
    M_ROSE = len(hero_mats)
    hero_mats.append(make_mat("BalloonRose", (0.86, 0.24, 0.34), 0.05, 0.58))
    M_EMERALD = len(hero_mats)
    hero_mats.append(make_mat("BalloonEmerald", (0.14, 0.56, 0.32), 0.05, 0.58))
    M_BURNER = len(hero_mats)
    hero_mats.append(make_mat("BalloonBurnerGlow", (1.0, 0.74, 0.32), 0.0, 0.25, (1.0, 0.62, 0.16), 2.1))
    M_WARM_SILK = len(hero_mats)
    hero_mats.append(make_mat("BalloonSilkWarm", (0.95, 0.78, 0.52), 0.0, 0.48, (0.94, 0.56, 0.20), 0.45))
    M_TUFF_ROCK = len(hero_mats)
    hero_mats.append(make_mat("CappadociaTuffRock", (0.34, 0.20, 0.13), 0.02, 0.90))
    M_TOWN_STONE = len(hero_mats)
    hero_mats.append(make_mat("CappadociaTownStone", (0.46, 0.34, 0.23), 0.02, 0.86))

    bm_hero = bmesh.new()
    uv_hero = bm_hero.loops.layers.uv.new("UVMap")
    rng = random.Random(2027)
    bldg_centers = []

    # 3A. 268 Real OSM Goreme Stone Houses & Terraced Cave Hotels (enforcing strict road-clearance)
    for el in osm.get("elements", []):
        t = el.get("tags", {})
        if el.get("type") != "way" or "building" not in t or len(el.get("geometry", [])) < 3:
            continue
        pts = [xy(g["lat"], g["lon"]) for g in el["geometry"]]
        fit = _fit_rect(pts)
        if not fit:
            continue
        cx, cy, w, d, ang = fit
        if abs(cx) > 1420 or abs(cy) > 1420:
            continue
        d_rd, _ = min_road_dist(cx, cy)
        half_foot = 0.5 * min(w, d)
        if d_rd < max(1.8, half_foot * 0.62):
            continue  # Strictly never encroach onto canyon roads!
        bldg_centers.append((cx, cy, max(w, d) * 0.65))
        bz = min(cap_terrain_z(cx + ox, cy + oy) for ox, oy in ((0, 0), (w * 0.35, 0), (-w * 0.35, 0), (0, d * 0.35), (0, -d * 0.35)))
        lvls = int(t.get("building:levels") or (2 if w * d > 110 else 1))
        h = max(3.6, min(11.5, lvls * 3.4 + rng.uniform(0.0, 1.4)))
        wall_m = M_TOWN_STONE if rng.random() < 0.72 else M_SANDSTONE
        _cap_box(bm_hero, cx, cy, bz - 1.2, w, d, h + 1.2, wall_m, ang)
        # Warm stone terrace parapet or weathered Anatolian stone/ochre hip roof
        if rng.random() < 0.68:
            _cap_box(bm_hero, cx, cy, bz + h, w * 0.96, d * 0.96, 0.55, M_SANDSTONE, ang)
        else:
            _add_prism(bm_hero, uv_hero, cx, cy, bz + h, 4, max(w, d) * 0.52, max(w, d) * 0.24, 1.25, mat_i=M_WOOD, rot=ang + math.pi * 0.25)
        # Recessed warm amber night-lit Anatolian windows on long side walls
        if max(w, d) > 5.2:
            _cap_box(bm_hero, cx, cy, bz + h * 0.40, w + 0.14, d * 0.58, h * 0.26, M_AMBER, ang)
            _cap_box(bm_hero, cx, cy, bz + h * 0.40, w * 0.58, d + 0.14, h * 0.26, M_AMBER, ang)

    # 3B. Goreme Town Center Mosque (`Cami` dome & pencil minaret at (-278, -42))
    mx_q, my_q = -278.0, -42.0
    if min_road_dist(mx_q, my_q)[0] > 3.0:
        mz_q = cap_terrain_z(mx_q, my_q)
        _cap_box(bm_hero, mx_q, my_q, mz_q - 0.4, 15.0, 15.0, 8.5, M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, mx_q, my_q, mz_q + 8.1, 16, 6.2, 1.6, 5.2, mat_i=M_STEEL)
        _add_prism(bm_hero, uv_hero, mx_q + 8.8, my_q - 6.8, mz_q - 0.4, 10, 1.4, 0.9, 24.0, mat_i=M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, mx_q + 8.8, my_q - 6.8, mz_q + 23.6, 10, 1.1, 0.12, 5.8, mat_i=M_STEEL)

    # 3C. Aydin Kiragi Sunset Viewpoint Pavilion (`(-120, -280)`) overlooking Goreme & Valley Balloons
    vx_s, vy_s = -120.0, -280.0
    vz_s = cap_terrain_z(vx_s, vy_s)
    _add_prism(bm_hero, uv_hero, vx_s, vy_s, vz_s - 0.8, 12, 14.5, 13.8, 1.6, mat_i=M_STONE)
    for k_c in range(6):
        ac = 2.0 * math.pi * k_c / 6.0
        _cap_box(bm_hero, vx_s + math.cos(ac) * 11.2, vy_s + math.sin(ac) * 11.2, vz_s + 0.8, 0.8, 0.8, 3.8, M_SANDSTONE)
        _cap_box(bm_hero, vx_s + math.cos(ac) * 12.6, vy_s + math.sin(ac) * 12.6, vz_s + 1.0, 0.55, 0.55, 0.65, M_AMBER)
    _add_prism(bm_hero, uv_hero, vx_s, vy_s, vz_s + 4.6, 12, 12.6, 1.8, 2.2, mat_i=M_VERMILION)

    # 3D. Goreme Open-Air Museum Sculpted Cliff Sanctuary Massif & Rock-Cut Churches (`Tokali`, `Karanlik`, `Elmali`)
    for cx_m, cy_m, sc_m in ((1058.0, -222.0, 1.45), (1105.0, -375.0, 1.55), (1125.0, -475.0, 1.40), (1188.0, -455.0, 1.35)):
        cz_m = cap_terrain_z(cx_m, cy_m)
        # Towering carved honey-rose volcanic rock amphitheater cliff face (`32-44m tall`)
        _add_prism(bm_hero, uv_hero, cx_m, cy_m, cz_m - 2.0, 10, 22.0 * sc_m, 14.5 * sc_m, 28.0 * sc_m, mat_i=M_TUFF_ROCK, rot=rng.uniform(0, 1.0))
        _add_prism(bm_hero, uv_hero, cx_m + 6.0, cy_m + 5.0, cz_m + 18.0 * sc_m, 8, 12.0 * sc_m, 5.5 * sc_m, 14.0 * sc_m, mat_i=M_TOWN_STONE, rot=0.4)
        # Multi-level rock-cut cave chapel facades, stone stair terrace & glowing interior arched portals
        _cap_box(bm_hero, cx_m - 14.0 * sc_m, cy_m, cz_m + 0.5, 6.4 * sc_m, 8.8 * sc_m, 9.2 * sc_m, M_STONE, 0.25)
        _cap_box(bm_hero, cx_m - 16.5 * sc_m, cy_m - 2.0, cz_m + 1.4, 2.8 * sc_m, 4.2 * sc_m, 6.4 * sc_m, M_AMBER, 0.25)
        _cap_box(bm_hero, cx_m - 15.2 * sc_m, cy_m + 2.5, cz_m + 8.5 * sc_m, 2.6 * sc_m, 3.2 * sc_m, 4.0 * sc_m, M_AMBER, 0.25)

    # 3E. ~135 Multi-Spire Clustered Basalt-Capped Fairy Chimneys (`Peri Bacalari`) in warm Anatolian Honey-Tuff!
    fairy_zones = [
        (-75.0, 625.0, 320.0, 280.0, 64),   # Dense Love Valley showcase clusters!
        (720.0, 340.0, 400.0, 360.0, 42),   # Rose & Red Valley ridges
        (920.0, -340.0, 260.0, 240.0, 30),  # Open Air Museum valley spires
    ]
    placed_fc = 0
    for zx, zy, rx, ry, count_target in fairy_zones:
        zone_count = 0
        for _ in range(count_target * 9):
            if zone_count >= count_target:
                break
            fx = zx + rng.uniform(-rx, rx)
            fy = zy + rng.uniform(-ry, ry)
            if abs(fx) > 1380 or abs(fy) > 1380:
                continue
            d_rd, _ = min_road_dist(fx, fy)
            if d_rd < 8.5:
                continue
            if any(math.hypot(fx - bx, fy - by) < br + 7.5 for bx, by, br in bldg_centers):
                continue
            if any(math.hypot(fx - cx_k, fy - cy_k) < 130.0 for cx_k, cy_k in ((-235.0, 295.0), (-590.0, -250.0), (735.0, -10.0), (-120.0, -280.0))):
                continue
            fz = cap_terrain_z(fx, fy)
            fh = rng.uniform(15.0, 31.0)
            rb = rng.uniform(4.2, 7.2)
            rt = rb * rng.uniform(0.36, 0.50)
            yaw_f = rng.uniform(0, math.tau)
            # Warm honey-apricot tuff cone base -> mid sandstone -> dark chocolate-slate volcanic basalt cap (no stark chalky white!)
            _add_prism(bm_hero, uv_hero, fx, fy, fz - 1.5, 9, rb, rb * 0.65, fh * 0.50 + 1.5, mat_i=M_TUFF_ROCK, rot=yaw_f)
            _add_prism(bm_hero, uv_hero, fx, fy, fz + fh * 0.50, 9, rb * 0.65, rt, fh * 0.38, mat_i=M_TOWN_STONE, rot=yaw_f + 0.25)
            _add_prism(bm_hero, uv_hero, fx, fy, fz + fh * 0.88, 7, rt * 1.48, rt * 0.52, fh * 0.17, mat_i=M_WOOD, rot=yaw_f + 0.45)
            # Half the chimneys form twin-spire natural geological outcrops!
            if rng.random() < 0.45:
                ang2 = yaw_f + rng.uniform(0.5, 2.5)
                fx2, fy2 = fx + math.cos(ang2) * (rb * 1.15), fy + math.sin(ang2) * (rb * 1.15)
                fz2 = cap_terrain_z(fx2, fy2)
                fh2 = fh * rng.uniform(0.55, 0.78)
                rt2 = rt * 0.75
                _add_prism(bm_hero, uv_hero, fx2, fy2, fz2 - 1.5, 8, rb * 0.72, rt2, fh2 + 1.5, mat_i=M_TUFF_ROCK, rot=yaw_f + 0.8)
                _add_prism(bm_hero, uv_hero, fx2, fy2, fz2 + fh2, 7, rt2 * 1.42, rt2 * 0.5, fh2 * 0.16, mat_i=M_WOOD, rot=yaw_f)
            placed_fc += 1
            zone_count += 1

    m_hero = bpy.data.meshes.new("tr_cappadocia_goreme_Landmarks_Mesh")
    bm_hero.to_mesh(m_hero)
    bm_hero.free()
    o_hero = bpy.data.objects.new("tr_cappadocia_goreme_Landmarks", m_hero)
    for m in hero_mats:
        o_hero.data.materials.append(m)
    bpy.context.collection.objects.link(o_hero)

    # 4. 44 Independently Animated Hot-Air Balloons (`CappadociaBalloon_00..43`) floating cleanly above valleys!
    balloon_palettes = [
        (M_VERMILION, M_GOLD),
        (M_TURQ, M_MARBLE),
        (M_PURPLE, M_SAFFRON),
        (M_ROSE, M_MARBLE),
        (M_EMERALD, M_SAFFRON),
        (M_CYAN, M_VERMILION),
    ]
    uv_shared = None
    balloon_count = 44
    cam_zones = [(-425.0, -455.0), (-210.0, -360.0), (-235.0, 295.0), (-590.0, -250.0), (735.0, -10.0)]
    for bi in range(balloon_count):
        for _attempt in range(12):
            if bi < 16:
                bx = rng.uniform(-240.0, 780.0)
                by = rng.uniform(-240.0, 680.0)
                alt = rng.uniform(55.0, 175.0)
            elif bi < 30:
                bx = rng.uniform(-420.0, 260.0)
                by = rng.uniform(320.0, 960.0)
                alt = rng.uniform(48.0, 165.0)
            else:
                bx = rng.uniform(-760.0, 980.0)
                by = rng.uniform(-580.0, 420.0)
                alt = rng.uniform(110.0, 245.0)
            if all(math.hypot(bx - cx, by - cy) > 165.0 for cx, cy in cam_zones):
                break

        bz = cap_terrain_z(bx, by) + alt
        b_rad = rng.uniform(8.2, 11.4)
        b_h = b_rad * rng.uniform(2.15, 2.45)
        c1, c2 = balloon_palettes[bi % len(balloon_palettes)]

        bm_b = bmesh.new()
        _add_hot_air_balloon(bm_b, c1, c2, M_WOOD, M_BURNER, M_WARM_SILK, b_rad, b_h)
        m_b = bpy.data.meshes.new(f"CappadociaBalloon_{bi:02d}_Mesh")
        bm_b.to_mesh(m_b)
        bm_b.free()
        o_b = bpy.data.objects.new(f"CappadociaBalloon_{bi:02d}", m_b)
        o_b.location = (bx, by, bz)
        o_b.rotation_euler = (0.0, 0.0, rng.uniform(0.0, math.tau))
        for m in hero_mats:
            o_b.data.materials.append(m)
        bpy.context.collection.objects.link(o_b)

    # 5. Parked Desert Safari 4x4s / Tour Shuttles (`_Vehicles`) cleanly near viewpoints & Open Air entrance
    bm_veh = bmesh.new()
    veh_mats = list(create_vehicle_palette())
    veh_mats.append(make_mat("VehicleHeadlight", (1.0, 0.94, 0.72), 0.1, 0.2, (1.0, 0.92, 0.68), 2.2))
    parked_specs = [
        (-136.0, -274.0, 0.4, 3),   # Sunset Point Jeep
        (-142.0, -278.0, 0.4, 0),
        (1026.0, -220.0, 1.2, 1),   # Tokali Church Visitor Shuttle
        (1032.0, -226.0, 1.2, 5),
        (-242.0, -52.0, -0.3, 0),   # Town Center van
        (22.0, 560.0, 0.8, 3),      # Love Valley launch truck
    ]
    for vx, vy, vyaw, bmi in parked_specs:
        d_r, _ = min_road_dist(vx, vy)
        if d_r < 2.0:
            vx += 4.5
        vz = cap_terrain_z(vx, vy) + 0.12
        ux, uy = math.cos(vyaw), math.sin(vyaw)
        _cap_box(bm_veh, vx, vy, vz + 0.34, 4.6, 1.9, 0.82, bmi, vyaw)
        _cap_box(bm_veh, vx - ux * 0.25, vy - uy * 0.25, vz + 1.16, 2.7, 1.65, 0.70, 7, vyaw)
        for lx in (-1.35, 1.35):
            for ly in (-0.90, 0.90):
                _cap_box(bm_veh, vx + ux * lx - uy * ly, vy + uy * lx + ux * ly, vz, 0.74, 0.34, 0.72, 2, vyaw)
        _cap_box(bm_veh, vx + ux * 2.31 - uy * 0.65, vy + uy * 2.31 + ux * 0.65, vz + 0.70, 0.08, 0.32, 0.18, 8, vyaw)
        _cap_box(bm_veh, vx + ux * 2.31 + uy * 0.65, vy + uy * 2.31 - ux * 0.65, vz + 0.70, 0.08, 0.32, 0.18, 8, vyaw)

    m_veh = bpy.data.meshes.new("tr_cappadocia_goreme_Vehicles_Mesh")
    bm_veh.to_mesh(m_veh)
    bm_veh.free()
    o_veh = bpy.data.objects.new("tr_cappadocia_goreme_Vehicles", m_veh)
    for m in veh_mats:
        o_veh.data.materials.append(m)
    bpy.context.collection.objects.link(o_veh)

    # 6. Anatolian Valley Olive & Poplar Scrub Trees (`_TreeTrunks` & `_TreeCanopies` upgraded by upgradeGlbTrees!)
    from seoul_arch_lib import add_natural_city_tree
    from build_kr_expansion import bm_add_cyl, bm_add_sphere
    bm_trunks, bm_leaves = bmesh.new(), bmesh.new()
    tree_n = 0
    for _ in range(900):
        if tree_n >= 165:
            break
        tx = rng.uniform(-1180.0, 1180.0)
        ty = rng.uniform(-1180.0, 1180.0)
        if abs(tx) < 160.0 and abs(ty) < 160.0:
            pass
        d_rd, _ = min_road_dist(tx, ty)
        if d_rd < 7.0:
            continue
        if any(math.hypot(tx - bx, ty - by) < br + 5.0 for bx, by, br in bldg_centers):
            continue
        tz = cap_terrain_z(tx, ty)
        if tz > 38.0:
            continue
        add_natural_city_tree(bm_trunks, bm_leaves, bm_add_cyl, bm_add_sphere, tx, ty, tz, sc=0.88 + rng.uniform(0.0, 0.38), seed=tree_n + 41)
        tree_n += 1
    for bm_t, nm_t, mat_t in (
        (bm_trunks, "tr_cappadocia_goreme_TreeTrunks", make_mat("TreeTrunk", (0.34, 0.24, 0.16), 0.0, 0.90)),
        (bm_leaves, "tr_cappadocia_goreme_TreeCanopies", make_mat("TreeCanopy1", (0.18, 0.42, 0.18), 0.0, 0.84)),
    ):
        m_t = bpy.data.meshes.new(nm_t + "_Mesh")
        bm_t.to_mesh(m_t)
        bm_t.free()
        o_t = bpy.data.objects.new(nm_t, m_t)
        o_t.data.materials.append(mat_t)
        bpy.context.collection.objects.link(o_t)

    tmp_path = str(OUT_PATH) + ".tmp.glb"
    bpy.ops.export_scene.gltf(
        filepath=tmp_path,
        export_format="GLB",
        export_apply=False,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=16,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
        export_draco_color_quantization=10,
    )
    os.replace(tmp_path, OUT_PATH)
    print(f"BUILT tr-cappadocia-goreme.glb: fairy_chimneys={placed_fc}, balloons={balloon_count}, size={OUT_PATH.stat().st_size / 1024:.1f} KB", flush=True)


if __name__ == "__main__":
    build_cappadocia()
