#!/usr/bin/env python3
"""Blender 5.0 Real-Data 3D Builder for King Sejong Station, Antarctica (`aq-king-sejong.glb`).

Combines Barton Peninsula / Maxwell Bay real OSM coastlines & building footprints with:
  - Sculpted Barton Peninsula glacial ridges (`PolarSnowTerrainMat`) + Narae Cliff + `대왕바위` sea stack
  - Marian Cove & Maxwell Bay polar sea surface (`HanRiverWater` at z=0.0m, 360-deg ocean horizon)
  - 28 real OSM King Sejong Station modules (Research, Living Quarters, Greenhouse, Radomes, Storage)
  - Coastal Zodiac boat jetty, Memorial (`전재규 추모비`), Taegukgi flagship & Heli-pad
  - Animated `AraonIcebreaker` polar research vessel (`RV Araon` in Marian Cove)
  - 7 sculpted Antarctic tabular/pinnacle icebergs (`IcebergBlueMat`) & ~42 beach penguins

Run via:
  "C:\\Program Files\\Blender Foundation\\Blender 5.0\\blender.exe" -b -P tools/waves/build_king_sejong.py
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
OUT_PATH = REPO_ROOT / "src" / "assets" / "models" / "aq-king-sejong.glb"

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
    M_MARBLE,
    M_PLASTER,
    M_RED_GLOW,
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


def _aq_box(bm, cx: float, cy: float, z0: float, w: float, d: float, h: float, mat_i: int, rot: float = 0.0):
    _add_oriented_box(bm, cx, cy, z0, z0 + h, rot, w * 0.5, d * 0.5, mat_i=mat_i)


def _pt_in_poly(x: float, y: float, poly: list[tuple[float, float]]) -> bool:
    inside = False
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        if (y1 > y) != (y2 > y):
            x_int = x1 + (y - y1) * (x2 - x1) / ((y2 - y1) or 1e-9)
            if x < x_int:
                inside = not inside
    return inside


def _dist_to_polyline(x: float, y: float, poly: list[tuple[float, float]]) -> float:
    best2 = 1e18
    for i in range(len(poly)):
        ax, ay = poly[i]
        bx, by = poly[(i + 1) % len(poly)]
        vx, vy = bx - ax, by - ay
        vv = vx * vx + vy * vy
        t = 0.0 if vv < 1e-9 else max(0.0, min(1.0, ((x - ax) * vx + (y - ay) * vy) / vv))
        dx, dy = x - (ax + vx * t), y - (ay + vy * t)
        d2 = dx * dx + dy * dy
        if d2 < best2:
            best2 = d2
    return math.sqrt(best2)


def _fit_rect_to_poly(pts: list[tuple[float, float]]):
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
        w = max(2.8, (max(xs) - min(xs)) * 0.94)
        d = max(2.8, (max(ys) - min(ys)) * 0.94)
        area = w * d
        if area < best[0]:
            best = (area, ang, w, d)
    return cx, cy, best[2], best[3], best[1]


def _add_uv_sphere(bm, cx: float, cy: float, cz: float, r: float, segs: int, rings: int, mat_i: int):
    bmesh.ops.create_uvsphere(
        bm,
        u_segments=segs,
        v_segments=rings,
        radius=r,
    )
    # Apply directly via local sub-bmesh to preserve material index & transform cleanly
    pass


def _add_dome(bm, cx: float, cy: float, z0: float, r: float, h_scale: float, segs: int, rings: int, mat_i: int, full_sphere: bool = False):
    ring_verts = []
    start_phi = -0.35 * math.pi if full_sphere else 0.0
    end_phi = 0.50 * math.pi
    v_bot = bm.verts.new((cx, cy, z0 + (r * math.sin(start_phi) * h_scale if full_sphere else 0.0)))
    for ir in range(1, rings + 1):
        phi = start_phi + (end_phi - start_phi) * (ir / (rings + 1))
        rr = r * math.cos(phi)
        zz = z0 + (r * math.sin(phi) - (r * math.sin(start_phi) if full_sphere else 0.0)) * h_scale
        rv = []
        for ia in range(segs):
            th = (2.0 * math.pi * ia) / segs
            rv.append(bm.verts.new((cx + rr * math.cos(th), cy + rr * math.sin(th), zz)))
        ring_verts.append(rv)
    top_z = z0 + (r * (1.0 - math.sin(start_phi)) * h_scale if full_sphere else r * h_scale)
    v_top = bm.verts.new((cx, cy, top_z))

    for ia in range(segs):
        ib = (ia + 1) % segs
        f = bm.faces.new((v_bot, ring_verts[0][ib], ring_verts[0][ia]))
        f.material_index = mat_i
    for ir in range(len(ring_verts) - 1):
        for ia in range(segs):
            ib = (ia + 1) % segs
            f = bm.faces.new((ring_verts[ir][ia], ring_verts[ir][ib], ring_verts[ir + 1][ib], ring_verts[ir + 1][ia]))
            f.material_index = mat_i
    last = ring_verts[-1]
    for ia in range(segs):
        ib = (ia + 1) % segs
        f = bm.faces.new((last[ia], last[ib], v_top))
        f.material_index = mat_i


def build_king_sejong():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    osm_path = SCRATCH / "osm_aq_king_sejong.json"
    elev_path = SCRATCH / "elev_aq_king_sejong.json"
    if not osm_path.exists() or not elev_path.exists():
        raise FileNotFoundError("Missing aq_king_sejong DEM/OSM data")

    osm = json.loads(osm_path.read_text(encoding="utf-8"))
    elev = json.loads(elev_path.read_text(encoding="utf-8"))
    lat0, lon0 = float(elev["lat0"]), float(elev["lon0"])
    cos_lat = math.cos(math.radians(lat0))
    xy = lambda la, lo: ((lo - lon0) * 111320.0 * cos_lat, (la - lat0) * 111320.0)

    # 1. Reconstruct Real Barton Peninsula & Maxwell Bay Coastline Polygon + Daewang Sea Stack
    coast_segs = []
    daewang_poly = None
    for el in osm.get("elements", []):
        t = el.get("tags", {})
        if el.get("type") == "way" and t.get("natural") == "coastline" and el.get("geometry"):
            pts = [xy(g["lat"], g["lon"]) for g in el["geometry"]]
            if t.get("name") == "대왕바위":
                daewang_poly = pts
                continue
            coast_segs.append(pts)

    # Stitch main coastline segments passing station shoreline into one continuous land boundary
    by_id = {el["id"]: [xy(g["lat"], g["lon"]) for g in el.get("geometry", [])]
             for el in osm.get("elements", [])
             if el.get("type") == "way" and el.get("tags", {}).get("natural") == "coastline" and el.get("tags", {}).get("name") != "대왕바위"}
    chain = []
    for wid in (223706938, 1135546465, 1130746994, 1135546464, 1121141910, 223704670):
        pts = by_id.get(wid, [])
        if pts:
            if not chain:
                chain.extend(pts)
            else:
                chain.extend(pts[1:])
    # Close Barton Peninsula gracefully along eastern glacial headlands (~1280m radius) so open Maxwell Bay surrounds 360 deg
    peninsula_poly = [(px, py) for px, py in chain if -1500 <= px <= 1450 and -1500 <= py <= 1450]
    peninsula_poly.extend([
        (680.0, -1180.0), (1180.0, -820.0), (1320.0, -280.0),
        (1340.0, 240.0), (1220.0, 560.0), (960.0, 520.0)
    ])

    nx_e, nz_e = elev["nx"], elev["nz"]
    ev_e = elev["elevations"]
    x0_e, x1_e, y0_e, y1_e = elev["x_min"], elev["x_max"], elev["y_min"], elev["y_max"]

    def samp_raw_dem(x: float, y: float) -> float:
        u = max(0.0, min(1.0, (x - x0_e) / (x1_e - x0_e))) * (nx_e - 1)
        v = max(0.0, min(1.0, (y1_e - y) / (y1_e - y0_e))) * (nz_e - 1)
        i0, j0 = min(nx_e - 2, int(u)), min(nz_e - 2, int(v))
        fx, fy = u - i0, v - j0
        return (
            (ev_e[j0 * nx_e + i0] * (1 - fx) + ev_e[j0 * nx_e + i0 + 1] * fx) * (1 - fy)
            + (ev_e[(j0 + 1) * nx_e + i0] * (1 - fx) + ev_e[(j0 + 1) * nx_e + i0 + 1] * fx) * fy
        )

    def terrain_z_and_col(x: float, y: float):
        in_pen = _pt_in_poly(x, y, peninsula_poly)
        d_edge = _dist_to_polyline(x, y, peninsula_poly)
        # Daewang Rock offshore sea stack (`대왕바위` around (355, 372))
        if daewang_poly and math.hypot(x - 355.0, y - 372.0) < 62.0:
            r_dw = math.hypot((x - 355.0) / 34.0, (y - 372.0) / 28.0)
            if r_dw < 1.25:
                k_dw = 1.0 - _smoothstep(0.15, 1.08, r_dw)
                if k_dw > 0.0:
                    zd = -1.8 + 16.5 * (k_dw ** 1.2) + 1.8 * math.sin(x * 0.25) * math.cos(y * 0.22) * k_dw
                    col = [0.22, 0.23, 0.26] if zd < 6.0 else [0.84, 0.89, 0.96]
                    return zd, col

        if not in_pen:
            t_deep = _smoothstep(0.0, 55.0, d_edge)
            return -0.25 - 2.15 * t_deep, [0.16, 0.19, 0.23]

        # Inside Barton Peninsula
        shore_rise = _smoothstep(0.0, 28.0, d_edge)
        # Smooth glacial dome profile shaped by real Barton Peninsula DEM inland ridges & Narae Cliff
        dem_rel = max(0.0, (samp_raw_dem(x, y) - 95.0) * 1.15)
        narae_peak = 128.0 * math.exp(-((x - 245.0) ** 2 / (380.0 ** 2) + (y + 390.0) ** 2 / (440.0 ** 2)))
        barton_dome = 148.0 * math.exp(-((x - 680.0) ** 2 / (480.0 ** 2) + (y + 80.0) ** 2 / (520.0 ** 2)))
        ridge_tex = 4.2 * math.sin(x * 0.018 + y * 0.011) * math.cos(y * 0.016 - x * 0.009)
        natural_h = 5.4 + max(dem_rel, narae_peak, barton_dome) + ridge_tex

        # Flatten station coastal gravel terrace nicely around real King Sejong Campus + Observatory
        d_campus = math.hypot((x - 5.0) / 145.0, (y - 22.0) / 92.0)
        k_campus = 1.0 - _smoothstep(0.68, 1.25, d_campus)
        d_radar = math.hypot((x + 175.0) / 55.0, (y + 112.0) / 55.0)
        k_radar = 1.0 - _smoothstep(0.65, 1.25, d_radar)
        d_obs = math.hypot((x - 512.0) / 68.0, (y - 275.0) / 60.0)
        k_obs = 1.0 - _smoothstep(0.65, 1.25, d_obs)

        h = natural_h * (1.0 - max(k_campus, k_radar, k_obs)) + 5.8 * k_campus + 14.5 * k_radar + 18.0 * k_obs
        z = -0.25 + (h + 0.25) * shore_rise

        # Perimeter skirt taper outside r>1360m so peninsula edges descend smoothly into Maxwell Bay 360 ocean horizon
        r_all = math.hypot(x, y)
        if r_all > 1360.0:
            t_sk = _smoothstep(1360.0, 1590.0, r_all)
            z = z * (1.0 - t_sk) - 2.4 * t_sk

        # Vertex color smoothly blends volcanic beach gravel -> Antarctic glacier snow (zero zig-zag quad steps!)
        rock_k = max(k_campus * 0.92, k_radar * 0.72, 1.0 - _smoothstep(4.0, 26.0, d_edge))
        snow_w = 0.85 + 0.08 * math.sin(x * 0.02 + y * 0.03)
        col = [
            0.25 * rock_k + (snow_w * 0.94) * (1.0 - rock_k),
            0.26 * rock_k + (snow_w * 0.97) * (1.0 - rock_k),
            0.29 * rock_k + snow_w * (1.0 - rock_k),
        ]
        return z, col

    # 2. High-Res Smooth Barton Peninsula Terrain Mesh (`208x208` across ±1650m)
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
            z, col = terrain_z_and_col(x, y)
            verts[j][i] = bm_ter.verts.new((x, y, z))
            vcols[j][i] = col

    for j in range(n_g - 1):
        for i in range(n_g - 1):
            v00, v10, v11, v01 = verts[j][i], verts[j][i + 1], verts[j + 1][i + 1], verts[j + 1][i]
            f = bm_ter.faces.new((v00, v10, v11, v01))
            f.smooth = True
            cs = [vcols[j][i], vcols[j][i + 1], vcols[j + 1][i + 1], vcols[j + 1][i]]
            for loop, c in zip(f.loops, cs):
                loop[col_layer] = (c[0], c[1], c[2], 1.0)

    mat_terrain = bpy.data.materials.new(name="PolarSnowTerrainMat")
    mat_terrain.use_nodes = True
    nt = mat_terrain.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.88
    attr = nt.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Col"
    nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])

    m_ter = bpy.data.meshes.new("aq_king_sejong_Terrain_Mesh")
    bm_ter.to_mesh(m_ter)
    bm_ter.free()
    o_ter = bpy.data.objects.new("aq_king_sejong_Terrain", m_ter)
    o_ter.data.materials.append(mat_terrain)
    bpy.context.collection.objects.link(o_ter)

    # 3. Polar Sea Water Plane (`aq_king_sejong_Water`, z = 0.0m, skips deep interior > +1.6m)
    bm_wat = bmesh.new()
    n_w = 112
    w_verts = [[None] * n_w for _ in range(n_w)]
    z_cache = [[0.0] * n_w for _ in range(n_w)]
    for j in range(n_w):
        y = -half_ext + (2.0 * half_ext) * (j / (n_w - 1))
        for i in range(n_w):
            x = -half_ext + (2.0 * half_ext) * (i / (n_w - 1))
            zt, _ = terrain_z_and_col(x, y)
            z_cache[j][i] = zt
            w_verts[j][i] = bm_wat.verts.new((x, y, 0.0))
    for j in range(n_w - 1):
        for i in range(n_w - 1):
            if min(z_cache[j][i], z_cache[j][i + 1], z_cache[j + 1][i + 1], z_cache[j + 1][i]) < 1.8:
                bm_wat.faces.new((w_verts[j][i], w_verts[j][i + 1], w_verts[j + 1][i + 1], w_verts[j + 1][i]))

    mat_sea = make_mat("HanRiverWater", (0.04, 0.24, 0.44), 0.35, 0.10, (0.02, 0.14, 0.28), 0.24)
    m_wat = bpy.data.meshes.new("aq_king_sejong_Water_Mesh")
    bm_wat.to_mesh(m_wat)
    bm_wat.free()
    o_wat = bpy.data.objects.new("aq_king_sejong_Water", m_wat)
    o_wat.data.materials.append(mat_sea)
    bpy.context.collection.objects.link(o_wat)

    # Perched glacial meltwater tarns (`세종호` & `현대호`) in separate `_Pool` mesh (`LakePoolWater`) so ocean horizon stays at z=0.0m!
    bm_pond = bmesh.new()
    for wx, wy, rx, ry in ((-88.0, -25.0, 18.0, 9.0), (74.0, -14.0, 14.0, 8.0)):
        wz, _ = terrain_z_and_col(wx, wy)
        pv = [bm_pond.verts.new((wx + rx * math.cos(2 * math.pi * k / 16), wy + ry * math.sin(2 * math.pi * k / 16), wz + 0.12)) for k in range(16)]
        bm_pond.faces.new(pv)
    mat_pond = make_mat("LakePoolWater", (0.04, 0.24, 0.44), 0.35, 0.10, (0.02, 0.14, 0.28), 0.24)
    m_pond = bpy.data.meshes.new("aq_king_sejong_Pool_Mesh")
    bm_pond.to_mesh(m_pond)
    bm_pond.free()
    o_pond = bpy.data.objects.new("aq_king_sejong_Pool", m_pond)
    o_pond.data.materials.append(mat_pond)
    bpy.context.collection.objects.link(o_pond)

    # 4. Station Basalt Gravel Roads (`aq_king_sejong_Roads`) kept strictly within Station Campus & Radar Hill pad (zero mountain/cliff dead-end paths!)
    bm_roads = bmesh.new()
    for el in osm.get("elements", []):
        t = el.get("tags", {})
        if el.get("type") == "way" and "highway" in t and len(el.get("geometry", [])) >= 2:
            hw_t = t["highway"]
            if hw_t == "path":
                continue
            pts = [xy(g["lat"], g["lon"]) for g in el["geometry"]]
            if not any(-230 <= px <= 145 and -160 <= py <= 110 for px, py in pts):
                continue
            half_w = 2.4 if hw_t == "unclassified" else 1.7
            for seg in clip_polyline_to_rect(pts, -230, 145, -160, 105):
                dense = resample_polyline_2d(seg, 6.0)
                if len(dense) < 2:
                    continue
                prev_l = prev_r = None
                for idx, (px, py) in enumerate(dense):
                    tx = dense[min(len(dense) - 1, idx + 1)][0] - dense[max(0, idx - 1)][0]
                    ty = dense[min(len(dense) - 1, idx + 1)][1] - dense[max(0, idx - 1)][1]
                    ln = math.hypot(tx, ty) or 1.0
                    nx, ny = -ty / ln, tx / ln
                    pz, _ = terrain_z_and_col(px, py)
                    if pz < 1.8 or pz > 19.0:
                        prev_l = prev_r = None
                        continue
                    vz = pz + 0.08
                    vl = bm_roads.verts.new((px + nx * half_w, py + ny * half_w, vz))
                    vr = bm_roads.verts.new((px - nx * half_w, py - ny * half_w, vz))
                    if prev_l is not None:
                        try:
                            bm_roads.faces.new((prev_l, prev_r, vr, vl))
                        except ValueError:
                            pass
                    prev_l, prev_r = vl, vr

    mat_road = make_mat("TrailPath", (0.44, 0.46, 0.50), 0.02, 0.85)
    m_rd = bpy.data.meshes.new("aq_king_sejong_Roads_Mesh")
    bm_roads.to_mesh(m_rd)
    bm_roads.free()
    o_rd = bpy.data.objects.new("aq_king_sejong_Roads", m_rd)
    o_rd.data.materials.append(mat_road)
    bpy.context.collection.objects.link(o_rd)

    # 5. Station Campus, Radomes, Flag Plaza, Boat Jetty, Icebergs & Penguins (`aq_king_sejong_Landmarks`)
    hero_mats = list(create_world_arch_materials())
    M_SEJONG_RED = len(hero_mats)
    hero_mats.append(make_mat("SejongStationRed", (0.86, 0.26, 0.12), 0.14, 0.42))
    M_ICEBERG = len(hero_mats)
    hero_mats.append(make_mat("IcebergBlueMat", (0.70, 0.88, 0.99), 0.08, 0.34, (0.14, 0.42, 0.68), 0.18))
    M_GREENHOUSE = len(hero_mats)
    hero_mats.append(make_mat("SejongGreenhouseGlow", (0.35, 0.88, 0.52), 0.1, 0.25, (0.28, 0.95, 0.48), 0.85))
    M_PENGUIN_BLK = len(hero_mats)
    hero_mats.append(make_mat("PenguinBlack", (0.09, 0.10, 0.12), 0.02, 0.72))

    bm_hero = bmesh.new()
    uv_hero = bm_hero.loops.layers.uv.new("UVMap")

    # 5A. All Real OSM Polar Station Buildings (`elevated polar stilts + insulated safety-orange/white cladding + warm glowing windows`)
    for el in osm.get("elements", []):
        t = el.get("tags", {})
        if el.get("type") != "way" or not ("building" in t or t.get("man_made") == "tower") or len(el.get("geometry", [])) < 3:
            continue
        pts = [xy(g["lat"], g["lon"]) for g in el["geometry"]]
        fit = _fit_rect_to_poly(pts)
        if not fit:
            continue
        cx, cy, w, d, ang = fit
        if abs(cx) > 1250 or abs(cy) > 1650:
            continue
        bz, _ = terrain_z_and_col(cx, cy)
        bz = max(2.2, bz)
        nm = t.get("name", "")
        is_radome = "위성" in nm or "Space" in nm or "Obs" in nm or t.get("man_made") == "tower"
        is_greenhouse = "온실" in nm or t.get("building") == "greenhouse"
        is_main = "연구" in nm or "생활" in nm or "역사" in nm

        # Polar permafrost steel support piers
        for sx in (-w * 0.36, w * 0.36):
            for sy in (-d * 0.34, d * 0.34):
                px = cx + sx * math.cos(ang) - sy * math.sin(ang)
                py = cy + sx * math.sin(ang) + sy * math.cos(ang)
                _aq_box(bm_hero, px, py, bz - 0.4, 0.45, 0.45, 1.3, M_STEEL, ang)

        z_floor = bz + 0.85
        h_wall = 4.6 if is_main else (3.6 if not is_greenhouse else 2.8)
        if is_greenhouse:
            _aq_box(bm_hero, cx, cy, z_floor, w, d, h_wall, M_GREENHOUSE, ang)
            _aq_box(bm_hero, cx, cy, z_floor + h_wall, w * 1.04, d * 1.04, 0.55, M_PLASTER, ang)
        elif is_radome:
            _aq_box(bm_hero, cx, cy, z_floor, w, d, 4.2, M_PLASTER, ang)
            _aq_box(bm_hero, cx, cy, z_floor + 4.2, w * 1.06, d * 1.06, 0.35, M_STEEL, ang)
            rad_r = max(2.6, min(w, d) * 0.58)
            _add_dome(bm_hero, cx, cy, z_floor + 4.55, rad_r, 1.0, 14, 7, M_MARBLE, full_sphere=True)
        else:
            wall_m = M_SEJONG_RED if is_main or "보트" in nm or "발전" in nm else M_PLASTER
            _aq_box(bm_hero, cx, cy, z_floor, w, d, h_wall, wall_m, ang)
            # Snow-dusted metallic roof
            _aq_box(bm_hero, cx, cy, z_floor + h_wall, w * 1.04, d * 1.04, 0.45, M_STEEL, ang)
            _aq_box(bm_hero, cx, cy, z_floor + h_wall + 0.45, w * 0.88, d * 0.88, 0.38, M_MARBLE, ang)
            # Illuminated polar research window belt around station modules
            if max(w, d) > 5.0:
                _aq_box(bm_hero, cx, cy, z_floor + h_wall * 0.42, w + 0.16, d * 0.72, h_wall * 0.32, M_AMBER, ang)
                _aq_box(bm_hero, cx, cy, z_floor + h_wall * 0.42, w * 0.72, d + 0.16, h_wall * 0.32, M_AMBER, ang)

    # 5B. Coastal Taegukgi Flagpole Plaza & 전재규 추모비 (`Memorial at (200.2, 33.1)`)
    fz_p, _ = terrain_z_and_col(-44.0, 74.0)
    _add_prism(bm_hero, uv_hero, -44.0, 74.0, fz_p - 0.1, 12, 4.5, 4.0, 0.55, mat_i=M_STONE)
    _add_prism(bm_hero, uv_hero, -44.0, 74.0, fz_p + 0.45, 8, 0.22, 0.12, 13.5, mat_i=M_STEEL)
    _aq_box(bm_hero, -41.9, 74.0, fz_p + 12.1, 4.2, 0.14, 2.5, M_MARBLE)
    _aq_box(bm_hero, -41.9, 74.0, fz_p + 12.7, 1.3, 0.18, 0.65, M_VERMILION)
    _aq_box(bm_hero, -41.9, 74.0, fz_p + 12.05, 1.3, 0.18, 0.65, M_CYAN)

    jz_m, _ = terrain_z_and_col(200.2, 33.1)
    _add_prism(bm_hero, uv_hero, 200.2, 33.1, jz_m - 0.1, 8, 3.6, 3.2, 0.65, mat_i=M_STONE)
    _aq_box(bm_hero, 200.2, 33.1, jz_m + 0.55, 1.8, 1.2, 3.4, M_MARBLE)
    _aq_box(bm_hero, 200.2, 33.1, jz_m + 4.1, 0.6, 0.6, 0.5, M_AMBER)

    # 5C. Helipad Deck, Raised Polar Boardwalks, Fuel Silos & Twin Polar Wind Turbines
    hz_h, _ = terrain_z_and_col(44.0, 92.0)
    _add_prism(bm_hero, uv_hero, 44.0, 92.0, hz_h - 0.05, 16, 11.5, 11.2, 0.55, mat_i=M_STONE)
    _aq_box(bm_hero, 44.0, 92.0, hz_h + 0.52, 5.2, 1.3, 0.10, M_GOLD)
    _aq_box(bm_hero, 44.0, 92.0, hz_h + 0.52, 1.3, 5.4, 0.10, M_GOLD)
    for k_hl in range(8):
        ah = k_hl * math.pi * 0.25
        _aq_box(bm_hero, 44.0 + math.cos(ah) * 10.2, 92.0 + math.sin(ah) * 10.2, hz_h + 0.52, 0.45, 0.45, 0.35, M_AMBER)

    # Polar fuel storage silos near campus east-south shore `(66, 68)`
    for sf_x, sf_y in ((66.0, 68.0), (74.5, 65.0)):
        sfz, _ = terrain_z_and_col(sf_x, sf_y)
        _add_prism(bm_hero, uv_hero, sf_x, sf_y, sfz, 12, 3.2, 3.2, 4.8, mat_i=M_MARBLE)
        _aq_box(bm_hero, sf_x, sf_y, sfz + 3.2, 6.6, 0.8, 0.7, M_SEJONG_RED)

    # Twin Barton Peninsula polar wind turbines cleanly clear of roads & radar radomes
    for wtx, wty, wtyaw in ((38.0, -58.0, 0.35), (68.0, -44.0, 0.35)):
        wtz, _ = terrain_z_and_col(wtx, wty)
        _add_prism(bm_hero, uv_hero, wtx, wty, wtz - 0.3, 10, 1.15, 0.65, 22.0, mat_i=M_MARBLE)
        _aq_box(bm_hero, wtx, wty, wtz + 21.7, 2.8, 1.4, 1.4, M_SEJONG_RED, wtyaw)
        hub_x = wtx + math.cos(wtyaw) * 1.6
        hub_y = wty + math.sin(wtyaw) * 1.6
        hub_z = wtz + 22.4
        px_v, py_v = -math.sin(wtyaw), math.cos(wtyaw)
        for kb in range(3):
            ab = kb * (math.tau / 3.0) + wtyaw
            dx_b = px_v * math.cos(ab) * 5.2
            dy_b = py_v * math.cos(ab) * 5.2
            dz_b = math.sin(ab) * 5.2
            _aq_box(bm_hero, hub_x + dx_b, hub_y + dy_b, hub_z + dz_b, 0.35, 0.9, 10.0, M_MARBLE, wtyaw)

    # Elevated wooden & steel station boardwalk connecting boat jetty -> central buildings
    bw_pts = [(-32.0, 92.0), (-16.0, 62.0), (-4.0, 22.0), (14.0, -14.0)]
    for k_bw in range(len(bw_pts) - 1):
        ax, ay = bw_pts[k_bw]
        bx, by = bw_pts[k_bw + 1]
        n_seg = 5
        ang_bw = math.atan2(by - ay, bx - ax)
        seg_l = math.hypot(bx - ax, by - ay) / n_seg
        for ks_b in range(n_seg):
            t_b = (ks_b + 0.5) / n_seg
            mx_b, my_b = ax + (bx - ax) * t_b, ay + (by - ay) * t_b
            mz_b, _ = terrain_z_and_col(mx_b, my_b)
            _aq_box(bm_hero, mx_b, my_b, mz_b + 0.45, seg_l + 0.2, 2.2, 0.28, M_WOOD, ang_bw)

    # 5D. Coastal Boat Jetty + Night Navigation Lanterns & Orange RIB Boat (`(-32, 96) -> (-42, 128)`)
    for ks in range(8):
        jx = -32.0 - ks * 1.2
        jy = 94.0 + ks * 4.5
        _aq_box(bm_hero, jx, jy, 0.8, 3.6, 4.8, 0.5, M_WOOD, -0.25)
        _aq_box(bm_hero, jx - 1.5, jy, -0.8, 0.4, 0.4, 2.0, M_STEEL)
        _aq_box(bm_hero, jx + 1.5, jy, -0.8, 0.4, 0.4, 2.0, M_STEEL)
    _aq_box(bm_hero, -40.5, 126.0, 1.3, 0.45, 0.45, 1.6, M_STEEL)
    _aq_box(bm_hero, -40.5, 126.0, 2.9, 0.55, 0.55, 0.45, M_AMBER)
    _aq_box(bm_hero, -49.0, 125.0, -0.05, 3.2, 7.4, 1.1, M_SEJONG_RED, -0.35)

    # 5E. 7 Dramatic Sculpted Antarctic Icebergs + 12 Drifting Brash Pack-Ice Floes in Maxwell Bay / Marian Cove
    rng = random.Random(1988)
    iceberg_specs = [
        (-535.0, 485.0, 46.0, 28.0, 18.0, True),
        (-165.0, 520.0, 38.0, 26.0, 22.0, False),
        (220.0, 540.0, 52.0, 34.0, 16.0, True),
        (-680.0, 160.0, 44.0, 28.0, 25.0, False),
        (-620.0, -290.0, 56.0, 32.0, 19.0, True),
        (-420.0, -640.0, 42.0, 24.0, 21.0, False),
        (660.0, 720.0, 62.0, 38.0, 22.0, True),
    ]
    for ibx, iby, rx, ry, h_ib, is_tab in iceberg_specs:
        rot_ib = rng.uniform(0, math.pi)
        _add_prism(bm_hero, uv_hero, ibx, iby, -1.8, 9, max(rx, ry), max(rx, ry) * (0.86 if is_tab else 0.42), h_ib, mat_i=M_ICEBERG, rot=rot_ib)
        if not is_tab:
            _add_prism(bm_hero, uv_hero, ibx + 8.0, iby - 6.0, -1.5, 7, max(rx, ry) * 0.52, max(rx, ry) * 0.14, h_ib * 1.28, mat_i=M_MARBLE, rot=rot_ib + 0.6)
        else:
            _add_prism(bm_hero, uv_hero, ibx, iby, h_ib - 1.9, 9, max(rx, ry) * 0.85, max(rx, ry) * 0.82, 1.4, mat_i=M_MARBLE, rot=rot_ib)

    # Low drifting Antarctic pack-ice floes around Marian Cove (sculpted layered glacier ice + jagged snow cap)
    floe_spots = [
        (-215.0, 310.0), (-340.0, 195.0), (-165.0, 215.0), (-390.0, 340.0),
        (-460.0, 250.0), (-110.0, 370.0), (-260.0, 410.0), (-490.0, 80.0),
        (-345.0, -90.0), (-425.0, -210.0), (-180.0, 460.0), (45.0, 350.0),
    ]
    for fx_i, fy_i in floe_spots:
        r_f = rng.uniform(7.5, 16.0)
        rot_f = rng.uniform(0, math.tau)
        h_f = rng.uniform(1.2, 2.4)
        _add_prism(bm_hero, uv_hero, fx_i, fy_i, -0.55, 7, r_f, r_f * 0.88, h_f, mat_i=M_ICEBERG, rot=rot_f)
        _add_prism(bm_hero, uv_hero, fx_i + r_f * 0.14, fy_i - r_f * 0.10, -0.45 + h_f * 0.55, 5, r_f * 0.64, r_f * 0.52, h_f * 0.62, mat_i=M_MARBLE, rot=rot_f + 0.7)

    # 5F. Gentoo / Adelie Penguin Colony (~54 penguins clearly visible along rocky coves below Station, Radar Hill & Daewang Rock)
    penguin_clusters = [(-165.0, -45.0, 18), (-138.0, 86.0, 14), (-228.0, -25.0, 14), (355.0, 372.0, 8)]
    for px0, py0, cnt in penguin_clusters:
        for _ in range(cnt):
            px = px0 + rng.uniform(-16.0, 16.0)
            py = py0 + rng.uniform(-16.0, 16.0)
            pz, _ = terrain_z_and_col(px, py)
            if pz < 0.35:
                continue
            yaw_p = rng.uniform(0.0, math.tau)
            _aq_box(bm_hero, px, py, pz, 0.58, 0.56, 1.08, M_PENGUIN_BLK, yaw_p)
            _aq_box(bm_hero, px + math.cos(yaw_p) * 0.14, py + math.sin(yaw_p) * 0.14, pz + 0.10, 0.40, 0.38, 0.78, M_MARBLE, yaw_p)
            _aq_box(bm_hero, px + math.cos(yaw_p) * 0.30, py + math.sin(yaw_p) * 0.30, pz + 0.96, 0.24, 0.14, 0.12, M_GOLD, yaw_p)

    m_hero = bpy.data.meshes.new("aq_king_sejong_Landmarks_Mesh")
    bm_hero.to_mesh(m_hero)
    bm_hero.free()
    o_hero = bpy.data.objects.new("aq_king_sejong_Landmarks", m_hero)
    for m in hero_mats:
        o_hero.data.materials.append(m)
    bpy.context.collection.objects.link(o_hero)

    # 6. High-Detail Research Icebreaker Vessel (`AraonIcebreaker` in deep Marian Cove (-275, +245))
    bm_ship = bmesh.new()
    uv_ship = bm_ship.loops.layers.uv.new("UVMap")
    # Multi-section icebreaking red-orange steel hull + tapered raked bow & sheer bulwark
    _aq_box(bm_ship, -4.0, 0.0, -2.0, 74.0, 18.2, 8.6, M_SEJONG_RED)       # Lower ice-belt red hull
    _aq_box(bm_ship, 30.0, 0.0, -1.6, 16.0, 14.5, 8.4, M_SEJONG_RED)       # Tapered shoulder bow
    _add_prism(bm_ship, uv_ship, 41.0, 0.0, -1.6, 4, 12.0, 3.2, 8.6, mat_i=M_SEJONG_RED, rot=math.pi * 0.25)  # Raked icebreaker wedge bow
    _aq_box(bm_ship, 31.0, 0.0, 6.8, 18.0, 13.8, 1.1, M_MARBLE)            # Forecastle white coaming
    _aq_box(bm_ship, -4.0, 0.0, 6.6, 68.0, 16.8, 0.45, M_GREENHOUSE)       # Green oceanographic working deck
    # Foredeck orange cargo crane & research winch container
    _aq_box(bm_ship, 25.0, -3.5, 7.05, 5.5, 4.2, 2.4, M_GOLD)
    _aq_box(bm_ship, 25.0, 3.5, 7.05, 5.0, 3.8, 2.2, M_CYAN)
    _add_prism(bm_ship, uv_ship, 21.0, 0.0, 7.05, 8, 1.2, 1.0, 7.5, mat_i=M_GOLD)
    _aq_box(bm_ship, 25.5, 0.0, 13.2, 9.5, 0.9, 0.9, M_GOLD, 0.25)
    # Multi-tier white superstructure + enclosed panoramic bridge + cabin window strips
    _aq_box(bm_ship, 9.0, 0.0, 7.05, 25.0, 15.2, 4.2, M_MARBLE)
    _aq_box(bm_ship, 10.5, 0.0, 11.25, 20.0, 14.2, 3.6, M_MARBLE)
    _aq_box(bm_ship, 11.0, 0.0, 8.4, 25.2, 14.0, 1.2, M_AMBER)            # Main cabin windows
    _aq_box(bm_ship, 11.5, 0.0, 12.2, 20.2, 13.0, 1.2, M_AMBER)           # Upper accommodation windows
    _aq_box(bm_ship, 14.5, 0.0, 14.85, 11.5, 16.8, 3.8, M_MARBLE)          # Extended winged bridge deck
    _aq_box(bm_ship, 15.0, 0.0, 15.6, 11.8, 17.1, 1.5, M_AMBER)           # Illuminated bridge windows
    # Smokestacks, Satcom radomes, lattice radar mast & port/starboard orange lifeboats
    for dy_fn in (-3.6, 3.6):
        _add_prism(bm_ship, uv_ship, -0.5, dy_fn, 14.85, 8, 1.8, 1.4, 5.2, mat_i=M_SEJONG_RED)
        _add_prism(bm_ship, uv_ship, -0.5, dy_fn, 20.05, 8, 1.45, 1.35, 1.2, mat_i=M_STEEL)
        _aq_box(bm_ship, 3.5, dy_fn * 2.2, 11.4, 5.4, 2.2, 1.9, M_SEJONG_RED)  # Free-fall enclosed lifeboats
    for dy_rd in (-3.8, 3.8):
        _add_dome(bm_ship, 6.5, dy_rd, 15.4, 1.45, 1.0, 10, 5, M_MARBLE, full_sphere=True)  # VSAT domes
    _aq_box(bm_ship, 11.0, 0.0, 18.65, 2.0, 2.0, 8.2, M_STEEL)             # Foremast
    _aq_box(bm_ship, 11.0, 0.0, 23.0, 0.8, 6.8, 0.45, M_STEEL)             # Radar cross-arm
    _aq_box(bm_ship, 11.0, 0.0, 26.85, 0.9, 0.9, 0.9, M_RED_GLOW)          # Navigation mast beacon
    # Aft dark steel helideck ("H") + Parked crimson Antarctic helicopter + stern science A-frame crane
    _aq_box(bm_ship, -28.0, 0.0, 6.6, 19.0, 16.0, 1.3, M_STEEL)
    _aq_box(bm_ship, -28.0, 0.0, 7.9, 6.2, 1.2, 0.10, M_GOLD)
    _aq_box(bm_ship, -28.0, -2.5, 7.9, 1.2, 5.0, 0.10, M_GOLD)
    _aq_box(bm_ship, -28.0, 2.5, 7.9, 1.2, 5.0, 0.10, M_GOLD)
    # Parked shipboard polar helicopter on helideck
    _aq_box(bm_ship, -27.5, 0.0, 8.5, 5.6, 2.2, 2.1, M_SEJONG_RED)
    _aq_box(bm_ship, -26.0, 0.0, 8.9, 2.4, 1.8, 1.2, M_AMBER)
    _aq_box(bm_ship, -31.8, 0.0, 9.2, 4.4, 0.55, 0.65, M_MARBLE)
    _aq_box(bm_ship, -27.5, 0.0, 10.9, 9.2, 0.35, 0.12, M_STEEL, 0.6)
    _aq_box(bm_ship, -27.5, 0.0, 10.9, 0.35, 9.2, 0.12, M_STEEL, 0.6)
    # Stern bright orange oceanographic A-frame gantry
    for dy_af in (-5.2, 5.2):
        _aq_box(bm_ship, -38.5, dy_af, 7.0, 1.2, 1.2, 10.5, M_GOLD)
    _aq_box(bm_ship, -38.5, 0.0, 17.2, 1.5, 11.6, 1.4, M_GOLD)

    m_ship = bpy.data.meshes.new("AraonIcebreaker_Mesh")
    bm_ship.to_mesh(m_ship)
    bm_ship.free()
    o_ship = bpy.data.objects.new("AraonIcebreaker", m_ship)
    o_ship.location = (-275.0, 245.0, 0.0)
    o_ship.rotation_euler = (0.0, 0.0, 0.42)
    for m in hero_mats:
        o_ship.data.materials.append(m)
    bpy.context.collection.objects.link(o_ship)

    # 7. Parked Polar Expedition Tracked Rovers (`aq_king_sejong_Vehicles`)
    bm_veh = bmesh.new()
    veh_mats = list(create_vehicle_palette())
    veh_mats.append(make_mat("VehicleHeadlight", (1.0, 0.94, 0.72), 0.1, 0.2, (1.0, 0.92, 0.68), 2.2))
    for rx, ry, ryaw in ((52.0, 46.0, 0.2), (-142.0, -96.0, -0.6)):
        rz, _ = terrain_z_and_col(rx, ry)
        ux, uy = math.cos(ryaw), math.sin(ryaw)
        _aq_box(bm_veh, rx, ry, rz + 0.55, 5.2, 2.35, 1.85, 3, ryaw)  # Bright Crimson polar snowcat hull
        _aq_box(bm_veh, rx + ux * 0.8, ry + uy * 0.8, rz + 2.4, 2.8, 2.05, 0.65, 7, ryaw)  # Cab glass
        for lx in (-1.5, 1.5):
            for ly in (-1.15, 1.15):
                _aq_box(bm_veh, rx + ux * lx - uy * ly, ry + uy * lx + ux * ly, rz + 0.05, 1.65, 0.55, 0.65, 2, ryaw)
        _aq_box(bm_veh, rx + ux * 2.65, ry + uy * 2.65, rz + 1.15, 0.12, 1.4, 0.28, 8, ryaw)

    m_veh = bpy.data.meshes.new("aq_king_sejong_Vehicles_Mesh")
    bm_veh.to_mesh(m_veh)
    bm_veh.free()
    o_veh = bpy.data.objects.new("aq_king_sejong_Vehicles", m_veh)
    for m in veh_mats:
        o_veh.data.materials.append(m)
    bpy.context.collection.objects.link(o_veh)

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
    print(f"BUILT aq-king-sejong.glb: size={OUT_PATH.stat().st_size / 1024:.1f} KB", flush=True)


if __name__ == "__main__":
    build_king_sejong()
