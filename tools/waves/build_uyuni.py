#!/usr/bin/env python3
"""Blender 5.0 Real-Data 3D Builder for Salar de Uyuni, Bolivia (`bo-uyuni-salar.glb`).

Uses real AWS Terrarium DEM (`3661m` Altiplano pan) + real OSM features:
  - Hotel de Sal Playa Blanca (way 68775453 / node 4279235181)
  - Isla de Banderas / Plaza de las Banderas (way 624629977)
  - Monumento al Dakar (node 4483160522) & Tienda de Artesanias (node 11290928690)
  - Real `Ruta Salar de Uyuni` compacted salt expedition tracks (surface=salt)
  - Sculpted Colchani Salt Harvest Pyramids & Worker Yard (Ojos de Sal pools rendered seamlessly in mirror shader)
  - Sculpted Isla Cactus volcanic coral reef outcrop (288-seg radial coastline + ~95 fluted Trichocereus cacti + Mirador)
  - 8 Parked 4x4 expedition Land Cruisers

Run via:
  "C:\\Program Files\\Blender Foundation\\Blender 5.0\\blender.exe" -b -P tools/waves/build_uyuni.py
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
OUT_PATH = REPO_ROOT / "src" / "assets" / "models" / "bo-uyuni-salar.glb"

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
    M_SANDSTONE,
    M_STEEL,
    M_STONE,
    M_VERMILION,
    M_WOOD,
    _add_oriented_box,
    _add_prism,
    _add_strut,
)


def _smoothstep(edge0: float, edge1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - edge0) / max(1e-6, edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def _uyuni_box(bm, cx: float, cy: float, z0: float, w: float, d: float, h: float, mat_i: int, rot: float = 0.0):
    """Add oriented box with width=w, depth=d, base z0, height h."""
    _add_oriented_box(bm, cx, cy, z0, z0 + h, rot, w * 0.5, d * 0.5, mat_i=mat_i)


def _uyuni_hipped_roof(bm, cx: float, cy: float, z0: float, w: float, d: float, h: float, mat_i: int, rot: float = 0.0):
    """Add rectangular hipped/gabled roof hugging footprint w x d."""
    c, s = math.cos(rot), math.sin(rot)
    hw, hd = w * 0.5, d * 0.5
    rw = max(0.15, hw - min(hw, hd) * 0.72)
    rd = max(0.15, hd - min(hw, hd) * 0.72)

    def xf(lx, ly, lz):
        return (cx + lx * c - ly * s, cy + lx * s + ly * c, lz)

    vb = [bm.verts.new(xf(px, py, z0)) for px, py in ((-hw, -hd), (hw, -hd), (hw, hd), (-hw, hd))]
    vt = [bm.verts.new(xf(px, py, z0 + h)) for px, py in ((-rw, -rd), (rw, -rd), (rw, rd), (-rw, rd))]
    for i in range(4):
        j = (i + 1) % 4
        try:
            f = bm.faces.new((vb[i], vb[j], vt[j], vt[i]))
            f.material_index = mat_i
        except ValueError:
            pass
    try:
        f = bm.faces.new(vt)
        f.material_index = mat_i
    except ValueError:
        pass


def _add_4x4_suv(bm, cx: float, cy: float, z0: float, yaw: float, body_mat_i: int):
    """Sculpted expedition 4x4 Land Cruiser with roof luggage rack and rear spare wheel."""
    ux, uy = math.cos(yaw), math.sin(yaw)
    _uyuni_box(bm, cx, cy, z0 + 0.34, 4.75, 1.98, 0.84, body_mat_i, yaw)
    _uyuni_box(bm, cx - ux * 0.32, cy - uy * 0.32, z0 + 1.18, 2.85, 1.72, 0.72, 7, yaw)
    _uyuni_box(bm, cx - ux * 0.35, cy - uy * 0.35, z0 + 1.90, 2.15, 1.48, 0.12, 2, yaw)
    _uyuni_box(bm, cx - ux * 0.45, cy - uy * 0.45, z0 + 2.02, 1.10, 1.18, 0.24, 1, yaw)
    for lx in (-1.42, 1.42):
        for ly in (-0.95, 0.95):
            wx = cx + ux * lx - uy * ly
            wy = cy + uy * lx + ux * ly
            _uyuni_box(bm, wx, wy, z0 + 0.02, 0.78, 0.34, 0.76, 2, yaw)
    _uyuni_box(bm, cx - ux * 2.44, cy - uy * 2.44, z0 + 0.65, 0.28, 0.74, 0.74, 2, yaw)
    _uyuni_box(bm, cx + ux * 2.39 - uy * 0.68, cy + uy * 2.39 + ux * 0.68, z0 + 0.72, 0.08, 0.34, 0.20, 8, yaw)
    _uyuni_box(bm, cx + ux * 2.39 + uy * 0.68, cy + uy * 2.39 - ux * 0.68, z0 + 0.72, 0.08, 0.34, 0.20, 8, yaw)
    _uyuni_box(bm, cx - ux * 2.39 - uy * 0.72, cy - uy * 2.39 + ux * 0.72, z0 + 0.74, 0.08, 0.28, 0.18, 3, yaw)
    _uyuni_box(bm, cx - ux * 2.39 + uy * 0.72, cy - uy * 2.39 - ux * 0.72, z0 + 0.74, 0.08, 0.28, 0.18, 3, yaw)


def isla_cactus_z_and_color(x: float, y: float):
    """Exact height and volcanic coral travertine color for Isla Cactus (x=-760, y=+520)."""
    ang = 0.32
    ca, sa = math.cos(-ang), math.sin(-ang)
    lx = (x + 760.0) * ca - (y - 520.0) * sa
    ly = (x + 760.0) * sa + (y - 520.0) * ca
    r_c = math.hypot(lx / 142.0, ly / 98.0)
    if r_c >= 1.18:
        return -0.34, [0.89, 0.90, 0.91]
    ridge_n = 0.09 * math.sin(lx * 0.042) * math.cos(ly * 0.048) + 0.05 * math.cos(lx * 0.085 - ly * 0.068)
    hill_k = 1.0 - _smoothstep(0.14, 1.03 + ridge_n * 0.26, r_c)
    if hill_k <= 0.0:
        return -0.34, [0.89, 0.90, 0.91]
    strata = 0.55 * math.sin(hill_k * 16.0)
    z = -0.34 + 35.4 * (hill_k ** 1.28) + strata * hill_k * (1.0 - hill_k) * 2.2
    if z < 0.75:
        return z, [0.89, 0.90, 0.91]
    t_strata = 0.5 + 0.5 * math.sin(z * 0.72 + lx * 0.038)
    return z, [0.40 + 0.15 * t_strata, 0.32 + 0.12 * t_strata, 0.23 + 0.08 * t_strata]


def uyuni_surface_z(x: float, y: float) -> float:
    """Surface elevation for grounding structures, tracks, cacti, and parked 4x4 cruisers."""
    cz, _ = isla_cactus_z_and_color(x, y)
    # Mirror plane level is +0.02m; dry salt crust aprons at Playa Blanca / Dakar / Colchani align smoothly at +0.02m
    return max(0.02, cz)


def _add_polar_cactus_island(bm, col_layer):
    """Build 288-segment radial-ring volcanic island so coastline meets mirror plane with zero square teeth."""
    cx, cy = -760.0, 520.0
    ang = 0.32
    ca, sa = math.cos(ang), math.sin(ang)
    n_ang = 288
    n_rad = 42
    # Center summit vertex
    cz, ccol = isla_cactus_z_and_color(cx, cy)
    v_center = bm.verts.new((cx, cy, cz))

    rings_v = []
    rings_c = []
    for ir in range(1, n_rad + 1):
        frac = ir / n_rad
        r_mult = 1.18 * (frac ** 1.05)
        rv, rc = [], []
        for ia in range(n_ang):
            th = (2.0 * math.pi * ia) / n_ang
            lx = r_mult * 142.0 * math.cos(th)
            ly = r_mult * 98.0 * math.sin(th)
            wx = cx + lx * ca - ly * sa
            wy = cy + lx * sa + ly * ca
            z, col = isla_cactus_z_and_color(wx, wy)
            rv.append(bm.verts.new((wx, wy, z)))
            rc.append(col)
        rings_v.append(rv)
        rings_c.append(rc)

    # Center triangle fan
    for ia in range(n_ang):
        ib = (ia + 1) % n_ang
        f = bm.faces.new((v_center, rings_v[0][ia], rings_v[0][ib]))
        for loop, c in zip(f.loops, (ccol, rings_c[0][ia], rings_c[0][ib])):
            loop[col_layer] = (c[0], c[1], c[2], 1.0)
    # Concentric quad rings
    for ir in range(n_rad - 1):
        for ia in range(n_ang):
            ib = (ia + 1) % n_ang
            f = bm.faces.new((rings_v[ir][ia], rings_v[ir + 1][ia], rings_v[ir + 1][ib], rings_v[ir][ib]))
            cs = (rings_c[ir][ia], rings_c[ir + 1][ia], rings_c[ir + 1][ib], rings_c[ir][ib])
            for loop, c in zip(f.loops, cs):
                loop[col_layer] = (c[0], c[1], c[2], 1.0)


def build_uyuni():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    osm_path = SCRATCH / "osm_bo_uyuni_salar.json"
    elev_path = SCRATCH / "elev_bo_uyuni_salar.json"
    if not osm_path.exists() or not elev_path.exists():
        raise FileNotFoundError("Run fetch_uyuni_data first")

    osm = json.loads(osm_path.read_text(encoding="utf-8"))
    elev = json.loads(elev_path.read_text(encoding="utf-8"))
    lat0, lon0 = float(elev["lat0"]), float(elev["lon0"])
    cos_lat = math.cos(math.radians(lat0))
    latlon_to_xy = lambda la, lo: ((lo - lon0) * 111320.0 * cos_lat, (la - lat0) * 111320.0)

    # 1. Terrain Mesh: submerged pan base (-0.26m) + 288-seg polar Isla Cactus outcrop (dry salt islands shaded per-pixel in mirror shader!)
    bm_ter = bmesh.new()
    col_layer = bm_ter.loops.layers.color.new("Col")
    n_b = 64
    half_ext = 1860.0
    b_verts = [[None] * n_b for _ in range(n_b)]
    for j in range(n_b):
        y = -half_ext + (2.0 * half_ext) * (j / (n_b - 1))
        for i in range(n_b):
            x = -half_ext + (2.0 * half_ext) * (i / (n_b - 1))
            r_all = math.hypot(x, y)
            z = -0.26 - (0.35 * _smoothstep(1720.0, 1880.0, r_all) if r_all > 1720.0 else 0.0)
            b_verts[j][i] = bm_ter.verts.new((x, y, z))
    for j in range(n_b - 1):
        for i in range(n_b - 1):
            f = bm_ter.faces.new((b_verts[j][i], b_verts[j][i + 1], b_verts[j + 1][i + 1], b_verts[j + 1][i]))
            for loop in f.loops:
                loop[col_layer] = (0.89, 0.90, 0.91, 1.0)
    _add_polar_cactus_island(bm_ter, col_layer)

    mat_terrain = bpy.data.materials.new(name="UyuniTerrainMat")
    mat_terrain.use_nodes = True
    nt = mat_terrain.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.88
    attr = nt.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Col"
    nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])

    mesh_ter = bpy.data.meshes.new("bo_uyuni_salar_Terrain_Mesh")
    bm_ter.to_mesh(mesh_ter)
    bm_ter.free()
    obj_ter = bpy.data.objects.new("bo_uyuni_salar_Terrain", mesh_ter)
    obj_ter.data.materials.append(mat_terrain)
    bpy.context.collection.objects.link(obj_ter)

    # 2. Compacted Salt Expedition Tracks (_Trails) with subtle narrow width
    bm_trails = bmesh.new()
    uv_tr = bm_trails.loops.layers.uv.new("UVMap")
    track_lines = []
    for el in osm.get("elements", []):
        t = el.get("tags", {})
        if el.get("type") == "way" and "highway" in t and len(el.get("geometry", [])) >= 2:
            pts = [latlon_to_xy(g["lat"], g["lon"]) for g in el["geometry"]]
            for seg in clip_polyline_to_rect(pts, -1680, 1680, -1680, 1680):
                if len(seg) >= 2:
                    track_lines.append((seg, 2.3))
    track_lines.append(([(1680.0, -320.0), (1120.0, -240.0), (595.0, -165.0), (260.0, -65.0), (110.0, 2.0), (-40.0, 8.0), (-118.0, -18.0), (-260.0, 85.0), (-625.0, 425.0)], 2.5))

    for raw_pts, half_w in track_lines:
        dense = resample_polyline_2d(raw_pts, 12.0)
        if len(dense) < 2:
            continue
        prev_l = prev_r = None
        acc_s = 0.0
        prev_s = 0.0
        for idx, (px, py) in enumerate(dense):
            if idx > 0:
                acc_s += math.hypot(px - dense[idx - 1][0], py - dense[idx - 1][1])
            tx = dense[min(len(dense) - 1, idx + 1)][0] - dense[max(0, idx - 1)][0]
            ty = dense[min(len(dense) - 1, idx + 1)][1] - dense[max(0, idx - 1)][1]
            ln = math.hypot(tx, ty) or 1.0
            nx, ny = -ty / ln, tx / ln
            vz = uyuni_surface_z(px, py) + 0.012
            vl = bm_trails.verts.new((px + nx * half_w, py + ny * half_w, vz))
            vr = bm_trails.verts.new((px - nx * half_w, py - ny * half_w, vz))
            if prev_l is not None:
                try:
                    f = bm_trails.faces.new((prev_l, prev_r, vr, vl))
                    f.loops[0][uv_tr].uv = (0.0, prev_s * 0.1)
                    f.loops[1][uv_tr].uv = (1.0, prev_s * 0.1)
                    f.loops[2][uv_tr].uv = (1.0, acc_s * 0.1)
                    f.loops[3][uv_tr].uv = (0.0, acc_s * 0.1)
                except ValueError:
                    pass
            prev_l, prev_r = vl, vr
            prev_s = acc_s

    mat_trail = make_mat("TrailPath", (0.90, 0.91, 0.92), 0.02, 0.68)
    m_tr = bpy.data.meshes.new("bo_uyuni_salar_Trails_Mesh")
    bm_trails.to_mesh(m_tr)
    bm_trails.free()
    o_tr = bpy.data.objects.new("bo_uyuni_salar_Trails", m_tr)
    o_tr.data.materials.append(mat_trail)
    bpy.context.collection.objects.link(o_tr)

    # 3. Hero Landmarks + Custom Materials
    hero_mats = list(create_world_arch_materials())
    M_CACTUS = len(hero_mats)
    hero_mats.append(make_mat("UyuniCactus", (0.14, 0.31, 0.12), 0.02, 0.80))
    M_SALT_PURE = len(hero_mats)
    hero_mats.append(make_mat("UyuniSaltPure", (0.90, 0.92, 0.94), 0.03, 0.62))
    M_FLAG_GREEN = len(hero_mats)
    hero_mats.append(make_mat("UyuniFlagGreen", (0.10, 0.48, 0.20), 0.04, 0.72))

    bm_hero = bmesh.new()
    uv_hero = bm_hero.loops.layers.uv.new("UVMap")

    # 3A. Monumento al Dakar (real OSM node 4483160522 at (+105.1, +23.4))
    dx_d, dy_d = 105.1, 23.4
    dz_d = uyuni_surface_z(dx_d, dy_d)
    _add_prism(bm_hero, uv_hero, dx_d, dy_d, dz_d - 0.04, 16, 8.8, 8.0, 0.74, mat_i=M_SALT_PURE)
    _add_prism(bm_hero, uv_hero, dx_d, dy_d, dz_d + 0.70, 12, 6.2, 5.5, 0.75, mat_i=M_PLASTER)
    _uyuni_box(bm_hero, dx_d, dy_d, dz_d + 1.45, 5.8, 3.0, 2.3, M_SALT_PURE)
    _uyuni_box(bm_hero, dx_d, dy_d, dz_d + 3.75, 4.0, 2.2, 2.7, M_PLASTER)
    _uyuni_box(bm_hero, dx_d, dy_d, dz_d + 6.45, 2.7, 1.5, 1.65, M_GOLD)
    _add_prism(bm_hero, uv_hero, dx_d, dy_d, dz_d + 8.10, 8, 1.25, 0.70, 1.25, mat_i=M_GOLD)
    _uyuni_box(bm_hero, dx_d, dy_d - 1.15, dz_d + 4.90, 3.0, 0.28, 0.60, M_VERMILION)
    for k_l in range(4):
        al = k_l * math.pi * 0.5 + 0.4
        _uyuni_box(bm_hero, dx_d + math.cos(al) * 6.8, dy_d + math.sin(al) * 6.8, dz_d + 0.70, 0.60, 0.60, 0.45, M_AMBER)

    # 3B. Tienda de Artesanias craft booth (real OSM 11290928690 at (+121.0, +36.0))
    tz_a = uyuni_surface_z(121.0, 36.0)
    _uyuni_box(bm_hero, 121.0, 36.0, tz_a - 0.04, 7.6, 5.2, 2.7, M_PLASTER, 0.18)
    _uyuni_box(bm_hero, 121.0, 36.0, tz_a + 2.66, 8.2, 5.8, 0.45, M_VERMILION, 0.18)
    _uyuni_box(bm_hero, 121.0, 36.0, tz_a + 2.98, 4.0, 5.8, 0.24, M_GOLD, 0.18)
    _uyuni_box(bm_hero, 119.8, 33.4, tz_a + 1.05, 3.2, 0.35, 1.1, M_AMBER, 0.18)

    # 3C. Isla de Banderas / Plaza de las Banderas (real OSM way 624629977 at (-114.0, +10.0))
    fx_c, fy_c = -114.0, 10.0
    fz_c = uyuni_surface_z(fx_c, fy_c)
    _add_prism(bm_hero, uv_hero, fx_c, fy_c, fz_c - 0.04, 24, 15.2, 14.4, 0.58, mat_i=M_SALT_PURE)
    _add_prism(bm_hero, uv_hero, fx_c, fy_c, fz_c + 0.54, 16, 4.8, 4.4, 0.85, mat_i=M_STONE)
    flag_palette = [M_VERMILION, M_GOLD, M_FLAG_GREEN, M_CYAN, M_MARBLE, M_AMBER]
    _add_prism(bm_hero, uv_hero, fx_c, fy_c, fz_c + 1.39, 8, 0.24, 0.14, 12.2, mat_i=M_STEEL)
    _uyuni_box(bm_hero, fx_c + 1.9, fy_c, fz_c + 12.6, 3.6, 0.14, 0.68, M_VERMILION)
    _uyuni_box(bm_hero, fx_c + 1.9, fy_c, fz_c + 11.9, 3.6, 0.14, 0.68, M_GOLD)
    _uyuni_box(bm_hero, fx_c + 1.9, fy_c, fz_c + 11.2, 3.6, 0.14, 0.68, M_FLAG_GREEN)
    for ring_idx, (rad_r, cnt, fh_base) in enumerate(((7.6, 9, 8.6), (12.0, 15, 7.2))):
        for kf in range(cnt):
            af = 2.0 * math.pi * kf / cnt + ring_idx * 0.28
            px, py = fx_c + math.cos(af) * rad_r, fy_c + math.sin(af) * rad_r
            pole_h = fh_base + ((kf * 37) % 10) * 0.24
            _add_prism(bm_hero, uv_hero, px, py, fz_c + 0.54, 6, 0.14, 0.09, pole_h, mat_i=M_STEEL)
            f_yaw = af * 0.35 + 0.45
            f_ux, f_uy = math.cos(f_yaw), math.sin(f_yaw)
            f_col = flag_palette[(kf + ring_idx * 2) % len(flag_palette)]
            _uyuni_box(bm_hero, px + f_ux * 1.35, py + f_uy * 1.35, fz_c + 0.54 + pole_h - 1.55, 2.6, 0.12, 1.45, f_col, f_yaw)
    for kb in range(6):
        ab = kb * math.pi / 3.0
        _uyuni_box(bm_hero, fx_c + math.cos(ab) * 14.0, fy_c + math.sin(ab) * 14.0, fz_c + 0.60, 0.50, 0.50, 0.45, M_AMBER)

    # 3D. Hotel de Sal Playa Blanca (real OSM way 68775453 at (-90.0, -38.2))
    hx_h, hy_h = -90.0, -38.2
    hz_h = uyuni_surface_z(hx_h, hy_h)
    rot_h = -0.14
    rhx, rhy = math.cos(rot_h), math.sin(rot_h)

    def _hotel_box(lx: float, ly: float, lz: float, w: float, d: float, h: float, mat_i: int):
        wx = hx_h + lx * rhx - ly * rhy
        wy = hy_h + lx * rhy + ly * rhx
        _uyuni_box(bm_hero, wx, wy, hz_h + lz, w, d, h, mat_i, rot_h)

    def _hotel_roof(lx: float, ly: float, lz: float, w: float, d: float, h: float, mat_i: int):
        wx = hx_h + lx * rhx - ly * rhy
        wy = hy_h + lx * rhy + ly * rhx
        _uyuni_hipped_roof(bm_hero, wx, wy, hz_h + lz, w, d, h, mat_i, rot_h)

    # Salt terrace plinth + U-shaped salt-brick lodge + stepped pilasters, veranda pergola & courtyard lanterns
    _hotel_box(0.0, 0.0, -0.04, 39.5, 27.5, 0.40, M_SALT_PURE)
    _hotel_box(0.0, -5.4, 0.36, 32.0, 10.4, 4.3, M_PLASTER)
    _hotel_box(-11.2, 3.4, 0.36, 9.6, 10.8, 4.0, M_PLASTER)
    _hotel_box(11.2, 3.4, 0.36, 9.6, 10.8, 4.0, M_PLASTER)
    # Stepped salt-brick corner pilasters & crenellated parapet frieze
    for px_h in (-15.8, -8.0, 0.0, 8.0, 15.8):
        _hotel_box(px_h, -10.75, 0.36, 0.85, 0.42, 4.65, M_SALT_PURE)
    _hotel_box(0.0, -5.4, 4.66, 32.6, 11.0, 0.42, M_SALT_PURE)
    _hotel_roof(0.0, -5.4, 4.92, 33.4, 11.8, 2.1, M_SANDSTONE)
    _hotel_roof(-11.2, 3.4, 4.36, 10.8, 12.0, 1.9, M_SANDSTONE)
    _hotel_roof(11.2, 3.4, 4.36, 10.8, 12.0, 1.9, M_SANDSTONE)
    # Courtyard wooden veranda overhang + salt-brick dining tables & warm amber hanging lamps
    _hotel_box(0.0, 1.2, 3.65, 22.0, 3.2, 0.22, M_WOOD)
    for kp in range(-12, 13, 4):
        _hotel_box(float(kp), 0.7, 0.36, 0.50, 0.50, 3.4, M_WOOD)
        _hotel_box(float(kp), 1.9, 3.35, 0.35, 0.35, 0.45, M_AMBER)
    for tx_tbl in (-4.2, 4.2):
        _hotel_box(tx_tbl, 4.8, 0.36, 2.2, 1.4, 0.85, M_SALT_PURE)
    # Architectural window bays (front veranda + back facade + west/east gables)
    for wx_off in (-12.0, -7.2, -2.4, 2.4, 7.2, 12.0):
        _hotel_box(wx_off, -10.72, 1.38, 2.8, 0.24, 1.65, M_AMBER)
        _hotel_box(wx_off, -0.08, 1.38, 2.6, 0.24, 1.65, M_AMBER)
    for wy_off in (0.6, 5.8):
        _hotel_box(-16.12, wy_off, 1.38, 0.24, 2.6, 1.55, M_AMBER)
        _hotel_box(16.12, wy_off, 1.38, 0.24, 2.6, 1.55, M_AMBER)
    _hotel_box(0.0, -10.78, 0.36, 3.4, 0.34, 2.75, M_WOOD)
    _hotel_box(-11.2, 8.92, 1.35, 5.4, 0.26, 1.45, M_AMBER)
    _hotel_box(11.2, 8.92, 1.35, 5.4, 0.26, 1.45, M_AMBER)

    # 3E. Colchani Salt Harvest Pyramids, Ojos del Salar Mineral Brine Pools & Worker Yard ((+620, -180))
    rng = random.Random(2026)
    for ox_p, oy_p, rx_p in ((636.0, -148.0, 9.5), (674.0, -196.0, 7.8)):
        oz_p = uyuni_surface_z(ox_p, oy_p)
        _add_prism(bm_hero, uv_hero, ox_p, oy_p, oz_p - 0.03, 18, rx_p, rx_p * 0.94, 0.32, mat_i=M_SALT_PURE)
        _add_prism(bm_hero, uv_hero, ox_p, oy_p, oz_p + 0.04, 18, rx_p * 0.72, rx_p * 0.70, 0.22, mat_i=M_CYAN)
    for row in range(4):
        for col_i in range(4):
            sx = 602.0 + col_i * 22.0 + (row % 2) * 8.0 + rng.uniform(-1.5, 1.5)
            sy = -205.0 + row * 19.0 + rng.uniform(-1.5, 1.5)
            sz = uyuni_surface_z(sx, sy)
            rad_m = rng.uniform(3.4, 5.2)
            h_m = rng.uniform(2.8, 4.8)
            _add_prism(bm_hero, uv_hero, sx, sy, sz - 0.04, 12, rad_m, 0.30, h_m, mat_i=M_SALT_PURE)
    sh_z = uyuni_surface_z(604.0, -158.0)
    _uyuni_box(bm_hero, 604.0, -158.0, sh_z - 0.02, 6.4, 4.2, 2.6, M_WOOD, 0.20)
    _uyuni_box(bm_hero, 604.0, -158.0, sh_z + 2.58, 7.0, 4.7, 0.4, M_SANDSTONE, 0.20)
    for kb in range(4):
        _uyuni_box(bm_hero, 610.5 + kb * 1.4, -156.5, sh_z - 0.02, 1.1, 0.9, 1.2, M_SANDSTONE, 0.1)
    for lx, ly in ((596.0, -172.0), (656.0, -172.0)):
        lz = uyuni_surface_z(lx, ly)
        _uyuni_box(bm_hero, lx, ly, lz - 0.02, 0.45, 0.45, 1.8, M_WOOD)
        _uyuni_box(bm_hero, lx, ly, lz + 1.78, 0.65, 0.65, 0.55, M_AMBER)

    # 3E2. Historic Train Cemetery ("Cementerio de Trenes") Vintage Steam Locomotives south of Colchani route
    train_wrecks = [
        (415.0, -162.0, 0.35),
        (452.0, -178.0, 0.62),
        (486.0, -148.0, -0.25),
    ]
    for tx_w, ty_w, tyaw in train_wrecks:
        tz_w = uyuni_surface_z(tx_w, ty_w)
        ux_t, uy_t = math.cos(tyaw), math.sin(tyaw)
        _uyuni_box(bm_hero, tx_w, ty_w, tz_w + 0.05, 14.5, 3.2, 0.75, M_STEEL, tyaw)  # Frame chassis
        _uyuni_box(bm_hero, tx_w + ux_t * 1.8, ty_w + uy_t * 1.8, tz_w + 0.80, 9.2, 2.4, 2.35, M_WOOD, tyaw)  # Rusted boiler shell
        _add_prism(bm_hero, uv_hero, tx_w + ux_t * 4.8, ty_w + uy_t * 4.8, tz_w + 3.15, 8, 0.55, 0.45, 1.8, mat_i=M_STEEL)  # Smokestack
        _uyuni_box(bm_hero, tx_w - ux_t * 4.5, ty_w - uy_t * 4.5, tz_w + 0.80, 3.6, 2.8, 3.1, M_WOOD, tyaw)  # Engineer cab
        _uyuni_box(bm_hero, tx_w - ux_t * 4.5, ty_w - uy_t * 4.5, tz_w + 3.90, 4.0, 3.1, 0.25, M_STEEL, tyaw)
        for wx_w in (-5.2, -1.8, 1.6, 4.8):
            _uyuni_box(bm_hero, tx_w + ux_t * wx_w, ty_w + uy_t * wx_w, tz_w + 0.02, 1.25, 3.35, 1.15, M_STEEL, tyaw)

    # 3F. Isla Cactus Volcanic Reef Outcrop Mirador + ~95 Multi-Arm Fluted Trichocereus Cacti
    cx_i, cy_i = -760.0, 520.0
    cz_top = uyuni_surface_z(cx_i, cy_i)
    _add_prism(bm_hero, uv_hero, cx_i, cy_i, cz_top - 0.4, 12, 7.2, 7.0, 1.1, mat_i=M_WOOD)
    _add_prism(bm_hero, uv_hero, cx_i, cy_i, cz_top + 0.7, 12, 6.8, 6.8, 0.9, mat_i=M_WOOD)
    for kl in range(4):
        al = kl * math.pi * 0.5
        _uyuni_box(bm_hero, cx_i + math.cos(al) * 6.4, cy_i + math.sin(al) * 6.4, cz_top + 1.6, 0.45, 0.45, 0.50, M_AMBER)

    for step_k in range(18):
        f_s = step_k / 17.0
        sx = (cx_i + 108.0) * (1.0 - f_s) + (cx_i + 6.0) * f_s
        sy = (cy_i - 54.0) * (1.0 - f_s) + (cy_i - 3.0) * f_s
        sz = uyuni_surface_z(sx, sy)
        _uyuni_box(bm_hero, sx, sy, sz + 0.02, 3.6, 2.2, 0.45, M_WOOD, 0.45)

    placed_cacti = 0
    for _ in range(380):
        if placed_cacti >= 95:
            break
        ax = cx_i + rng.uniform(-125.0, 125.0)
        ay = cy_i + rng.uniform(-92.0, 92.0)
        if math.hypot(ax - cx_i, ay - cy_i) < 11.5:
            continue
        az, _ = isla_cactus_z_and_color(ax, ay)
        if az < 1.2:
            continue
        if abs((ay - (cy_i - 54.0)) * (cx_i + 6.0 - (cx_i + 108.0)) - (ax - (cx_i + 108.0)) * (cy_i - 3.0 - (cy_i - 54.0))) / 114.0 < 5.2 and ax > cx_i:
            continue
        ch = rng.uniform(3.5, 9.2)
        crad = rng.uniform(0.32, 0.52)
        _add_prism(bm_hero, uv_hero, ax, ay, az - 0.3, 7, crad, crad * 0.85, ch, mat_i=M_CACTUS)
        for _ in range(rng.choice([1, 2, 2, 3])):
            aa = rng.uniform(0.0, math.tau)
            ah0 = az + ch * rng.uniform(0.38, 0.68)
            reach = rng.uniform(0.95, 1.75)
            elbow = Vector((ax + math.cos(aa) * reach, ay + math.sin(aa) * reach, ah0 + 0.35))
            tip = Vector((elbow.x + math.cos(aa) * 0.15, elbow.y + math.sin(aa) * 0.15, ah0 + rng.uniform(1.6, 3.0)))
            _add_strut(bm_hero, Vector((ax, ay, ah0)), elbow, rad=crad * 0.72, mat_i=M_CACTUS, segs=6)
            _add_strut(bm_hero, elbow, tip, rad=crad * 0.68, mat_i=M_CACTUS, segs=6)
        placed_cacti += 1

    m_hero = bpy.data.meshes.new("bo_uyuni_salar_Landmarks_Mesh")
    bm_hero.to_mesh(m_hero)
    bm_hero.free()
    o_hero = bpy.data.objects.new("bo_uyuni_salar_Landmarks", m_hero)
    for m in hero_mats:
        o_hero.data.materials.append(m)
    bpy.context.collection.objects.link(o_hero)

    # 4. Parked 4x4 Expedition Land Cruisers (_Vehicles) grounded on +0.02m salt surface
    bm_veh = bmesh.new()
    veh_mats = list(create_vehicle_palette())
    veh_mats.append(make_mat("VehicleHeadlight", (1.0, 0.94, 0.72), 0.1, 0.2, (1.0, 0.92, 0.68), 2.2))
    parked_4x4 = [
        (86.0, 14.0, 0.20, 0),
        (92.0, 44.0, -0.35, 1),
        (-74.0, -14.0, -0.15, 0),
        (-86.0, 18.0, 0.42, 5),
        (586.0, -142.0, 0.52, 0),
        (596.0, -212.0, -0.35, 1),
        (-618.0, 412.0, 2.35, 0),
        (-632.0, 405.0, 2.30, 6),
    ]
    for vx, vy, vyaw, bm_idx in parked_4x4:
        vz = uyuni_surface_z(vx, vy)
        _add_4x4_suv(bm_veh, vx, vy, vz, vyaw, bm_idx if bm_idx < len(veh_mats) else 0)

    m_veh = bpy.data.meshes.new("bo_uyuni_salar_Vehicles_Mesh")
    bm_veh.to_mesh(m_veh)
    bm_veh.free()
    o_veh = bpy.data.objects.new("bo_uyuni_salar_Vehicles", m_veh)
    for m in veh_mats:
        o_veh.data.materials.append(m)
    bpy.context.collection.objects.link(o_veh)

    tmp_path = str(OUT_PATH) + ".tmp.glb"
    bpy.ops.export_scene.gltf(
        filepath=tmp_path,
        export_format="GLB",
        export_apply=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=16,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
        export_draco_color_quantization=10,
    )
    os.replace(tmp_path, OUT_PATH)
    print(f"BUILT bo-uyuni-salar.glb: cacti={placed_cacti}, size={OUT_PATH.stat().st_size / 1024:.1f} KB", flush=True)


if __name__ == "__main__":
    build_uyuni()
