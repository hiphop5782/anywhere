"""High-craft Blender hero monuments for Korea Wave 1 cities (kr1):
  1. kr-tongyeong-gangguan : Turtle Ships (Gangguan), Sebyeonggwan, Dongpirang & Dongporu, Tongyeong Cyan Arch Bridge, Chungmu Bridge, Mireuksan Cable Car
  2. kr-sokcho-cheongcho    : 73.4m Expo Tower, Rotating Sokcho Eye Ferris Wheel, Seorak & Geumgang Red Arch Bridges, Abai Gaetbae Dock, Cheongchojeong, Sokcho Lighthouse
  3. kr-mokpo-yudal         : 3-Station 3.23km Mokpo Marine Cable Car (Bukhang-Yudalsan-Gohado) + 11 real OSM Pylons, Curved Mokpo Bridge Crane Pylons, Gohado Panokseon Deck, Modern History Museum & Yi Sun-sin Statue
  4. kr-incheon-wolmi       : Rotating Wolmi Theme Park Ferris Wheel, Wolmi Skytower & Hyperdrop, 3 Chinatown Paifang Gates, Wolmi Sea Train Monorail, Lighthouse & Red-Brick Jemulpo Club
  5. kr-jeju-city           : Yongduam Volcanic Basalt Dragon Rock, Yongyeon Suspension Bridge, Gwandekjeong & Jeju Mokgwana, Tapdong Beach Amphitheater, Chilseong/Dongmun Arcade Canopies
"""

from __future__ import annotations

import math
import bpy
import bmesh
from mathutils import Vector

from joseon_gates import add_ornate_joseon_gate
from japan_arch_lib import _add_local_frustum
from build_kr_expansion import bm_add_cyl
from seoul_arch_lib import _bm_box, resample_polyline_2d

# Verified indices from tools/japan/japan_arch_lib.py + tools/world/build_world_cities.py
M_GRANITE = 0      # JpGranitePlinth (light grey architectural granite)
M_STONE = 1        # JpIshigakiStone (textured masonry wall stone)
M_PLASTER = 2      # JpShikkuiPlaster (white shikkui wall)
M_VERMILION = 3    # JpShuVermilion (cinnabar vermilion lacquer / arch red)
M_WOOD = 4         # JpKeyakiWood (aged dark timber / bronze)
M_KAWARA = 5       # JpIbushiKawara (charcoal-dark basalt/slate/tile)
M_BARK = 6         # JpHiwadaBark (warm brown cypress bark)
M_COPPER = 7       # JpCopperPatina (oxidized verdigris copper)
M_GOLD = 8         # JpGoldLeaf (brass / gold leaf trim)
M_BRICK = 9        # JpMeijiRedBrick (Flemish red brick masonry)
M_GLASS = 10       # JpGlassCurtain (reflective curtain wall glass)
M_STEEL = 11       # JpSkytreeWhite (bluish-white structural steel)
M_CYAN = 12        # JpSkytreeIkiCyan (sky-cyan bridge steel / night accent)
M_PURPLE = 13      # JpSkytreeMiyabiPurple (purple accent lighting)
M_AMBER = 14       # JpWarmAmberGlow (warm amber floodlight)
M_RED_GLOW = 15    # JpRedChochinGlow (red lantern glow)
M_GOLD_CURT = 20   # GoldCurtain
M_MARBLE = 21      # MarbleWhite
M_GG_ORANGE = 22   # GoldenGateOrange
M_SANDSTONE = 23   # SagradaSandstone
M_BEACON = 24      # BeaconRed


def _add_strut(bm, p0, p1, rad=0.45, mat_i=M_STEEL, segs=6):
    v0, v1 = Vector(p0), Vector(p1)
    dv = v1 - v0
    if dv.length < 0.08:
        return
    z_ax = dv.normalized()
    up = Vector((0, 0, 1)) if abs(z_ax.z) < 0.92 else Vector((1, 0, 0))
    u_ax = z_ax.cross(up).normalized()
    w_ax = z_ax.cross(u_ax).normalized()
    vb, vt = [], []
    for k in range(segs):
        a = 2.0 * math.pi * k / segs
        off = u_ax * (rad * math.cos(a)) + w_ax * (rad * math.sin(a))
        vb.append(bm.verts.new(v0 + off))
        vt.append(bm.verts.new(v1 + off))
    for k in range(segs):
        kn = (k + 1) % segs
        try:
            f = bm.faces.new((vb[k], vb[kn], vt[kn], vt[k]))
            f.material_index = mat_i
        except ValueError:
            pass
    for cap in (vt, list(reversed(vb))):
        try:
            f = bm.faces.new(cap)
            f.material_index = mat_i
        except ValueError:
            pass


def _add_oriented_box(bm, cx, cy, z0, z1, ang, hl, hw, mat_i=M_GRANITE):
    c, s = math.cos(ang), math.sin(ang)

    def xf(lx, ly, lz):
        return (cx + lx * c - ly * s, cy + lx * s + ly * c, lz)

    vb = [bm.verts.new(xf(px, py, z0)) for px, py in ((-hl, -hw), (hl, -hw), (hl, hw), (-hl, hw))]
    vt = [bm.verts.new(xf(px, py, z1)) for px, py in ((-hl, -hw), (hl, -hw), (hl, hw), (-hl, hw))]
    for i in range(4):
        j = (i + 1) % 4
        try:
            f = bm.faces.new((vb[i], vb[j], vt[j], vt[i]))
            f.material_index = mat_i
        except ValueError:
            pass
    for cap in (vt, list(reversed(vb))):
        try:
            f = bm.faces.new(cap)
            f.material_index = mat_i
        except ValueError:
            pass


def _add_prism(bm, uv_layer, cx, cy, z0, n_sides, r_bot, r_top, h, mat_i=M_GRANITE, rot=0.0):
    bot_v, top_v = [], []
    for k in range(n_sides):
        a = rot + (2.0 * math.pi * k / n_sides)
        ca, sa = math.cos(a), math.sin(a)
        bot_v.append(bm.verts.new((cx + r_bot * ca, cy + r_bot * sa, z0)))
        top_v.append(bm.verts.new((cx + r_top * ca, cy + r_top * sa, z0 + h)))
    for k in range(n_sides):
        kn = (k + 1) % n_sides
        try:
            f = bm.faces.new((bot_v[k], bot_v[kn], top_v[kn], top_v[k]))
            f.material_index = mat_i
            for lp in f.loops:
                lp[uv_layer].uv = (0.5, 0.5)
        except ValueError:
            pass
    for cap in (top_v, list(reversed(bot_v))):
        try:
            f = bm.faces.new(cap)
            f.material_index = mat_i
            for lp in f.loops:
                lp[uv_layer].uv = (0.5, 0.5)
        except ValueError:
            pass


def _osm_index(osm_elements, latlon_to_xy):
    by_id = {}
    for el in osm_elements:
        pts = [latlon_to_xy(g["lat"], g["lon"]) for g in el.get("geometry", [])]
        if not pts and "lat" in el and "lon" in el:
            pts = [latlon_to_xy(el["lat"], el["lon"])]
        if pts:
            cx = sum(p[0] for p in pts) / len(pts)
            cy = sum(p[1] for p in pts) / len(pts)
            by_id[el["id"]] = {"el": el, "pts": pts, "ctr": (cx, cy)}
    return by_id


def _poly_arc_eval(pts, frac):
    """Evaluate 2D point and normalized tangent along multi-point polyline at cumulative arc fraction [0..1]."""
    lens = [0.0]
    for i in range(len(pts) - 1):
        lens.append(lens[-1] + math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]))
    tot = max(0.001, lens[-1])
    target = max(0.0, min(1.0, frac)) * tot
    for i in range(len(pts) - 1):
        if target <= lens[i + 1] or i == len(pts) - 2:
            seg_l = max(0.001, lens[i + 1] - lens[i])
            u = max(0.0, min(1.0, (target - lens[i]) / seg_l))
            px = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u
            py = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u
            dx = pts[i + 1][0] - pts[i][0]
            dy = pts[i + 1][1] - pts[i][1]
            ln = math.hypot(dx, dy) or 1.0
            return Vector((px, py)), Vector((dx / ln, dy / ln))
    return Vector(pts[0]), Vector((1.0, 0.0))


def _build_ferris_wheel(bm_hero, hero_mats, cx, cy, base_z, radius, hub_h, wheel_yaw=0.0):
    """Build stationary A-frame piers into bm_hero + rotating spoked wheel object `LondonEyeWheel`."""
    _bm_box(bm_hero, cx, cy, base_z - 1.5, 16.0, 14.0, 3.0, M_GRANITE)
    cw, sw = math.cos(wheel_yaw), math.sin(wheel_yaw)
    hub_z = base_z + hub_h
    for side in (-1.0, 1.0):
        ox, oy = -sw * (side * 5.2), cw * (side * 5.2)
        for leg in (-1.0, 1.0):
            fx = ox + cw * (leg * radius * 0.42)
            fy = oy + sw * (leg * radius * 0.42)
            _add_strut(bm_hero, (cx + fx, cy + fy, base_z + 1.2), (cx + ox * 0.85, cy + oy * 0.85, hub_z), 0.72, M_STEEL)
        _add_strut(bm_hero, (cx + ox * 0.9, cy + oy * 0.9, hub_z), (cx - ox * 0.9, cy - oy * 0.9, hub_z), 0.85, M_STEEL)

    bm_wh = bmesh.new()
    n_cab = 24
    for k in range(n_cab):
        a0 = 2.0 * math.pi * k / n_cab
        a1 = 2.0 * math.pi * (k + 1) / n_cab
        p0o = (radius * math.cos(a0), 1.6, radius * math.sin(a0))
        p1o = (radius * math.cos(a1), 1.6, radius * math.sin(a1))
        p0i = (radius * math.cos(a0), -1.6, radius * math.sin(a0))
        p1i = (radius * math.cos(a1), -1.6, radius * math.sin(a1))
        _add_strut(bm_wh, p0o, p1o, 0.36, M_STEEL, segs=6)
        _add_strut(bm_wh, p0i, p1i, 0.36, M_STEEL, segs=6)
        _add_strut(bm_wh, p0o, p0i, 0.22, M_CYAN, segs=5)
        if k % 2 == 0:
            _add_strut(bm_wh, (0.0, 1.4, 0.0), p0o, 0.20, M_STEEL, segs=5)
            _add_strut(bm_wh, (0.0, -1.4, 0.0), p0i, 0.20, M_STEEL, segs=5)
        pod_c = (radius * math.cos(a0), 0.0, radius * math.sin(a0))
        _bm_box(bm_wh, pod_c[0], pod_c[1], pod_c[2] - 1.4, 2.5, 2.4, 2.4, M_GLASS)
        _bm_box(bm_wh, pod_c[0], pod_c[1], pod_c[2] - 1.55, 2.3, 2.2, 0.45, M_AMBER if k % 2 == 0 else M_CYAN)

    _add_strut(bm_wh, (0.0, -2.5, 0.0), (0.0, 2.5, 0.0), 2.0, M_PLASTER, segs=12)
    wh_mesh = bpy.data.meshes.new("LondonEyeWheel_Mesh")
    bm_wh.to_mesh(wh_mesh)
    bm_wh.free()
    for hm in hero_mats:
        wh_mesh.materials.append(hm)
    wh_obj = bpy.data.objects.new("LondonEyeWheel", wh_mesh)
    wh_obj.location = (cx, cy, hub_z)
    wh_obj.rotation_euler = (0.0, 0.0, wheel_yaw)
    bpy.context.collection.objects.link(wh_obj)


def _build_cable_car_system(bm_hero, hero_mats, stations, nodes, sag_scale=0.012, n_cabins=10):
    """Build aligned cable car terminals, steel pylons, +-1.4m dual cables, CableCarWP_*, and CableCar_* cabins."""
    for st in stations:
        cx, cy = st["pos"]
        px, py = st["portal"]
        st_z = st["z"]
        ang = st["yaw"]
        ds = st.get("dir_sign", 1.0)
        dir2 = Vector((math.cos(ang), math.sin(ang)))
        perp2 = Vector((-dir2.y, dir2.x))
        ctr = Vector((px, py)) - dir2 * (ds * 11.0)

        ter_bot = max(-2.8, st_z - 11.0)
        _add_oriented_box(bm_hero, ctr.x, ctr.y, ter_bot, st_z + 2.4, ang, 17.5, 11.8, M_STONE)
        _add_oriented_box(bm_hero, ctr.x, ctr.y, st_z + 2.2, st_z + 3.0, ang, 16.8, 11.0, M_GRANITE)
        rp = ctr - dir2 * (ds * 13.0)
        _add_oriented_box(bm_hero, rp.x, rp.y, ter_bot, st_z + 2.7, ang, 6.0, 10.2, M_GRANITE)
        for sg in (-1.0, 1.0):
            wc = ctr + perp2 * (sg * 7.2)
            _add_oriented_box(bm_hero, wc.x, wc.y, st_z + 3.0, st_z + 13.4, ang, 13.0, 2.0, M_GLASS)
            pc = ctr + perp2 * (sg * 4.0)
            _add_oriented_box(bm_hero, pc.x, pc.y, st_z + 3.0, st_z + 4.35, ang, 12.5, 1.35, M_GRANITE)
        _add_oriented_box(bm_hero, ctr.x, ctr.y, st_z + 2.8, st_z + 3.4, ang, 12.5, 2.7, M_KAWARA)
        rc = ctr - dir2 * (ds * 9.2)
        _add_oriented_box(bm_hero, rc.x, rc.y, st_z + 3.0, st_z + 13.4, ang, 4.8, 9.0, M_GLASS)
        _add_oriented_box(bm_hero, rc.x, rc.y, st_z + 3.8, st_z + 6.4, ang, 3.6, 7.2, M_AMBER)
        rfc = ctr - dir2 * (ds * 2.8)
        _add_oriented_box(bm_hero, rfc.x, rfc.y, st_z + 13.4, st_z + 15.5, ang, 11.6, 10.5, M_STEEL)
        _add_oriented_box(bm_hero, rfc.x, rfc.y, st_z + 15.1, st_z + 15.7, ang, 12.0, 10.8, M_CYAN)

        anch = Vector((px, py)) - dir2 * (ds * 4.0)
        cab_z = st_z + 11.0
        _add_strut(bm_hero, (anch.x - perp2.x * 5.2, anch.y - perp2.y * 5.2, cab_z), (anch.x + perp2.x * 5.2, anch.y + perp2.y * 5.2, cab_z), 0.52, M_KAWARA)
        for sg in (-1.0, 1.0):
            bw = anch + perp2 * (sg * 1.4)
            bm_add_cyl(bm_hero, bw.x, bw.y, cab_z - 0.35, 1.35, 1.35, 0.72, segs=14, mat_idx=M_STEEL)
            bm_add_cyl(bm_hero, bw.x, bw.y, cab_z - 0.15, 0.75, 0.75, 0.90, segs=10, mat_idx=M_VERMILION)

        if st.get("next_pt") is not None:
            nx_p, ny_p, nz_p = st["next_pt"]
            sp_d = math.hypot(nx_p - anch.x, ny_p - anch.y)
            u_p = min(0.45, 4.0 / max(1.0, sp_d))
            sag_p = min(8.0, sp_d * sag_scale) * math.sin(math.pi * u_p)
            port_z = cab_z + (nz_p - cab_z) * u_p - sag_p
            top_p = max(st_z + 15.0, port_z + 2.8)
            for sg in (-1.0, 1.0):
                cp = Vector((px, py)) + perp2 * (sg * 5.2)
                _add_strut(bm_hero, (cp.x, cp.y, st_z + 2.6), (cp.x, cp.y, top_p), 0.42, M_STEEL)
                _add_strut(bm_hero, (anch.x + perp2.x * (sg * 5.2), anch.y + perp2.y * (sg * 5.2), st_z + 14.0), (cp.x, cp.y, top_p), 0.36, M_STEEL)
                shc = Vector((px, py)) + perp2 * (sg * 1.4)
                bm_add_cyl(bm_hero, shc.x, shc.y, port_z - 0.95, 0.65, 0.65, 0.85, segs=10, mat_idx=M_STEEL)
            _add_strut(bm_hero, (px - perp2.x * 5.4, py - perp2.y * 5.4, top_p), (px + perp2.x * 5.4, py + perp2.y * 5.4, top_p), 0.48, M_STEEL)
            _add_strut(bm_hero, (px - perp2.x * 5.2, py - perp2.y * 5.2, port_z - 0.95), (px + perp2.x * 5.2, py + perp2.y * 5.2, port_z - 0.95), 0.35, M_KAWARA)

    for px_c, py_c, top_z, is_pylon, base_z, d2 in nodes:
        if not is_pylon:
            continue
        dir3 = Vector((d2.x, d2.y, 0.0))
        perp3 = Vector((-d2.y, d2.x, 0.0))
        if base_z <= 0.5:
            bm_add_cyl(bm_hero, px_c, py_c, -2.8, 6.2, 5.4, 6.9, segs=8, mat_idx=M_GRANITE)
            bz_leg = 3.8
        else:
            bz_leg = base_z - 2.2
        b_hw = 3.8 if (top_z - bz_leg) > 35.0 else 2.8
        t_hw = 1.4
        legs_b = [Vector((px_c, py_c, bz_leg)) + dir3 * (sx * b_hw) + perp3 * (sy * b_hw) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        legs_t = [Vector((px_c, py_c, top_z)) + dir3 * (sx * t_hw) + perp3 * (sy * t_hw) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for k_l in range(4):
            _add_strut(bm_hero, legs_b[k_l], legs_t[k_l], 0.48, M_STEEL)
            kn = (k_l + 1) % 4
            for fr in (0.33, 0.67, 0.96):
                _add_strut(bm_hero, legs_b[k_l].lerp(legs_t[k_l], fr), legs_b[kn].lerp(legs_t[kn], fr), 0.28, M_CYAN if fr > 0.9 else M_STEEL)
        _add_strut(bm_hero, (px_c - perp3.x * 3.4, py_c - perp3.y * 3.4, top_z + 0.15), (px_c + perp3.x * 3.4, py_c + perp3.y * 3.4, top_z + 0.15), 0.52, M_STEEL)

    wp_pts = []
    wp_dirs = []
    for idx_s in range(len(nodes) - 1):
        ax, ay, az, _, _, _ = nodes[idx_s]
        bx, by, bz, _, _, _ = nodes[idx_s + 1]
        va, vb = Vector((ax, ay, az)), Vector((bx, by, bz))
        span_len = math.hypot(bx - ax, by - ay)
        n_sub = max(3, int(round(span_len / 75.0)))
        sag_amp = min(8.0, span_len * sag_scale)
        seg_dir = Vector((bx - ax, by - ay)).normalized()
        for s_k in range(n_sub if idx_s < len(nodes) - 2 else n_sub + 1):
            u = s_k / n_sub
            pt = va.lerp(vb, u)
            pt.z -= sag_amp * math.sin(math.pi * u)
            wp_pts.append(pt)
            wp_dirs.append(seg_dir)

    for sg in (-1.0, 1.0):
        for s_i in range(len(wp_pts) - 1):
            pa, pb = wp_pts[s_i], wp_pts[s_i + 1]
            d_a = Vector((-wp_dirs[s_i].y, wp_dirs[s_i].x)) * (sg * 1.4)
            d_b = Vector((-wp_dirs[s_i + 1].y, wp_dirs[s_i + 1].x)) * (sg * 1.4)
            _add_strut(bm_hero, (pa.x + d_a.x, pa.y + d_a.y, pa.z), (pb.x + d_b.x, pb.y + d_b.y, pb.z), 0.22, M_KAWARA)

    for wp_i, wp_pt in enumerate(wp_pts):
        wp_obj = bpy.data.objects.new(f"CableCarWP_{wp_i}", None)
        wp_obj.location = (wp_pt.x, wp_pt.y, wp_pt.z)
        bpy.context.collection.objects.link(wp_obj)

    avg_ang = math.atan2(wp_pts[-1].y - wp_pts[0].y, wp_pts[-1].x - wp_pts[0].x)
    for cab_i in range(n_cabins):
        bm_cab = bmesh.new()
        _add_oriented_box(bm_cab, 0.0, 0.0, -0.25, 0.45, avg_ang, 1.35, 0.38, M_KAWARA)
        _add_strut(bm_cab, (0.0, 0.0, 0.0), (0.0, 0.0, -3.2), 0.14, M_KAWARA)
        shell_mat = M_VERMILION if (cab_i % 3 == 0) else (M_CYAN if (cab_i % 3 == 1) else M_AMBER)
        _add_oriented_box(bm_cab, 0.0, 0.0, -3.55, -3.15, avg_ang, 1.95, 1.45, M_STEEL)
        _add_oriented_box(bm_cab, 0.0, 0.0, -5.15, -3.55, avg_ang, 1.80, 1.35, M_GLASS)
        _add_oriented_box(bm_cab, 0.0, 0.0, -6.55, -5.15, avg_ang, 1.90, 1.42, shell_mat)
        cab_mesh = bpy.data.meshes.new(f"CableCar_{cab_i}_Mesh")
        bm_cab.to_mesh(cab_mesh)
        bm_cab.free()
        for hm in hero_mats:
            cab_mesh.materials.append(hm)
        cab_obj = bpy.data.objects.new(f"CableCar_{cab_i}", cab_mesh)
        cab_obj.location = (0.0, 0.0, 0.0)
        bpy.context.collection.objects.link(cab_obj)


def _build_arch_bridge(
    bm_hero, pts2d_list, arch_h, arch_mat_i, sample_bridge_z=None,
    fallback_deck_z=9.0, half_w=5.6, rad_arch=1.55, n_hangers=11, pier_depth=-2.8,
):
    """Build multi-rib steel arch bridge following an actual highway bridge polyline, snapping piers & hangers onto exact bridge deck z."""
    if len(pts2d_list) < 2:
        return
    p0, t0 = _poly_arc_eval(pts2d_list, 0.0)
    p1, t1 = _poly_arc_eval(pts2d_list, 1.0)
    span_len = sum(math.hypot(pts2d_list[i + 1][0] - pts2d_list[i][0], pts2d_list[i + 1][1] - pts2d_list[i][1]) for i in range(len(pts2d_list) - 1))
    if span_len < 15.0:
        return

    def get_dz(px, py):
        if sample_bridge_z is not None:
            bz = sample_bridge_z(px, py)
            if bz is not None:
                return bz
        return fallback_deck_z

    # End piers + continuous steel side girder rails seated cleanly on bridge deck
    n_seg = 20
    prev_l = prev_r = None
    prev_dl = prev_dr = None
    for k in range(n_seg + 1):
        t = k / n_seg
        cp, td = _poly_arc_eval(pts2d_list, t)
        perp = Vector((-td.y, td.x))
        dz = get_dz(cp.x, cp.y)
        az = dz + 0.8 + arch_h * math.sin(math.pi * t)
        cl = (cp.x + perp.x * half_w, cp.y + perp.y * half_w, az)
        cr = (cp.x - perp.x * half_w, cp.y - perp.y * half_w, az)
        dl = (cp.x + perp.x * half_w, cp.y + perp.y * half_w, dz)
        dr = (cp.x - perp.x * half_w, cp.y - perp.y * half_w, dz)
        if prev_l is not None:
            _add_strut(bm_hero, prev_l, cl, rad_arch, arch_mat_i)
            _add_strut(bm_hero, prev_r, cr, rad_arch, arch_mat_i)
            _add_strut(bm_hero, prev_dl, dl, 0.55, arch_mat_i)
            _add_strut(bm_hero, prev_dr, dr, 0.55, arch_mat_i)
        if k in (0, n_seg):
            for sg in (-1.0, 1.0):
                px_e = cp.x + perp.x * (sg * half_w)
                py_e = cp.y + perp.y * (sg * half_w)
                bm_add_cyl(bm_hero, px_e, py_e, pier_depth, 2.6, 2.1, max(2.0, dz - pier_depth + 0.6), segs=8, mat_idx=M_GRANITE)
        prev_l, prev_r = cl, cr
        prev_dl, prev_dr = dl, dr

    for hk in range(1, n_hangers):
        t = hk / n_hangers
        cp, td = _poly_arc_eval(pts2d_list, t)
        perp = Vector((-td.y, td.x))
        dz = get_dz(cp.x, cp.y)
        az = dz + 0.8 + arch_h * math.sin(math.pi * t)
        if 0.22 < t < 0.78:
            _add_strut(bm_hero, (cp.x - perp.x * half_w, cp.y - perp.y * half_w, az), (cp.x + perp.x * half_w, cp.y + perp.y * half_w, az), 0.50, arch_mat_i)
        for sg in (-1.0, 1.0):
            hx, hy = cp.x + perp.x * (sg * half_w), cp.y + perp.y * (sg * half_w)
            _add_strut(bm_hero, (hx, hy, dz), (hx, hy, az), 0.24, M_STEEL)


def _build_paifang_gate(bm_hero, cx, cy, gz, yaw=0.0, height=13.5):
    """Build ornate Chinese red/gold Paifang archival archway across street."""
    ca, sa = math.cos(yaw), math.sin(yaw)

    def wp(lx, ly, lz):
        return (cx + lx * ca - ly * sa, cy + lx * sa + ly * ca, gz + lz)

    cols = [(-7.8, height * 0.72), (-4.0, height * 0.94), (4.0, height * 0.94), (7.8, height * 0.72)]
    for lx, ch in cols:
        p_b = wp(lx, 0.0, 0.0)
        bm_add_cyl(bm_hero, p_b[0], p_b[1], gz - 0.5, 0.75, 0.70, 2.2, segs=8, mat_idx=M_GRANITE)
        _add_strut(bm_hero, wp(lx, 0.0, 1.5), wp(lx, 0.0, ch), 0.48, M_VERMILION)
    _add_oriented_box(bm_hero, cx, cy, gz + height * 0.74, gz + height * 0.85, yaw, 4.8, 1.4, M_GOLD)
    _add_oriented_box(bm_hero, cx, cy, gz + height * 0.94, gz + height * 1.04, yaw, 5.8, 2.2, M_COPPER)
    _add_oriented_box(bm_hero, cx, cy, gz + height * 1.04, gz + height * 1.12, yaw, 6.2, 1.2, M_GOLD)
    for sg in (-1.0, 1.0):
        sc = wp(sg * 5.9, 0.0, 0.0)
        _add_oriented_box(bm_hero, sc[0], sc[1], gz + height * 0.68, gz + height * 0.78, yaw, 2.4, 1.5, M_COPPER)


def build_kr1_heroes(
    key, osm_elements, latlon_to_xy, bm_hero, uv_hero, bm_gate, safe_z, sample_elev, water_z, hero_mats,
    sample_bridge_z=None,
):
    by_id = _osm_index(osm_elements, latlon_to_xy)

    if key == "kr-tongyeong-gangguan":
        # 1. Gangguan Two Turtle Ships (nodes 13235452363 & 13235452364) + timber promenade pier
        ship_pts = [by_id[nid]["ctr"] for nid in (13235452363, 13235452364) if nid in by_id] or [(725.6, 730.6), (686.4, 649.2)]
        for idx_s, (sx, sy) in enumerate(ship_pts):
            yaw = math.radians(-22.0 + idx_s * 14.0)
            _add_oriented_box(bm_hero, sx, sy, water_z - 0.5, water_z + 2.4, yaw, 17.5, 4.6, M_WOOD)
            _add_oriented_box(bm_hero, sx, sy, water_z + 2.4, water_z + 4.4, yaw, 14.5, 3.8, M_KAWARA)
            _add_oriented_box(bm_hero, sx, sy, water_z + 4.3, water_z + 4.9, yaw, 11.5, 2.6, M_GOLD)
            p_fwd = (sx + math.cos(yaw) * 18.0, sy + math.sin(yaw) * 18.0, water_z + 3.2)
            _add_strut(bm_hero, (sx + math.cos(yaw) * 13.0, sy + math.sin(yaw) * 13.0, water_z + 2.0), p_fwd, 0.85, M_GOLD)
            _add_strut(bm_hero, (sx, sy, water_z + 4.4), (sx, sy, water_z + 11.5), 0.25, M_WOOD)
        _add_oriented_box(bm_hero, 670.0, 725.0, water_z + 0.6, water_z + 2.0, math.radians(-22.0), 48.0, 7.0, M_WOOD)

        # 2. Sebyeonggwan (5065236976) & Dongporu Bastion Pavilion (1424942504)
        sb = by_id.get(5065236976, {}).get("ctr", (604.7, 1141.9))
        sb_z = safe_z(*sb)
        _bm_box(bm_hero, sb[0], sb[1], sb_z - 2.6, 42.0, 26.0, 4.4, M_GRANITE)
        add_ornate_joseon_gate(bm_gate, sb[0], sb[1], sb_z + 1.8, w=34.0, d=15.5, h_base=5.8, yaw=math.radians(8.0), wing_walls=False)

        dp = by_id.get(1424942504, {}).get("ctr", (992.6, 927.6))
        dp_z = safe_z(*dp)
        _bm_box(bm_hero, dp[0], dp[1], dp_z - 3.0, 24.0, 20.0, 5.0, M_STONE)
        add_ornate_joseon_gate(bm_gate, dp[0], dp[1], dp_z + 2.0, w=18.0, d=11.0, h_base=3.8, yaw=math.radians(-30.0), wing_walls=False)

        # 3. Tongyeong Cyan Arch Bridge (actual highway ways 199386695 + 830678087 snapped directly onto bridge deck)
        p_t0 = by_id[199386695]["pts"][0] if 199386695 in by_id else (-1060.2, -1101.4)
        p_t1 = by_id[830678087]["pts"][-1] if 830678087 in by_id else (-1076.3, -487.0)
        main_span = [Vector(p_t0).lerp(Vector(p_t1), 0.16), Vector(p_t0).lerp(Vector(p_t1), 0.84)]
        _build_arch_bridge(
            bm_hero, [(main_span[0].x, main_span[0].y), (main_span[1].x, main_span[1].y)],
            arch_h=38.0, arch_mat_i=M_CYAN, sample_bridge_z=sample_bridge_z,
            fallback_deck_z=water_z + 8.5, half_w=5.8, rad_arch=1.55, n_hangers=11, pier_depth=water_z - 2.8,
        )
        cm = by_id.get(37407662, {}).get("ctr", (-639.9, -347.8))
        for off_c in (-32.0, 0.0, 32.0):
            cz_b = (sample_bridge_z(cm[0], cm[1] + off_c) if sample_bridge_z else None) or (water_z + 7.5)
            bm_add_cyl(bm_hero, cm[0], cm[1] + off_c, water_z - 2.8, 2.2, 1.8, max(3.0, cz_b - water_z + 2.8), segs=8, mat_idx=M_GRANITE)

        # 4. Mireuksan (Hallyeosudo) Cable Car
        st_lo = by_id.get(787328193, {}).get("ctr", (796.2, -1215.1))
        st_hi = (-85.0, -1580.0)
        d2 = (Vector(st_hi) - Vector(st_lo)).normalized()
        ang_tc = math.atan2(d2.y, d2.x)
        z_lo, z_hi = safe_z(*st_lo), safe_z(*st_hi)
        p_lo, p_hi = Vector(st_lo) + d2 * 10.0, Vector(st_hi) - d2 * 10.0
        anch_lo, anch_hi = p_lo - d2 * 4.0, p_hi + d2 * 4.0
        m1, m2 = Vector(st_lo).lerp(Vector(st_hi), 0.36), Vector(st_lo).lerp(Vector(st_hi), 0.72)
        nodes = [
            (anch_lo.x, anch_lo.y, z_lo + 11.0, False, 0.0, d2),
            (m1.x, m1.y, max(safe_z(*m1) + 26.0, 125.0), True, safe_z(*m1), d2),
            (m2.x, m2.y, max(safe_z(*m2) + 28.0, 185.0), True, safe_z(*m2), d2),
            (anch_hi.x, anch_hi.y, z_hi + 11.0, False, 0.0, d2),
        ]
        _build_cable_car_system(
            bm_hero, hero_mats,
            stations=[
                {"pos": st_lo, "portal": (p_lo.x, p_lo.y), "z": z_lo, "yaw": ang_tc, "dir_sign": 1.0, "next_pt": (m1.x, m1.y, nodes[1][2])},
                {"pos": st_hi, "portal": (p_hi.x, p_hi.y), "z": z_hi, "yaw": ang_tc, "dir_sign": -1.0, "next_pt": (m2.x, m2.y, nodes[2][2])},
            ],
            nodes=nodes, n_cabins=8
        )

    elif key == "kr-sokcho-cheongcho":
        # 1. Sokcho Expo Tower (way 952826894)
        et = by_id.get(952826894, {}).get("ctr", (-704.3, -1103.5))
        ez = safe_z(*et)
        _bm_box(bm_hero, et[0], et[1], ez - 2.0, 32.0, 32.0, 4.0, M_GRANITE)
        _add_prism(bm_hero, uv_hero, et[0], et[1], ez + 2.0, 8, 12.0, 3.6, 52.0, mat_i=M_STEEL)
        _add_prism(bm_hero, uv_hero, et[0], et[1], ez + 54.0, 14, 9.8, 10.6, 7.2, mat_i=M_GLASS)
        _add_prism(bm_hero, uv_hero, et[0], et[1], ez + 57.5, 14, 10.8, 10.8, 1.5, mat_i=M_CYAN)
        _add_prism(bm_hero, uv_hero, et[0], et[1], ez + 61.2, 8, 8.2, 0.5, 12.2, mat_i=M_STEEL)
        bm_add_cyl(bm_hero, et[0], et[1], ez + 73.0, 0.9, 0.6, 2.2, segs=8, mat_idx=M_BEACON)

        # 2. Sokcho Eye Beach Ferris Wheel (shifted +9m seaward +x to stay strictly clear of coastal road)
        se_pt = by_id.get(1572141404, {}).get("ctr", (997.7, -1176.1))
        sex = se_pt[0] + 9.0
        sez = safe_z(sex, se_pt[1])
        _build_ferris_wheel(bm_hero, hero_mats, sex, se_pt[1], sez, radius=29.0, hub_h=34.0, wheel_yaw=math.radians(72.0))

        # 3. Seorak Bridge (753395815 + 178808348) & Geumgang Bridge (168876667) — true highway centerlines
        sr_pts = (by_id.get(753395815, {}).get("pts", [])[::-1] + by_id.get(178808348, {}).get("pts", [])[::-1])
        if len(sr_pts) < 2:
            sr_pts = [(170.6, 20.4), (211.2, -131.7), (237.6, -230.2)]
        _build_arch_bridge(bm_hero, sr_pts, arch_h=22.0, arch_mat_i=M_VERMILION, sample_bridge_z=sample_bridge_z, fallback_deck_z=water_z + 7.5, half_w=5.0, rad_arch=1.15, n_hangers=9, pier_depth=water_z - 2.8)

        gg_pts = by_id.get(168876667, {}).get("pts") or [(151.6, 101.1), (209.0, 574.7)]
        # Arch over central water span of Geumgang bridge (0.28..0.85)
        g_a, _ = _poly_arc_eval(gg_pts, 0.28)
        g_b, _ = _poly_arc_eval(gg_pts, 0.85)
        _build_arch_bridge(bm_hero, [(g_a.x, g_a.y), (g_b.x, g_b.y)], arch_h=18.5, arch_mat_i=M_VERMILION, sample_bridge_z=sample_bridge_z, fallback_deck_z=water_z + 7.2, half_w=5.0, rad_arch=1.05, n_hangers=7, pier_depth=water_z - 2.8)

        # 4. Abai Gaetbae Ferry Dock (4813565222)
        gb = by_id.get(4813565222, {}).get("ctr", (61.9, 153.8))
        _add_oriented_box(bm_hero, gb[0] - 24.0, gb[1], water_z + 0.5, water_z + 1.8, 0.1, 14.0, 6.0, M_WOOD)
        _add_oriented_box(bm_hero, gb[0] + 24.0, gb[1], water_z + 0.5, water_z + 1.8, 0.1, 14.0, 6.0, M_WOOD)
        _add_oriented_box(bm_hero, gb[0], gb[1], water_z + 0.2, water_z + 1.5, 0.1, 6.5, 3.2, M_WOOD)
        _add_strut(bm_hero, (gb[0] - 24.0, gb[1], water_z + 1.8), (gb[0] + 24.0, gb[1], water_z + 1.8), 0.16, M_AMBER)

        # 5. Cheongchojeong Hexagonal Pavilion (6461069194) & Sokcho Lighthouse (3194523380)
        ccj = by_id.get(6461069194, {}).get("ctr", (-670.3, -511.6))
        _add_prism(bm_hero, uv_hero, ccj[0], ccj[1], water_z - 1.5, 6, 12.0, 11.5, 3.8, mat_i=M_GRANITE)
        add_ornate_joseon_gate(bm_gate, ccj[0], ccj[1], water_z + 2.3, w=14.0, d=10.5, h_base=3.4, yaw=0.4, wing_walls=False)
        lh = by_id.get(3194523380, {}).get("ctr", (767.9, 1351.3))
        lhz = safe_z(*lh)
        _add_prism(bm_hero, uv_hero, lh[0], lh[1], lhz - 2.0, 8, 5.2, 3.4, 24.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, lh[0], lh[1], lhz + 22.0, 8, 4.0, 3.8, 3.5, mat_i=M_AMBER)

    elif key == "kr-mokpo-yudal":
        # 1. Mokpo Marine Cable Car (3 stations + 11 real OSM pylons)
        p_ids = [12500566757, 12500566756, 12500566755, 12500566754, 12500566758, 12500566753]
        pylons_a = [by_id[nid]["ctr"] for nid in p_ids if nid in by_id]
        p_b_ids = [12500566759, 13944336048, 6996417238, 6996417239, 6996417242, 13944336047, 6996417244]
        pylons_b = [by_id[nid]["ctr"] for nid in p_b_ids if nid in by_id]
        st_bk = by_id.get(10147343040, {}).get("ctr", (2.3, 1605.3))
        st_yd = by_id.get(10147343039, {}).get("ctr", (450.8, 319.4))
        st_gh = by_id.get(10147343041, {}).get("ctr", (-848.2, -1176.9))

        d_a = (Vector(st_yd) - Vector(st_bk)).normalized()
        d_b = (Vector(st_gh) - Vector(st_yd)).normalized()
        ang_a, ang_b = math.atan2(d_a.y, d_a.x), math.atan2(d_b.y, d_b.x)
        z_bk, z_yd, z_gh = safe_z(*st_bk), safe_z(*st_yd), safe_z(*st_gh)
        p_bk, p_gh = Vector(st_bk) + d_a * 10.0, Vector(st_gh) - d_b * 10.0
        anch_bk = p_bk - d_a * 4.0

        nodes = [(anch_bk.x, anch_bk.y, z_bk + 11.0, False, 0.0, d_a)]
        for px, py in pylons_a:
            gz = safe_z(px, py)
            nodes.append((px, py, max(gz + 32.0, 96.0), True, gz, d_a))
        nodes.append((st_yd[0], st_yd[1], z_yd + 11.0, False, 0.0, d_a))
        for idx_p, (px, py) in enumerate(pylons_b):
            gz = safe_z(px, py)
            cz = 148.0 if (gz <= 2.5 or idx_p == len(pylons_b) - 1) else max(gz + 32.0, 128.0)
            nodes.append((px, py, cz, True, gz, d_b))
        nodes.append((p_gh.x + d_b.x * 4.0, p_gh.y + d_b.y * 4.0, z_gh + 11.0, False, 0.0, d_b))

        _build_cable_car_system(
            bm_hero, hero_mats,
            stations=[
                {"pos": st_bk, "portal": (p_bk.x, p_bk.y), "z": z_bk, "yaw": ang_a, "dir_sign": 1.0, "next_pt": (nodes[1][0], nodes[1][1], nodes[1][2])},
                {"pos": st_yd, "portal": (st_yd[0] - d_a.x * 8.0, st_yd[1] - d_a.y * 8.0), "z": z_yd, "yaw": 0.5 * (ang_a + ang_b), "dir_sign": -1.0, "next_pt": None},
                {"pos": st_gh, "portal": (p_gh.x, p_gh.y), "z": z_gh, "yaw": ang_b, "dir_sign": -1.0, "next_pt": (nodes[-2][0], nodes[-2][1], nodes[-2][2])},
            ],
            nodes=nodes, n_cabins=12
        )

        # 2. Curved Mokpo Cable-Stayed Bridge along actual 19-point highway polyline 1414211442!
        mb_pts = by_id.get(1414211442, {}).get("pts") or [
            (-1207.4, 893.8), (-1300.1, 482.4), (-1407.4, -3.0), (-1434.1, -314.1), (-1355.0, -712.0), (-1186.0, -1035.0)
        ]

        def mokpo_dz(px, py):
            if sample_bridge_z is not None:
                bz = sample_bridge_z(px, py)
                if bz is not None:
                    return bz
            return water_z + 10.5

        # Side edge stiffening girders continuously tracing actual curved bridge deck
        prev_l = prev_r = None
        for k_g in range(36):
            ug = k_g / 35.0
            pg, tg = _poly_arc_eval(mb_pts, ug)
            perp_g = Vector((-tg.y, tg.x))
            dz_g = mokpo_dz(pg.x, pg.y)
            gl = (pg.x + perp_g.x * 11.0, pg.y + perp_g.y * 11.0, dz_g + 0.4)
            gr = (pg.x - perp_g.x * 11.0, pg.y - perp_g.y * 11.0, dz_g + 0.4)
            if prev_l is not None:
                _add_strut(bm_hero, prev_l, gl, 0.55, M_MARBLE)
                _add_strut(bm_hero, prev_r, gr, 0.55, M_MARBLE)
            prev_l, prev_r = gl, gr

        # Twin crane-wing white diamond pylons centered straddling curved deck at u=0.34 and u=0.66
        for frac in (0.34, 0.66):
            pc, td = _poly_arc_eval(mb_pts, frac)
            mn_p = Vector((-td.y, td.x))
            m_dz = mokpo_dz(pc.x, pc.y)
            _add_oriented_box(bm_hero, pc.x, pc.y, water_z - 2.8, water_z + 2.5, math.atan2(td.y, td.x), 9.0, 14.0, M_GRANITE)
            for sg in (-1.0, 1.0):
                p_bot = (pc.x + mn_p.x * (sg * 13.5), pc.y + mn_p.y * (sg * 13.5), water_z + 2.0)
                p_mid = (pc.x + mn_p.x * (sg * 16.0), pc.y + mn_p.y * (sg * 16.0), m_dz + 44.0)
                p_top = (pc.x + mn_p.x * (sg * 2.8), pc.y + mn_p.y * (sg * 2.8), m_dz + 128.0)
                _add_strut(bm_hero, p_bot, p_mid, 2.2, M_MARBLE)
                _add_strut(bm_hero, p_mid, p_top, 1.8, M_MARBLE)
            _add_strut(bm_hero, (pc.x - mn_p.x * 3.5, pc.y - mn_p.y * 3.5, m_dz + 125.0), (pc.x + mn_p.x * 3.5, pc.y + mn_p.y * 3.5, m_dz + 125.0), 1.5, M_CYAN)
            _add_strut(bm_hero, (pc.x - mn_p.x * 13.5, pc.y - mn_p.y * 13.5, m_dz - 0.5), (pc.x + mn_p.x * 13.5, pc.y + mn_p.y * 13.5, m_dz - 0.5), 1.4, M_GRANITE)
            for k in range(1, 9):
                df = (k / 9.0) * 0.145
                for sg_dir in (-1.0, 1.0):
                    pa, ta = _poly_arc_eval(mb_pts, frac + sg_dir * df)
                    pa_perp = Vector((-ta.y, ta.x))
                    ad_z = mokpo_dz(pa.x, pa.y) + 0.4
                    for sg in (-1.0, 1.0):
                        _add_strut(
                            bm_hero,
                            (pa.x + pa_perp.x * (sg * 11.0), pa.y + pa_perp.y * (sg * 11.0), ad_z),
                            (pc.x + mn_p.x * (sg * 4.5), pc.y + mn_p.y * (sg * 4.5), m_dz + 72.0 + k * 6.0),
                            0.26, M_CYAN
                        )

        # 3. Gohado Panokseon Deck (1203890632), Modern History Museum (1108915085), Yi Sun-sin Statue (2578986159)
        gh_d = by_id.get(1203890632, {}).get("ctr", (-985.3, -786.6))
        ghz = safe_z(*gh_d)
        _bm_box(bm_hero, gh_d[0], gh_d[1], ghz - 2.0, 26.0, 12.0, 4.5, M_GRANITE)
        _bm_box(bm_hero, gh_d[0], gh_d[1], ghz + 2.5, 22.0, 9.5, 5.5, M_WOOD)
        _bm_box(bm_hero, gh_d[0], gh_d[1], ghz + 8.0, 24.0, 11.0, 2.2, M_KAWARA)

        mh = by_id.get(1108915085, {}).get("ctr", (1105.7, 280.0))
        mhz = safe_z(*mh)
        _bm_box(bm_hero, mh[0], mh[1], mhz - 1.5, 26.0, 18.0, 12.5, M_BRICK)
        _bm_box(bm_hero, mh[0], mh[1] - 9.5, mhz - 1.0, 10.0, 4.5, 8.5, M_MARBLE)
        _add_local_frustum(bm_hero, uv_hero, mh[0], mh[1], mhz + 11.0, 0.0, 0.0, 0.0, 0.0, 27.5, 19.5, 18.0, 8.0, 5.5, M_KAWARA)

        ys = by_id.get(2578986159, {}).get("ctr", (607.9, 298.2))
        ysz = safe_z(*ys)
        bm_add_cyl(bm_hero, ys[0], ys[1], ysz - 1.0, 3.8, 2.8, 6.5, segs=8, mat_idx=M_GRANITE)
        bm_add_cyl(bm_hero, ys[0], ys[1], ysz + 5.5, 1.4, 1.0, 5.5, segs=8, mat_idx=M_WOOD)

    elif key == "kr-incheon-wolmi":
        # 1. Wolmi Theme Park Ferris Wheel & Hyperdrop (307542459) + Wolmi Mt Glass Tower (1258512698)
        wt = by_id.get(307542459, {}).get("ctr", (-1150.1, -343.5))
        wtz = safe_z(*wt)
        _build_ferris_wheel(bm_hero, hero_mats, wt[0] + 15.0, wt[1] - 10.0, wtz, radius=26.0, hub_h=30.0, wheel_yaw=math.radians(15.0))
        _add_prism(bm_hero, uv_hero, wt[0] - 42.0, wt[1] + 22.0, wtz - 1.0, 6, 3.8, 2.8, 62.0, mat_i=M_STEEL)
        _add_prism(bm_hero, uv_hero, wt[0] - 42.0, wt[1] + 22.0, wtz + 45.0, 8, 7.5, 7.5, 3.2, mat_i=M_BEACON)

        wo = by_id.get(1258512698, {}).get("ctr", (-369.9, -544.9))
        woz = safe_z(*wo)
        _add_prism(bm_hero, uv_hero, wo[0], wo[1], woz - 2.0, 10, 8.5, 4.5, 38.0, mat_i=M_STEEL)
        _add_prism(bm_hero, uv_hero, wo[0], wo[1], woz + 36.0, 12, 13.5, 15.0, 8.5, mat_i=M_GLASS)
        _add_prism(bm_hero, uv_hero, wo[0], wo[1], woz + 44.5, 10, 7.5, 2.0, 9.0, mat_i=M_CYAN)

        wlh = by_id.get(3127568990, {}).get("ctr", (-1290.8, -621.5))
        wlz = safe_z(*wlh)
        _add_prism(bm_hero, uv_hero, wlh[0], wlh[1], wlz - 1.0, 8, 4.2, 2.8, 21.0, mat_i=M_VERMILION)
        _add_prism(bm_hero, uv_hero, wlh[0], wlh[1], wlz + 20.0, 8, 3.2, 3.2, 2.5, mat_i=M_AMBER)

        # 2. Chinatown 3 Signature Paifang Arches
        for gx, gy, gyaw in ((774.2, -12.6, 0.72), (884.9, 112.0, -0.68), (900.8, 139.2, 0.05)):
            _build_paifang_gate(bm_hero, gx, gy, safe_z(gx, gy), yaw=gyaw)

        # 3. Elevated Wolmi Sea Train Monorail (way 513111177)
        if 513111177 in by_id:
            mr_pts = resample_polyline_2d(by_id[513111177]["pts"], 24.0)
            mr_xyz = [(px, py, max(water_z + 8.5, safe_z(px, py) + 6.8)) for px, py in mr_pts]
            for i in range(len(mr_xyz) - 1):
                _add_strut(bm_hero, mr_xyz[i], mr_xyz[i + 1], 0.85, M_STEEL)
                if i % 2 == 0 and mr_xyz[i][2] > water_z + 4.0:
                    p_g = safe_z(mr_xyz[i][0], mr_xyz[i][1])
                    _add_strut(bm_hero, (mr_xyz[i][0], mr_xyz[i][1], p_g - 1.5), mr_xyz[i], 0.65, M_GRANITE)

        # 4. Opening Port Red-Brick Jemulpo Club (1541064695), Hongyemun Granite Gate (4934824124), MacArthur (928023057)
        jc = by_id.get(1541064695, {}).get("ctr", (1151.9, 17.2))
        jcz = safe_z(*jc)
        _bm_box(bm_hero, jc[0], jc[1], jcz - 1.5, 24.0, 16.0, 10.5, M_BRICK)
        _add_local_frustum(bm_hero, uv_hero, jc[0], jc[1], jcz + 9.0, 0.0, 0.0, 0.0, 0.0, 25.0, 17.0, 15.0, 7.0, 4.5, M_KAWARA)
        mc = by_id.get(928023057, {}).get("ctr", (1233.3, 31.1))
        mcz = safe_z(*mc)
        bm_add_cyl(bm_hero, mc[0], mc[1], mcz - 1.0, 4.2, 3.0, 6.0, segs=8, mat_idx=M_GRANITE)
        bm_add_cyl(bm_hero, mc[0], mc[1], mcz + 5.0, 1.3, 0.9, 4.8, segs=8, mat_idx=M_WOOD)
        hm = by_id.get(4934824124, {}).get("ctr", (1478.8, 28.7))
        hmz = safe_z(*hm)
        _bm_box(bm_hero, hm[0], hm[1], hmz - 2.0, 16.0, 12.0, 9.5, M_STONE)

    elif key == "kr-jeju-city":
        # 1. Yongduam Dragon-Head Basalt Crag (dark volcanic rock M_KAWARA/M_STONE!) & Yongyeon Bridge (way 75636696)
        yd = by_id.get(538148519, {}).get("ctr", (-1254.1, 170.9))
        for dx, dy, rb, rt, hh, mat_r in (
            (-6.0, -4.0, 14.5, 10.0, 9.5, M_KAWARA),
            (0.0, 2.0, 9.5, 5.2, 14.2, M_KAWARA),
            (6.0, 9.0, 5.2, 2.3, 17.5, M_STONE),
        ):
            _add_prism(bm_hero, uv_hero, yd[0] + dx, yd[1] + dy, water_z - 2.8, 7, rb, rt, hh, mat_i=mat_r, rot=dx * 0.2)

        yy_p = by_id[75636696]["pts"] if 75636696 in by_id else [(-1013.2, 39.0), (-1050.2, 45.0)]
        y0, y1 = Vector(yy_p[0]), Vector(yy_p[-1])
        ydir = (y1 - y0).normalized()
        yperp = Vector((-ydir.y, ydir.x))
        ymid = y0.lerp(y1, 0.5)
        yw = max(36.0, (y1 - y0).length)
        _add_oriented_box(bm_hero, ymid.x, ymid.y, water_z + 6.5, water_z + 7.6, math.atan2(ydir.y, ydir.x), yw * 0.5, 1.8, M_WOOD)
        for ep in (y0, y1):
            for sg in (-1.0, 1.0):
                tx_y, ty_y = ep.x + yperp.x * (sg * 2.2), ep.y + yperp.y * (sg * 2.2)
                _add_strut(bm_hero, (tx_y, ty_y, water_z - 1.0), (tx_y, ty_y, water_z + 15.5), 0.55, M_STEEL)
        for sg in (-1.0, 1.0):
            _add_strut(bm_hero, (y0.x + yperp.x * (sg * 2.2), y0.y + yperp.y * (sg * 2.2), water_z + 15.5), (y1.x + yperp.x * (sg * 2.2), y1.y + yperp.y * (sg * 2.2), water_z + 15.5), 0.22, M_AMBER)

        # 2. Gwandekjeong (288746175) & Jeju Mokgwana Historic Compound (1537196430)
        gd = by_id.get(288746175, {}).get("ctr", (-371.9, -128.0))
        gdz = safe_z(*gd)
        _bm_box(bm_hero, gd[0], gd[1], gdz - 1.5, 24.0, 16.0, 3.0, M_GRANITE)
        add_ornate_joseon_gate(bm_gate, gd[0], gd[1], gdz + 1.5, w=20.0, d=11.0, h_base=4.2, yaw=0.05, wing_walls=False)
        mg = by_id.get(1537196430, {}).get("ctr", (-322.7, -67.7))
        mgz = safe_z(*mg)
        _bm_box(bm_hero, mg[0], mg[1], mgz - 1.5, 42.0, 36.0, 2.2, M_STONE)
        add_ornate_joseon_gate(bm_gate, mg[0], mg[1], mgz + 0.7, w=24.0, d=12.0, h_base=4.5, yaw=0.05, wing_walls=True)

        # 3. Tapdong Beach Sail Amphitheater (way 372359471)
        td = by_id.get(372359471, {}).get("ctr", (-118.7, 380.0))
        tdz = safe_z(*td)
        _add_oriented_box(bm_hero, td[0], td[1], tdz - 2.0, tdz + 1.8, 0.1, 22.0, 15.0, M_GRANITE)
        _build_arch_bridge(bm_hero, [(td[0] - 18.0, td[1] + 2.0), (td[0] + 18.0, td[1] - 2.0)], arch_h=13.5, arch_mat_i=M_MARBLE, fallback_deck_z=tdz + 1.8, half_w=4.5, rad_arch=0.95, n_hangers=5, pier_depth=tdz - 2.0)

        # 4. Chilseong-ro & Dongmun Market Glass Street Arcade Canopy
        for cs_id in (1570765195, 1532073546, 1532190273):
            if cs_id in by_id:
                c_pts = by_id[cs_id]["pts"]
                for i in range(len(c_pts) - 1):
                    p_a, p_b = c_pts[i], c_pts[i + 1]
                    ang_c = math.atan2(p_b[1] - p_a[1], p_b[0] - p_a[0])
                    ln_c = math.hypot(p_b[0] - p_a[0], p_b[1] - p_a[1])
                    if ln_c < 4.0:
                        continue
                    mx_c, my_c = 0.5 * (p_a[0] + p_b[0]), 0.5 * (p_a[1] + p_b[1])
                    mz_c = safe_z(mx_c, my_c)
                    _add_oriented_box(bm_hero, mx_c, my_c, mz_c + 6.8, mz_c + 7.4, ang_c, ln_c * 0.5, 3.2, M_GLASS)
                    _add_oriented_box(bm_hero, mx_c, my_c, mz_c + 7.3, mz_c + 7.6, ang_c, ln_c * 0.5, 0.4, M_CYAN)
