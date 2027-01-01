#!/usr/bin/env python3
"""Unified Blender 5.0 3D City Builder for Expansion Waves (Korea 10 + Global 20).

Enforces all 5 quality principles automatically across every city:
  1. Roads & sidewalks first (`RoadSidewalk`, continuous arterials, bridge clearance)
  2. Minor urban alley clutter pruned while preserving famous streets/alleys (`famous_zones` & `famous_names`)
  3. Zero building / parked-car / tree overlap into road, sidewalk, rail, or water corridors
  4. High-res 192x192 organic DEM terrain + coastal slope skirt (`no blocky rectangular tiles`)
  5. Custom multi-tier architectural Hero Landmarks + moving vehicles/trains/vessels/gondolas/Ferris wheels

Run via:
  "C:\\Program Files\\Blender Foundation\\Blender 5.0\\blender.exe" -b -P tools/waves/build_wave_cities.py -- --wave kr1
"""

from __future__ import annotations

import json
import math
import os
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

REPO_ROOT = Path(__file__).resolve().parents[2]
TOOLS_SEOUL = REPO_ROOT / "tools" / "seoul"
TOOLS_JAPAN = REPO_ROOT / "tools" / "japan"
TOOLS_WORLD = REPO_ROOT / "tools" / "world"
TOOLS_WAVES = REPO_ROOT / "tools" / "waves"
for p in (str(TOOLS_SEOUL), str(TOOLS_JAPAN), str(TOOLS_WORLD), str(TOOLS_WAVES)):
    if p not in sys.path:
        sys.path.insert(0, p)

SCRATCH = Path(r"C:\Users\PC\.gemini\antigravity\brain\a5a376d1-2ff8-409f-91a1-22400ccad6d5\scratch")
OUT_DIR = REPO_ROOT / "src" / "assets" / "models"

from city_catalog import WAVE_CITIES  # noqa: E402
from seoul_arch_lib import (  # noqa: E402
    _bm_box,
    _extrude_rail_profile,
    add_extruded_building,
    add_natural_city_tree,
    add_railway_track,
    clip_polyline_to_rect,
    compute_shoreline_terrain_color,
    create_building_palette,
    create_rail_palette,
    create_vehicle_palette,
    make_mat,
    paint_smooth_terrain_bmesh,
    populate_parking_vehicles,
    resample_polyline_2d,
    _pt_in_poly,
)
from build_kr_expansion import bm_add_cyl, bm_add_sphere  # noqa: E402
from build_kr_stage2 import build_stage2_water_mesh, stitch_rings  # noqa: E402
from build_japan_cities import _simplify_water_poly, build_japan_perched_water_mesh  # noqa: E402
from japan_arch_lib import create_japan_arch_materials, pick_jp_building_mat_index  # noqa: E402
from joseon_gates import make_gate_materials  # noqa: E402
from japan_road_net import (  # noqa: E402
    build_japan_road_network,
    clamp_sliver_building_height,
    create_japan_sidewalk_materials,
    is_unwanted_park_kiosk,
)
from build_world_cities import create_world_arch_materials  # noqa: E402
from kr1_heroes import build_kr1_heroes
from kr2_heroes import build_kr2_heroes  # noqa: E402
from eu_heroes import build_eu_heroes  # noqa: E402
from eu2_heroes import build_eu2_heroes  # noqa: E402
from eu3_heroes import build_eu3_heroes  # noqa: E402
from asia_heroes import build_asia_heroes  # noqa: E402
from world2_heroes import build_world2_heroes  # noqa: E402
from am_mea_heroes import build_am_mea_heroes  # noqa: E402
from am2_kr3_heroes import build_am2_kr3_heroes  # noqa: E402


def _organic_rim_noise(x: float, y: float) -> float:
    return 0.016 * math.sin(x * 0.0029 + y * 0.0021) + 0.011 * math.cos(x * 0.0057 - y * 0.0049)


def add_wave_railway_track(
    bm_rail,
    pts_xyz,
    mat_ballast=0,
    mat_tie=1,
    mat_rail=2,
    include_ballast=True,
    mat_catenary=6,
    add_catenary=False,
    rail_kind="rail",
):
    """Lightweight wave railway builder: flush tram rails on avenues & low-poly mainline sleepers."""
    if len(pts_xyz) < 2:
        return
    if rail_kind == "tram":
        for rail_side in (-0.72, 0.72):
            _extrude_rail_profile(bm_rail, pts_xyz, rail_side, 0.09, z_bot=-0.04, z_top=0.14, mat_idx=mat_rail)
        return

    if include_ballast:
        prev_b = None
        for idx, (x, y, z) in enumerate(pts_xyz):
            dx = (pts_xyz[idx + 1][0] - x) if idx < len(pts_xyz) - 1 else (x - pts_xyz[idx - 1][0])
            dy = (pts_xyz[idx + 1][1] - y) if idx < len(pts_xyz) - 1 else (y - pts_xyz[idx - 1][1])
            ln = math.hypot(dx, dy)
            if ln < 0.05:
                continue
            nx, ny = -dy / ln, dx / ln
            bl = bm_rail.verts.new((x + nx * 2.30, y + ny * 2.30, z - 0.70))
            tl = bm_rail.verts.new((x + nx * 1.58, y + ny * 1.58, z + 0.22))
            tr = bm_rail.verts.new((x - nx * 1.58, y - ny * 1.58, z + 0.22))
            br = bm_rail.verts.new((x - nx * 2.30, y - ny * 2.30, z - 0.70))
            ring = (bl, tl, tr, br)
            if prev_b is not None:
                for a0, a1 in ((1, 2), (0, 1), (2, 3)):
                    try:
                        f = bm_rail.faces.new((prev_b[a0], prev_b[a1], ring[a1], ring[a0]))
                        f.material_index = mat_ballast
                    except ValueError:
                        pass
            prev_b = ring

    tie_step = 2.80
    acc = 0.0
    for idx in range(len(pts_xyz) - 1):
        x0, y0, z0 = pts_xyz[idx]
        x1, y1, z1 = pts_xyz[idx + 1]
        dx, dy, dz = x1 - x0, y1 - y0, z1 - z0
        seg_l = math.hypot(dx, dy)
        if seg_l < 0.25:
            continue
        nx, ny = -dy / seg_l, dx / seg_l
        ux, uy = dx / seg_l * 0.22, dy / seg_l * 0.22
        pos = tie_step - acc if acc > 0.01 else 0.0
        while pos <= seg_l:
            t = pos / seg_l
            cx_t, cy_t, cz_t = x0 + dx * t, y0 + dy * t, z0 + dz * t + 0.28
            vx, vy = nx * 1.26, ny * 1.26
            try:
                f_tie = bm_rail.faces.new((
                    bm_rail.verts.new((cx_t - ux + vx, cy_t - uy + vy, cz_t)),
                    bm_rail.verts.new((cx_t + ux + vx, cy_t + uy + vy, cz_t)),
                    bm_rail.verts.new((cx_t + ux - vx, cy_t + uy - vy, cz_t)),
                    bm_rail.verts.new((cx_t - ux - vx, cy_t - uy - vy, cz_t)),
                ))
                f_tie.material_index = mat_tie
            except ValueError:
                pass
            pos += tie_step
        acc = (acc + seg_l) % tie_step

    for rail_side in (-0.76, 0.76):
        _extrude_rail_profile(bm_rail, pts_xyz, rail_side, 0.10, z_bot=0.34, z_top=0.54, mat_idx=mat_rail)

    if add_catenary:
        pole_step = 90.0
        p_acc = 22.0
        for idx in range(len(pts_xyz) - 1):
            x0, y0, z0 = pts_xyz[idx]
            x1, y1, z1 = pts_xyz[idx + 1]
            dx, dy, dz = x1 - x0, y1 - y0, z1 - z0
            seg_l = math.hypot(dx, dy)
            if seg_l < 0.25:
                continue
            nx, ny = -dy / seg_l, dx / seg_l
            yaw = math.atan2(dy, dx)
            pos = pole_step - p_acc if p_acc > 0.01 else 0.0
            while pos <= seg_l:
                t = pos / seg_l
                px, py, pz = x0 + dx * t, y0 + dy * t, z0 + dz * t
                _bm_box(bm_rail, px + nx * 2.15, py + ny * 2.15, pz - 0.15, 0.22, 0.22, 6.2, mat_catenary, yaw=yaw)
                _bm_box(bm_rail, px + nx * 0.65, py + ny * 0.65, pz + 5.75, 0.16, 3.0, 0.16, mat_catenary, yaw=yaw)
                pos += pole_step
            p_acc = (p_acc + seg_l) % pole_step


def build_one_wave_city(spec: dict):
    bpy.ops.wm.read_factory_settings(use_empty=True)

    key = spec["id"]
    stem = spec["stem"]
    glb_name = spec["glb"]
    half_x = float(spec["half_x"])
    half_y = float(spec["half_y"])
    is_coastal = bool(spec["is_coastal"])
    base_elev = float(spec["base_elev"])
    water_z = float(spec["water_z"])
    allow_perched = bool(spec.get("allow_perched", False))
    clear_zones = list(spec.get("clear_zones", []))

    osm_path = SCRATCH / f"osm_{stem}.json"
    elev_path = SCRATCH / f"elev_{stem}.json"
    if not osm_path.exists() or not elev_path.exists():
        raise FileNotFoundError(f"Missing fetched data for {key}: {osm_path} / {elev_path}")

    osm = json.loads(osm_path.read_text(encoding="utf-8"))
    elev_grid = json.loads(elev_path.read_text(encoding="utf-8"))

    lat0, lon0 = float(spec["lat"]), float(spec["lon"])
    x_min, x_max = -half_x, half_x
    y_min, y_max = -half_y, half_y
    cos_lat = math.cos(math.radians(lat0))
    kx = 111320.0 * cos_lat
    ky = 111320.0

    def latlon_to_xy(lat: float, lon: float):
        return (lon - lon0) * kx, (lat - lat0) * ky

    def sample_raw_elev(x: float, y: float) -> float:
        nx, nz = elev_grid["nx"], elev_grid["nz"]
        xmin, xmax = elev_grid["x_min"], elev_grid["x_max"]
        ymin, ymax = elev_grid["y_min"], elev_grid["y_max"]
        el = elev_grid["elevations"]
        u = max(0.0, min(1.0, (x - xmin) / (xmax - xmin))) * (nx - 1)
        v = max(0.0, min(1.0, (ymax - y) / (ymax - ymin))) * (nz - 1)
        i0, j0 = min(nx - 2, int(u)), min(nz - 2, int(v))
        fx, fz = u - i0, v - j0
        return float(
            el[j0 * nx + i0] * (1 - fx) * (1 - fz)
            + el[j0 * nx + i0 + 1] * fx * (1 - fz)
            + el[(j0 + 1) * nx + i0] * (1 - fx) * fz
            + el[(j0 + 1) * nx + i0 + 1] * fx * fz
        )

    def coastal_skirt_elev(x: float, y: float, land_z: float) -> float:
        if not is_coastal:
            return land_z
        # Organic smooth island/peninsula slope into surrounding ocean before GLB perimeter 0.86 (no sheer cliffs)
        rad = math.hypot(x / half_x, y / half_y) + _organic_rim_noise(x, y)
        if rad <= 0.775:
            return land_z
        t = max(0.0, min(1.0, (rad - 0.775) / 0.105))
        s = t * t * (3.0 - 2.0 * t)
        return land_z * (1.0 - s) + (water_z - 2.8) * s

    def sample_elev(x: float, y: float) -> float:
        val = sample_raw_elev(x, y) - base_elev
        if is_coastal:
            val = max(0.0, val)
        return val

    coast_lines, outer_polys, inner_polys, river_segs, park_polys = [], [], [], [], []
    reclaimed_polys, land_pts = [], []
    seen_land_cells = set()

    for el in osm.get("elements", []):
        t = el.get("tags", {}) or {}
        if (
            t.get("natural") == "coastline"
            and "boundary" not in t
            and "building" not in t
            and "bridge:support" not in t
            and len(el.get("geometry", [])) >= 2
        ):
            coast_lines.append([latlon_to_xy(g["lat"], g["lon"]) for g in el["geometry"]])

        is_recl = (
            t.get("man_made") in ("pier", "quay", "breakwater")
            or t.get("landuse") in ("port", "harbour", "harbor")
            or t.get("leisure") in ("park", "garden", "pitch")
        )
        if is_coastal and is_recl and len(el.get("geometry", [])) >= 4:
            rpts_p = _simplify_water_poly([latlon_to_xy(g["lat"], g["lon"]) for g in el["geometry"]], x_min, x_max, y_min, y_max)
            if rpts_p and t.get("leisure") != "marina":
                reclaimed_polys.append(rpts_p)

        if is_coastal and (("building" in t) or ("highway" in t and t.get("bridge") not in ("yes", "movable", "viaduct") and t.get("tunnel") != "yes")) and el.get("geometry"):
            hpts = [latlon_to_xy(g["lat"], g["lon"]) for g in el["geometry"]]
            step_s = max(1, len(hpts) // 4)
            for idx_p in range(0, len(hpts), step_s):
                px, py = hpts[idx_p]
                if x_min <= px <= x_max and y_min <= py <= y_max:
                    ck = (int(px // 18), int(py // 18))
                    if ck not in seen_land_cells:
                        seen_land_cells.add(ck)
                        land_pts.append((px, py))

        is_w = (t.get("natural") == "water" or t.get("waterway") == "riverbank" or t.get("water") == "moat")
        if is_w:
            if el.get("geometry"):
                pts = _simplify_water_poly([latlon_to_xy(g["lat"], g["lon"]) for g in el["geometry"]], x_min, x_max, y_min, y_max)
                if pts and len(pts) >= 4:
                    outer_polys.append(pts)
            elif el.get("members"):
                o_segs = [[latlon_to_xy(g["lat"], g["lon"]) for g in m["geometry"]] for m in el["members"] if m.get("geometry") and m.get("role", "outer") in ("outer", "")]
                i_segs = [[latlon_to_xy(g["lat"], g["lon"]) for g in m["geometry"]] for m in el["members"] if m.get("geometry") and m.get("role") == "inner"]
                for ring in stitch_rings(o_segs):
                    sp = _simplify_water_poly(ring, x_min, x_max, y_min, y_max)
                    if sp:
                        outer_polys.append(sp)
                for ring in stitch_rings(i_segs):
                    sp = _simplify_water_poly(ring, x_min, x_max, y_min, y_max)
                    if sp:
                        inner_polys.append(sp)

        if t.get("waterway") in ("river", "canal") and len(el.get("geometry", [])) >= 2:
            if t.get("tunnel") in ("yes", "culvert") or str(t.get("layer", "0")).startswith("-") or t.get("covered") == "yes":
                continue
            rpts = [latlon_to_xy(g["lat"], g["lon"]) for g in el["geometry"]]
            hw = 28.0 if t.get("waterway") == "river" else 10.0
            for idx in range(len(rpts) - 1):
                mx, my = 0.5 * (rpts[idx][0] + rpts[idx + 1][0]), 0.5 * (rpts[idx][1] + rpts[idx + 1][1])
                if (not allow_perched) and (not is_coastal) and sample_raw_elev(mx, my) > base_elev + 12.0:
                    continue
                river_segs.append((rpts[idx][0], rpts[idx][1], rpts[idx + 1][0], rpts[idx + 1][1], hw))

        if (t.get("leisure") in ("park", "garden") or t.get("natural") in ("wood", "grassland", "scrub") or t.get("landuse") in ("forest", "grass", "recreation_ground")) and el.get("geometry") and len(el.get("geometry", [])) >= 4:
            park_polys.append([latlon_to_xy(g["lat"], g["lon"]) for g in el["geometry"]])

    mat_terrain = bpy.data.materials.new(name="KoreaTerrainMat")
    mat_terrain.use_nodes = True
    _t_nt = mat_terrain.node_tree
    _t_bsdf = _t_nt.nodes.get("Principled BSDF")
    _t_bsdf.inputs["Roughness"].default_value = 0.94
    _t_attr = _t_nt.nodes.new("ShaderNodeVertexColor")
    _t_attr.layer_name = "Col"
    _t_nt.links.new(_t_attr.outputs["Color"], _t_bsdf.inputs["Base Color"])

    mat_asphalt = make_mat("RoadAsphalt", (0.14, 0.15, 0.18), 0.02, 0.84)
    mat_road_mark = make_mat("RoadMarking", (0.86, 0.86, 0.82), 0.0, 0.70)
    mat_trail = make_mat("TrailPath", (0.48, 0.42, 0.36), 0.0, 0.88)
    mat_bridge = make_mat("BridgeDeck", (0.30, 0.33, 0.38), 0.15, 0.65)
    mat_parking = make_mat("ParkingAsphalt", (0.20, 0.22, 0.26), 0.02, 0.84)
    mat_dark_steel = make_mat("DarkSteel", (0.09, 0.11, 0.15), 0.78, 0.30)
    mat_sea = make_mat("HanRiverWater", (0.04, 0.27, 0.46), 0.38, 0.11, (0.02, 0.15, 0.29), 0.28)
    mat_trunk = make_mat("TreeTrunk", (0.34, 0.24, 0.16), 0.0, 0.90)
    mat_leaf = make_mat("TreeCanopy1", (0.15, 0.43, 0.18), 0.0, 0.84)

    bldg_mats = create_building_palette()
    veh_mats = create_vehicle_palette()
    rail_mats = create_rail_palette()
    hero_mats = create_world_arch_materials()
    gate_mats = make_gate_materials()

    water_z_grid = None
    if allow_perched:
        water_field, water_z_grid = build_japan_perched_water_mesh(
            stem, x_min, x_max, y_min, y_max, outer_polys, inner_polys, river_segs, sample_raw_elev, base_elev, mat_sea,
        )
    else:
        water_field = build_stage2_water_mesh(
            stem, x_min, x_max, y_min, y_max, water_z, is_coastal,
            coast_lines, outer_polys, inner_polys, river_segs, sample_raw_elev, base_elev, mat_sea,
            reclaimed_polys=reclaimed_polys, land_pts=land_pts,
        )

    def _samp_grid(grid_arr, x, y):
        nu, nv = grid_arr.shape[1], grid_arr.shape[0]
        u = max(0.0, min(1.0, (x - x_min) / (x_max - x_min))) * (nu - 1)
        v = max(0.0, min(1.0, (y - y_min) / (y_max - y_min))) * (nv - 1)
        i0, j0 = min(nu - 2, int(u)), min(nv - 2, int(v))
        fx, fy = u - i0, v - j0
        return float(
            (grid_arr[j0, i0] * (1 - fx) + grid_arr[j0, i0 + 1] * fx) * (1 - fy)
            + (grid_arr[j0 + 1, i0] * (1 - fx) + grid_arr[j0 + 1, i0 + 1] * fx) * fy
        )

    def sample_wf(x, y):
        return _samp_grid(water_field, x, y)

    def local_water_z(x, y):
        return _samp_grid(water_z_grid, x, y) if water_z_grid is not None else water_z

    def in_water(x, y):
        return sample_wf(x, y) >= 0.38

    def in_shore_water(x, y):
        return sample_wf(x, y) >= 0.33

    # High-resolution 192x192 natural terrain grid (Rule 3 crisp embankment & Rule 4 non-blocky coastline skirt)
    gx = gy = 192
    bm_ter = bmesh.new()
    col_layer = bm_ter.loops.layers.color.new("Col")
    vgrid = []
    for j in range(gy):
        y = y_min + (y_max - y_min) * (j / (gy - 1))
        row = []
        for i in range(gx):
            x = x_min + (x_max - x_min) * (i / (gx - 1))
            land_z = sample_elev(x, y)
            w = sample_wf(x, y)
            wz_l = local_water_z(x, y)
            s = max(0.0, min(1.0, (w - 0.27) / 0.20))
            carve = s * s * (3.0 - 2.0 * s)
            base_land = max(wz_l + 0.60, land_z)
            z = base_land * (1.0 - carve) + (wz_l - 2.6) * carve
            z = coastal_skirt_elev(x, y, z)
            row.append(bm_ter.verts.new((x, y, z)))
        vgrid.append(row)
    bm_ter.verts.ensure_lookup_table()
    park_bboxes = [(min(p[0] for p in poly), max(p[0] for p in poly), min(p[1] for p in poly), max(p[1] for p in poly), poly) for poly in park_polys]

    def _is_park_fast(px, py, _pz):
        for xmin_p, xmax_p, ymin_p, ymax_p, poly in park_bboxes:
            if xmin_p <= px <= xmax_p and ymin_p <= py <= ymax_p and _pt_in_poly(px, py, poly):
                return True
        return False

    def _inland_riverbank_color(x, y, z, wf, n):
        if is_coastal:
            return None
        if z < local_water_z(x, y) + 0.02 and wf >= 0.42:
            return (0.04, 0.16, 0.28, 1.0)
        if wf < 0.30:
            return compute_shoreline_terrain_color(0.0, z, z, water_z, False, _is_park_fast(x, y, z), n)
        bank_t = max(0.0, min(1.0, (wf - 0.30) / 0.14))
        embank = (0.14 + n, 0.16 + n, 0.18 + n)
        bed = (0.06 + n, 0.16 + n, 0.21 + n)
        return (
            max(0.02, embank[0] * (1.0 - bank_t) + bed[0] * bank_t),
            max(0.03, embank[1] * (1.0 - bank_t) + bed[1] * bank_t),
            max(0.04, embank[2] * (1.0 - bank_t) + bed[2] * bank_t),
            1.0,
        )

    paint_smooth_terrain_bmesh(
        bm_ter,
        col_layer,
        vgrid,
        sample_wf,
        _is_park_fast,
        water_z,
        is_coastal,
        blur_passes=3,
        color_override_fn=None if is_coastal else _inland_riverbank_color,
    )
    ter_mesh = bpy.data.meshes.new(stem + "_TerrainMesh")
    bm_ter.to_mesh(ter_mesh)
    bm_ter.free()
    ter_obj = bpy.data.objects.new(f"{stem}_Terrain", ter_mesh)
    ter_obj.data.materials.append(mat_terrain)
    bpy.context.collection.objects.link(ter_obj)

    bm_ter_bvh = bmesh.new()
    bm_ter_bvh.from_mesh(ter_mesh)
    ter_bvh = BVHTree.FromBMesh(bm_ter_bvh)
    bm_ter_bvh.free()

    def ter_z_max(x, y):
        zs = []
        for dx, dy in ((0.0, 0.0), (1.8, 0.0), (-1.8, 0.0), (0.0, 1.8), (0.0, -1.8)):
            loc, _, _, _ = ter_bvh.ray_cast(Vector((x + dx, y + dy, 2500.0)), Vector((0.0, 0.0, -1.0)), 5000.0)
            if loc is not None:
                zs.append(loc.z)
        return max(zs) if zs else None

    def safe_z(x, y):
        wz_l = local_water_z(x, y)
        if in_water(x, y):
            return wz_l + 0.4
        z_raw = coastal_skirt_elev(x, y, sample_elev(x, y))
        return max(wz_l + 0.50 if not is_coastal else min(wz_l + 0.50, z_raw), z_raw)

    def safe_land_z(x, y):
        wz_l = local_water_z(x, y)
        if in_water(x, y):
            return wz_l + 0.4
        z_skirt = coastal_skirt_elev(x, y, max(wz_l + 0.55, sample_elev(x, y)))
        return z_skirt

    bridge_abut_map = {}
    approach_pts = []

    def _compute_abut_z(ax, ay):
        tz = ter_z_max(ax, ay)
        tz_base = tz if tz is not None else safe_land_z(ax, ay)
        raw_base = max(local_water_z(ax, ay) + 1.15, coastal_skirt_elev(ax, ay, sample_elev(ax, ay)))
        return max(tz_base + 0.58, raw_base + 0.80), max(tz_base + 0.48, raw_base + 0.70)

    for el in osm.get("elements", []):
        if el.get("type") != "way" or not el.get("geometry"):
            continue
        t = el.get("tags", {}) or {}
        if "highway" not in t or t.get("tunnel") == "yes" or t.get("bridge") not in ("yes", "movable", "viaduct"):
            continue
        pts2d = [latlon_to_xy(g["lat"], g["lon"]) for g in el["geometry"]]
        for seg in clip_polyline_to_rect(pts2d, x_min, x_max, y_min, y_max):
            if len(seg) < 2:
                continue
            for ax, ay in (seg[0], seg[-1]):
                z_r, z_t = _compute_abut_z(ax, ay)
                bridge_abut_map[(round(ax, 2), round(ay, 2))] = (z_r, z_t)
                approach_pts.append((ax, ay, z_r, z_t))

    def abutment_z_fn(x, y, is_road_type):
        kpt = (round(x, 2), round(y, 2))
        if kpt in bridge_abut_map:
            return bridge_abut_map[kpt][0 if is_road_type else 1]
        for ax, ay, zr, zt in approach_pts:
            if math.hypot(x - ax, y - ay) <= 4.5:
                return zr if is_road_type else zt
        return None

    def add_ribbon(bm, pts_xyz, half_w):
        if len(pts_xyz) < 2:
            return
        prev_l = prev_r = None
        for idx, (x, y, z) in enumerate(pts_xyz):
            dx = (pts_xyz[idx + 1][0] - x) if idx < len(pts_xyz) - 1 else (x - pts_xyz[idx - 1][0])
            dy = (pts_xyz[idx + 1][1] - y) if idx < len(pts_xyz) - 1 else (y - pts_xyz[idx - 1][1])
            ln = math.hypot(dx, dy)
            if ln < 1e-4:
                continue
            nx, ny = -dy / ln * half_w, dx / ln * half_w
            vl = bm.verts.new((x + nx, y + ny, z))
            vr = bm.verts.new((x - nx, y - ny, z))
            if prev_l is not None:
                try:
                    bm.faces.new((prev_l, prev_r, vr, vl))
                except ValueError:
                    pass
            prev_l, prev_r = vl, vr

    bm_roads, bm_trails, bm_bridges, bm_rails = bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new()
    bm_sidewalks = bmesh.new()
    bm_park, bm_lines, bm_bldg, bm_rooftop = bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new()
    bm_veh, bm_trunks, bm_leaves = bmesh.new(), bmesh.new(), bmesh.new()
    bm_hero, bm_gate = bmesh.new(), bmesh.new()
    uv_bldg = bm_bldg.loops.layers.uv.new("UVMap")
    uv_hero = bm_hero.loops.layers.uv.new("UVMap")
    rng_seed = abs(hash(key)) % 10000
    park_count = 0

    # Rules 1, 2 & 3: Unified Road-First Network + Sidewalks + Famous-Street Preservation
    road_osm_elements = osm.get("elements", [])
    br_excl = spec.get("bridge_exclude_boxes") or ()
    if br_excl:
        filtered_els = []
        for el in road_osm_elements:
            t_el = el.get("tags", {}) or {}
            if (t_el.get("bridge") in ("yes", "movable", "viaduct") or t_el.get("man_made") == "bridge") and el.get("geometry"):
                pts_el = [latlon_to_xy(g["lat"], g["lon"]) for g in el["geometry"]]
                cx_el = sum(p[0] for p in pts_el) / len(pts_el)
                cy_el = sum(p[1] for p in pts_el) / len(pts_el)
                if any(bx0 <= cx_el <= bx1 and by0 <= cy_el <= by1 for bx0, bx1, by0, by1 in br_excl):
                    continue
            filtered_els.append(el)
        road_osm_elements = filtered_els

    corridors, road_stats = build_japan_road_network(
        road_osm_elements,
        latlon_to_xy,
        x_min,
        x_max,
        y_min,
        y_max,
        park_polys,
        safe_land_z,
        sample_elev,
        water_z,
        add_ribbon,
        bm_roads,
        bm_sidewalks,
        bm_trails,
        bm_bridges,
        bm_rails,
        add_wave_railway_track,
        local_water_z_fn=local_water_z,
        abutment_z_fn=abutment_z_fn,
        approach_pts=approach_pts,
        is_water_fn=in_shore_water,
        famous_street_zones=spec.get("famous_zones"),
        famous_street_names=spec.get("famous_names"),
    )

    for el in osm.get("elements", []):
        if el.get("type") != "way" or not el.get("geometry"):
            continue
        t = el.get("tags", {}) or {}
        if t.get("amenity") == "parking":
            pts2d = [latlon_to_xy(g["lat"], g["lon"]) for g in el["geometry"]]
            if len(pts2d) >= 4:
                poly = pts2d[:-1] if pts2d[0] == pts2d[-1] else pts2d
                xs_p, ys_p = [p[0] for p in poly], [p[1] for p in poly]
                pw_p, ph_p = max(xs_p) - min(xs_p), max(ys_p) - min(ys_p)
                cx, cy = sum(xs_p) / len(poly), sum(ys_p) / len(poly)
                if x_min <= cx <= x_max and y_min <= cy <= y_max and not in_water(cx, cy) and corridors.point_clear(cx, cy, extra=0.0):
                    if not (is_coastal and math.hypot(cx / half_x, cy / half_y) > 0.77):
                        pz = safe_land_z(cx, cy) + 0.35
                        try:
                            bm_park.faces.new([bm_park.verts.new((p[0], p[1], pz)) for p in poly])
                            if park_count < 40 and pw_p < 180.0 and ph_p < 180.0:
                                populate_parking_vehicles(bm_lines, bm_veh, poly, pz, park_count)
                            park_count += 1
                        except ValueError:
                            pass

    # Filter & align buildings strictly outside roads/sidewalks/famous streets & perimeter skirts
    cand_bldgs = []
    bldg_centroids = {}
    for el in osm.get("elements", []):
        tags = el.get("tags", {}) or {}
        if ("building" not in tags and "building:part" not in tags) or not el.get("geometry"):
            continue
        if tags.get("aerialway") == "station":
            continue
        pts2d = [latlon_to_xy(g["lat"], g["lon"]) for g in el["geometry"]]
        if len(pts2d) < 3:
            continue
        pts_base = pts2d[:-1] if pts2d[0] == pts2d[-1] else pts2d
        if len(pts_base) < 3:
            continue
        aligned = corridors.align_or_prune_building(pts_base, road_stats)
        if aligned is None:
            continue
        pts_base, cx, cy = aligned
        if not (x_min <= cx < x_max and y_min <= cy < y_max):
            continue
        if in_water(cx, cy) or in_shore_water(cx, cy) or any(sample_wf(px, py) >= 0.30 for px, py in pts_base):
            continue
        if is_coastal and math.hypot(cx / half_x, cy / half_y) > 0.775:
            continue
        if any(math.hypot(cx - kx_z, cy - ky_z) < kr for kx_z, ky_z, kr in clear_zones):
            continue
        b_xs, b_ys = [p[0] for p in pts_base], [p[1] for p in pts_base]
        bw, bh = max(b_xs) - min(b_xs), max(b_ys) - min(b_ys)
        if bw < 2.8 or bh < 2.8:
            continue
        gx_c, gy_c = int(cx // 6), int(cy // 6)
        if any((ox - cx) ** 2 + (oy - cy) ** 2 < 24.0 for ix in range(gx_c - 1, gx_c + 2) for iy in range(gy_c - 1, gy_c + 2) for ox, oy in bldg_centroids.get((ix, iy), ())):
            continue
        bldg_centroids.setdefault((gx_c, gy_c), []).append((cx, cy))
        try:
            levels = float(tags.get("building:levels", 0))
        except ValueError:
            levels = 0
        try:
            raw_h = float(str(tags.get("height", "0")).replace("m", "").strip())
        except ValueError:
            raw_h = 0.0
        h = max(4.2, min(420.0, raw_h if raw_h > 3.5 else (levels * 3.5 if levels > 0 else 12.5)))
        h = clamp_sliver_building_height(pts_base, h)
        if is_unwanted_park_kiosk(tags, cx, cy, pts_base, h, park_polys):
            continue
        cand_bldgs.append((h * 2.0 + math.sqrt(bw * bh) * 0.25, pts_base, cx, cy, h, levels, tags))

    if len(cand_bldgs) > 11500:
        cand_bldgs.sort(key=lambda r: -r[0])
        cand_bldgs = cand_bldgs[:11500]

    b_count = 0
    for _, pts_base, cx, cy, h, levels, tags in cand_bldgs:
        nm = tags.get("name", "")
        cz = safe_land_z(cx, cy)
        mat_i = pick_jp_building_mat_index(tags, levels, h, b_count, nm, key)
        try:
            add_extruded_building(bm_bldg, uv_bldg, bm_rooftop, pts_base, cx, cy, cz, h, mat_i, roof_mat_i=6)
            b_count += 1
        except ValueError:
            pass

    # Trees clear of roads, trails, parks kiosks, buildings, water, and hero clear zones
    tree_n = 0
    for pp in park_polys:
        pxs, pys = [p[0] for p in pp], [p[1] for p in pp]
        if not pxs:
            continue
        step = 30.0
        tx = max(x_min + 20, min(pxs))
        while tx <= min(x_max - 20, max(pxs)) and tree_n < 440:
            ty = max(y_min + 20, min(pys))
            while ty <= min(y_max - 20, max(pys)) and tree_n < 440:
                if _pt_in_poly(tx, ty, pp) and not in_water(tx, ty) and not in_shore_water(tx, ty):
                    if math.hypot(tx / half_x, ty / half_y) <= (0.72 if is_coastal else 0.69):
                        if not any(math.hypot(tx - kx_z, ty - ky_z) < 16.0 for kx_z, ky_z, _ in clear_zones):
                            if corridors.point_clear(tx, ty, extra=2.5):
                                rng_seed += 1
                                tz_t = ter_z_max(tx, ty)
                                z_tree = min(safe_land_z(tx, ty), tz_t) if tz_t is not None else safe_land_z(tx, ty)
                                add_natural_city_tree(bm_trunks, bm_leaves, bm_add_cyl, bm_add_sphere, tx, ty, z_tree, sc=1.05, seed=rng_seed)
                                tree_n += 1
                ty += step
            tx += step

    # Hillside / coastal foliage enrichment fallback for sparse-park cities (e.g. Ulleungdo, Kathmandu, Stockholm, Cape Town)
    if tree_n < 280:
        bldg_grid = {}
        for _, _, bx, by, _, _, _ in cand_bldgs:
            bldg_grid.setdefault((int(bx // 28), int(by // 28)), []).append((bx, by))
        arid_cap = 140 if key in ("qa-doha-westbay", "jo-amman-citadel", "ma-marrakech-koutoubia") else 340
        target_n = min(400, max(tree_n + 90, arid_cap))
        step_h = 44.0 if key not in ("kr-ulleung-dodong", "np-kathmandu-durbar") else 34.0
        y_cur = y_min + 75.0
        while y_cur <= y_max - 75.0 and tree_n < target_n:
            x_cur = x_min + 75.0
            while x_cur <= x_max - 75.0 and tree_n < target_n:
                jx = ((abs(hash((key, int(x_cur), int(y_cur), 1))) % 100) / 100.0 - 0.5) * step_h * 0.55
                jy = ((abs(hash((key, int(x_cur), int(y_cur), 2))) % 100) / 100.0 - 0.5) * step_h * 0.55
                tx, ty = x_cur + jx, y_cur + jy
                if (
                    math.hypot(tx / half_x, ty / half_y) <= (0.71 if is_coastal else 0.68)
                    and not in_water(tx, ty)
                    and not in_shore_water(tx, ty)
                    and not _is_park_fast(tx, ty, 0.0)
                    and not any(math.hypot(tx - kx_z, ty - ky_z) < 20.0 for kx_z, ky_z, _ in clear_zones)
                    and corridors.point_clear(tx, ty, extra=4.5)
                ):
                    gxb, gyb = int(tx // 28), int(ty // 28)
                    near_bldg = any(
                        (bx - tx) ** 2 + (by - ty) ** 2 < 240.0
                        for ix in range(gxb - 1, gxb + 2)
                        for iy in range(gyb - 1, gyb + 2)
                        for bx, by in bldg_grid.get((ix, iy), ())
                    )
                    if not near_bldg:
                        tz_t = ter_z_max(tx, ty)
                        z_tree = min(safe_land_z(tx, ty), tz_t) if tz_t is not None else safe_land_z(tx, ty)
                        wz_t = local_water_z(tx, ty)
                        if z_tree >= wz_t + 3.2:
                            rng_seed += 1
                            sc_t = 0.92 + ((rng_seed % 7) * 0.07)
                            add_natural_city_tree(bm_trunks, bm_leaves, bm_add_cyl, bm_add_sphere, tx, ty, z_tree, sc=sc_t, seed=rng_seed)
                            tree_n += 1
                x_cur += step_h
            y_cur += step_h

    if spec["wave"] in ("kr1", "kr2", "eu", "eu2", "eu3", "asia", "world2", "am", "mea", "am2_kr3"):
        br_bvh = BVHTree.FromBMesh(bm_bridges)

        def sample_bridge_z(px, py):
            best = None
            for ox, oy in ((0.0, 0.0), (3.0, 0.0), (-3.0, 0.0), (0.0, 3.0), (0.0, -3.0), (6.0, 0.0), (-6.0, 0.0)):
                loc, _, _, _ = br_bvh.ray_cast(Vector((px + ox, py + oy, 500.0)), Vector((0.0, 0.0, -1.0)), 1000.0)
                if loc is not None and (best is None or loc.z > best):
                    best = loc.z
            return best

        if spec["wave"] == "kr1":
            build_kr1_heroes(
                key, osm.get("elements", []), latlon_to_xy, bm_hero, uv_hero, bm_gate,
                safe_land_z, sample_elev, water_z, hero_mats, sample_bridge_z=sample_bridge_z
            )
        elif spec["wave"] == "kr2":
            build_kr2_heroes(
                key, osm.get("elements", []), latlon_to_xy, bm_hero, uv_hero, bm_gate, bm_rails,
                safe_land_z, sample_elev, water_z, local_water_z, hero_mats, rail_mats, sample_bridge_z=sample_bridge_z
            )
        elif spec["wave"] == "eu":
            build_eu_heroes(
                key, osm.get("elements", []), latlon_to_xy, bm_hero, uv_hero, bm_gate, bm_rails,
                safe_land_z, sample_elev, water_z, local_water_z, hero_mats, rail_mats, sample_bridge_z=sample_bridge_z
            )
        elif spec["wave"] == "eu2":
            build_eu2_heroes(
                key, osm.get("elements", []), latlon_to_xy, bm_hero, uv_hero, bm_gate, bm_rails,
                safe_land_z, sample_elev, water_z, local_water_z, hero_mats, rail_mats, sample_bridge_z=sample_bridge_z
            )
        elif spec["wave"] == "eu3":
            build_eu3_heroes(
                key, osm.get("elements", []), latlon_to_xy, bm_hero, uv_hero, bm_gate, bm_rails,
                safe_land_z, sample_elev, water_z, local_water_z, hero_mats, rail_mats, sample_bridge_z=sample_bridge_z
            )
        elif spec["wave"] == "world2":
            build_world2_heroes(
                key, osm.get("elements", []), latlon_to_xy, bm_hero, uv_hero, bm_gate, bm_rails,
                safe_land_z, sample_elev, water_z, local_water_z, hero_mats, rail_mats, sample_bridge_z=sample_bridge_z
            )
        elif spec["wave"] == "am2_kr3":
            build_am2_kr3_heroes(
                key, osm.get("elements", []), latlon_to_xy, bm_hero, uv_hero, bm_gate, bm_rails,
                safe_land_z, sample_elev, water_z, local_water_z, hero_mats, rail_mats, sample_bridge_z=sample_bridge_z
            )
        elif spec["wave"] == "asia":
            build_asia_heroes(
                key, osm.get("elements", []), latlon_to_xy, bm_hero, uv_hero, bm_gate, bm_rails,
                safe_land_z, sample_elev, water_z, local_water_z, hero_mats, rail_mats, sample_bridge_z=sample_bridge_z
            )
        else:
            build_am_mea_heroes(
                key, osm.get("elements", []), latlon_to_xy, bm_hero, uv_hero, bm_gate, bm_rails,
                safe_land_z, sample_elev, water_z, local_water_z, hero_mats, rail_mats, sample_bridge_z=sample_bridge_z
            )

    def finish(bm, nm, mats):
        mesh = bpy.data.meshes.new(nm + "_Mesh")
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(nm, mesh)
        for m in mats:
            obj.data.materials.append(m)
        bpy.context.collection.objects.link(obj)
        return obj

    finish(bm_roads, f"{stem}_Roads", [mat_asphalt])
    finish(bm_sidewalks, f"{stem}_Sidewalks", create_japan_sidewalk_materials())
    finish(bm_trails, f"{stem}_Trails", [mat_trail])
    finish(bm_bridges, f"{stem}_Bridges", [mat_bridge])
    finish(bm_rails, f"{stem}_Rails", rail_mats)
    finish(bm_park, f"{stem}_Parking", [mat_parking])
    finish(bm_bldg, f"{stem}_Bldgs", bldg_mats)
    finish(bm_rooftop, f"{stem}_Roofs", [mat_dark_steel])
    finish(bm_lines, f"{stem}_ParkingLines", [mat_road_mark])
    finish(bm_veh, f"{stem}_Vehicles", veh_mats)
    finish(bm_hero, f"{stem}_Landmarks", hero_mats)
    if len(bm_gate.faces) > 0:
        finish(bm_gate, f"{stem}_HeritageHalls", gate_mats)
    else:
        bm_gate.free()
    finish(bm_trunks, f"{stem}_TreeTrunks", [mat_trunk])
    finish(bm_leaves, f"{stem}_TreeCanopies", [mat_leaf])

    out_path = str(OUT_DIR / glb_name)
    tmp_path = out_path + ".tmp.glb"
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
    os.replace(tmp_path, out_path)
    print(
        f"  [{key}] roads={road_stats['roads_kept']} sw={road_stats['sidewalked']} "
        f"bldgs={b_count} (clip={road_stats['clipped']}, rm={road_stats['removed']}) "
        f"trees={tree_n} -> {glb_name} ({os.path.getsize(out_path)/1048576:.2f} MB)",
        flush=True,
    )


def main():
    waves = None
    only = None
    if "--wave" in sys.argv:
        waves = set(sys.argv[sys.argv.index("--wave") + 1].split(","))
    if "--only" in sys.argv:
        only = set(sys.argv[sys.argv.index("--only") + 1].split(","))

    for spec in WAVE_CITIES:
        if waves and spec["wave"] not in waves:
            continue
        if only and spec["id"] not in only and spec["stem"] not in only:
            continue
        print(f"\n=== BUILDING {spec['id']} ({spec['name']}) ===", flush=True)
        build_one_wave_city(spec)


if __name__ == "__main__":
    main()
