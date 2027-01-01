"""High-craft Blender hero monuments for Korea Wave 2 cities (kr2):
  1. kr-gunsan-modern       : Jinpo Maritime Theme Park Warships, 1908 Old Gunsan Customs House, Hirotsu Mansion, Chowon Photo Studio & Dongguksa, Gyeongam-dong Railroad Village track & cottages
  2. kr-geoje-bridge        : Geoga Bridge Twin Cable-Stayed Spans (3-pylon + 2-pylon Diamond Towers) & Jeodo Bridge + Immersed Tunnel Portal Island + Jangmok Maemiseong Sea Fortress
  3. kr-danyang-dodamsambong: Dodamsambong Three Limestone Peaks + Sambongjeong Pavilion, Seokmun Natural Stone Arch, Mancheonha Cantilever Spiral Skywalk & Twin Sangjin Bridge
  4. kr-suncheon-bay        : Bonghwa Spiral Terrace Hill & Lake Garden, Dream Bridge Enclosed Mosaic Gallery, Suncheonman Eco Wetland Center, Conservatory Dome & Wood Boardwalks
  5. kr-ulleung-dodong      : Dokdo Observatory Aerial Cable Car, Haengnam Coastal Timber Walk & White Lighthouse, Dodong Ferry Quay, Jeodong Chotdaebawi Basalt Pinnacle & Breakwater Beacons
"""

from __future__ import annotations

import math
import bmesh
from mathutils import Vector

from joseon_gates import add_ornate_joseon_gate
from japan_arch_lib import _add_local_frustum
from build_kr_expansion import bm_add_cyl
from seoul_arch_lib import _bm_box, add_railway_track

from kr1_heroes import (
    M_GRANITE, M_STONE, M_PLASTER, M_VERMILION, M_WOOD,
    M_KAWARA, M_COPPER, M_GOLD, M_BRICK, M_GLASS,
    M_STEEL, M_CYAN, M_AMBER, M_RED_GLOW, M_MARBLE, M_BEACON,
    _add_strut, _add_oriented_box, _add_prism, _osm_index,
    _poly_arc_eval, _build_cable_car_system, _build_arch_bridge,
)


def _build_diamond_pylon_bridge(
    bm_hero, pts2d_list, pylon_fracs, pylon_h, wz, sample_bridge_z=None,
    fallback_deck_z=11.0, half_w=11.0, tower_mat=M_MARBLE, cable_mat=M_CYAN,
):
    """Build Geoga-style curved/diamond white cable-stayed pylons + side girders + symmetric stay fans snapped to exact bridge deck z."""
    if len(pts2d_list) < 2:
        return

    def dz_at(px, py):
        if sample_bridge_z is not None:
            bz = sample_bridge_z(px, py)
            if bz is not None:
                return bz
        return wz + fallback_deck_z

    prev_l = prev_r = None
    for k_g in range(36):
        ug = k_g / 35.0
        pg, tg = _poly_arc_eval(pts2d_list, ug)
        perp_g = Vector((-tg.y, tg.x))
        dz_g = dz_at(pg.x, pg.y)
        gl = (pg.x + perp_g.x * half_w, pg.y + perp_g.y * half_w, dz_g + 0.4)
        gr = (pg.x - perp_g.x * half_w, pg.y - perp_g.y * half_w, dz_g + 0.4)
        if prev_l is not None:
            _add_strut(bm_hero, prev_l, gl, 0.55, tower_mat)
            _add_strut(bm_hero, prev_r, gr, 0.55, tower_mat)
        prev_l, prev_r = gl, gr

    for frac in pylon_fracs:
        pc, td = _poly_arc_eval(pts2d_list, frac)
        mn_p = Vector((-td.y, td.x))
        m_dz = dz_at(pc.x, pc.y)
        _add_oriented_box(bm_hero, pc.x, pc.y, wz - 2.8, wz + 2.8, math.atan2(td.y, td.x), 9.5, half_w + 3.5, M_GRANITE)
        for sg in (-1.0, 1.0):
            p_bot = (pc.x + mn_p.x * (sg * (half_w + 2.5)), pc.y + mn_p.y * (sg * (half_w + 2.5)), wz + 2.2)
            p_waist = (pc.x + mn_p.x * (sg * (half_w + 4.0)), pc.y + mn_p.y * (sg * (half_w + 4.0)), m_dz + pylon_h * 0.34)
            p_top = (pc.x + mn_p.x * (sg * 2.4), pc.y + mn_p.y * (sg * 2.4), m_dz + pylon_h)
            _add_strut(bm_hero, p_bot, p_waist, 2.3, tower_mat)
            _add_strut(bm_hero, p_waist, p_top, 1.85, tower_mat)
        _add_strut(bm_hero, (pc.x - mn_p.x * 3.0, pc.y - mn_p.y * 3.0, m_dz + pylon_h - 3.0), (pc.x + mn_p.x * 3.0, pc.y + mn_p.y * 3.0, m_dz + pylon_h - 3.0), 1.5, M_CYAN)
        _add_strut(bm_hero, (pc.x - mn_p.x * (half_w + 2.5), pc.y - mn_p.y * (half_w + 2.5), m_dz - 0.5), (pc.x + mn_p.x * (half_w + 2.5), pc.y + mn_p.y * (half_w + 2.5), m_dz - 0.5), 1.4, M_GRANITE)
        n_c = 8
        span_d = 0.135 if len(pylon_fracs) >= 3 else 0.19
        for k in range(1, n_c + 1):
            df = (k / float(n_c)) * span_d
            for sg_dir in (-1.0, 1.0):
                uf = max(0.02, min(0.98, frac + sg_dir * df))
                pa, ta = _poly_arc_eval(pts2d_list, uf)
                pa_perp = Vector((-ta.y, ta.x))
                ad_z = dz_at(pa.x, pa.y) + 0.4
                anch_z = m_dz + pylon_h * (0.56 + 0.36 * (k / float(n_c)))
                for sg in (-1.0, 1.0):
                    _add_strut(
                        bm_hero,
                        (pa.x + pa_perp.x * (sg * half_w), pa.y + pa_perp.y * (sg * half_w), ad_z),
                        (pc.x + mn_p.x * (sg * 3.6), pc.y + mn_p.y * (sg * 3.6), anch_z),
                        0.26, cable_mat,
                    )


def build_kr2_heroes(
    key, osm_elements, latlon_to_xy, bm_hero, uv_hero, bm_gate, bm_rails,
    safe_z, sample_elev, water_z, local_water_z_fn, hero_mats, rail_mats, sample_bridge_z=None,
):
    by_id = _osm_index(osm_elements, latlon_to_xy)

    if key == "kr-gunsan-modern":
        # 1. Jinpo Maritime Theme Park: Wibongham LST & Corvette docked in open river off Jinpo quay (y~595..610 is open water)
        jp = by_id.get(649561089, {}).get("ctr", (-373.8, 402.2))
        for idx_s, (sx, sy, hl, hw, yaw) in enumerate((
            (jp[0] + 40.0, 605.0, 34.0, 6.2, math.radians(-14.0)),
            (jp[0] - 42.0, 616.0, 22.0, 4.2, math.radians(-14.0)),
        )):
            _add_oriented_box(bm_hero, sx, sy, water_z - 0.6, water_z + 3.2, yaw, hl, hw, M_STEEL)
            _add_oriented_box(bm_hero, sx - math.cos(yaw) * (hl * 0.45), sy - math.sin(yaw) * (hl * 0.45), water_z + 3.2, water_z + 8.5, yaw, hl * 0.28, hw * 0.72, M_MARBLE)
            _add_strut(bm_hero, (sx, sy, water_z + 3.2), (sx, sy, water_z + 15.0), 0.35, M_KAWARA)
        _add_oriented_box(bm_hero, jp[0] + 10.0, 540.0, water_z - 1.5, water_z + 2.2, math.radians(-14.0), 56.0, 14.0, M_GRANITE)

        # 2. 1908 Old Gunsan Customs House (264395513 (-793.5, 584.8)) — Belgian Neo-Gothic Red Brick + Copper Dome
        ch = by_id.get(264395513, {}).get("ctr", (-793.5, 584.8))
        chz = safe_z(*ch)
        _bm_box(bm_hero, ch[0], ch[1], chz - 1.5, 28.0, 18.0, 10.5, M_BRICK)
        _bm_box(bm_hero, ch[0], ch[1], chz + 2.5, 28.6, 18.6, 1.4, M_GRANITE)
        _add_local_frustum(bm_hero, uv_hero, ch[0], ch[1], chz + 9.0, 0.0, 0.0, 0.0, 0.0, 29.0, 19.0, 18.0, 8.0, 5.2, M_KAWARA)
        _add_prism(bm_hero, uv_hero, ch[0], ch[1], chz + 9.5, 8, 3.6, 3.0, 7.5, mat_i=M_BRICK)
        _add_prism(bm_hero, uv_hero, ch[0], ch[1], chz + 17.0, 8, 3.8, 0.4, 6.0, mat_i=M_COPPER)

        # 3. Sinheung-dong Hirotsu House (463186841), Chowon Photo (1584401505), Dongguksa Temple (1230062430)
        hr = by_id.get(463186841, {}).get("ctr", (-1251.8, 4.0))
        hrz = safe_z(*hr)
        _bm_box(bm_hero, hr[0], hr[1], hrz - 1.0, 22.0, 16.0, 7.5, M_WOOD)
        _add_local_frustum(bm_hero, uv_hero, hr[0], hr[1], hrz + 6.5, 0.0, 0.0, 0.0, 0.0, 24.0, 18.0, 14.0, 7.0, 4.2, M_KAWARA)
        cw = by_id.get(1584401505, {}).get("ctr", (-1061.1, 173.3))
        cwz = safe_z(*cw)
        _bm_box(bm_hero, cw[0], cw[1], cwz - 0.8, 12.0, 10.0, 6.0, M_PLASTER)
        _bm_box(bm_hero, cw[0], cw[1], cwz + 1.2, 5.5, 2.2, 2.2, M_CYAN)
        dg = by_id.get(1230062430, {}).get("ctr", (-1142.4, -370.9))
        dgz = safe_z(*dg)
        add_ornate_joseon_gate(bm_gate, dg[0], dg[1], dgz, w=20.0, d=12.0, h_base=4.5, yaw=math.radians(15.0), wing_walls=False)

        # 4. Gyeongam-dong Railroad Village (node 4761899932 (1384.2, -535.4)) — E-W narrow-gauge track just N of Gyeongchon 4-gil + colorful cottages & vintage train
        ga = by_id.get(4761899932, {}).get("ctr", (1384.2, -535.4))
        ga_ang = math.radians(-1.5)
        ux_g, uy_g = math.cos(ga_ang), math.sin(ga_ang)
        nx_g, ny_g = -uy_g, ux_g
        track_pts = [(ga[0] + ux_g * s, ga[1] + uy_g * s, safe_z(ga[0] + ux_g * s, ga[1] + uy_g * s) + 0.35) for s in range(-165, 166, 15)]
        add_railway_track(bm_rails, track_pts)
        # Vintage pastel steam/diesel locomotive + passenger coach parked on the alley track
        for t_off, t_len, t_mat in ((-14.0, 7.5, M_VERMILION), (4.0, 9.0, M_CYAN)):
            tx_t = ga[0] + ux_g * t_off
            ty_t = ga[1] + uy_g * t_off
            tz_t = safe_z(tx_t, ty_t) + 0.5
            _add_oriented_box(bm_hero, tx_t, ty_t, tz_t, tz_t + 3.4, ga_ang, t_len, 1.5, t_mat)
            _add_oriented_box(bm_hero, tx_t, ty_t, tz_t + 3.4, tz_t + 4.1, ga_ang, t_len * 0.95, 1.55, M_MARBLE)
        for s_k in range(-150, 151, 22):
            for sg_c in (-1.0, 1.0):
                cx_c = ga[0] + ux_g * s_k + nx_g * (sg_c * 7.8)
                cy_c = ga[1] + uy_g * s_k + ny_g * (sg_c * 7.8)
                cz_c = safe_z(cx_c, cy_c)
                c_mat = (M_AMBER, M_BRICK, M_PLASTER, M_CYAN, M_VERMILION)[abs(s_k // 22) % 5]
                _add_oriented_box(bm_hero, cx_c, cy_c, cz_c - 1.0, cz_c + 5.2, ga_ang, 8.2, 3.5, c_mat)
                _add_oriented_box(bm_hero, cx_c, cy_c, cz_c + 5.2, cz_c + 6.3, ga_ang, 8.6, 3.8, M_KAWARA)

    elif key == "kr-geoje-bridge":
        # 1. Geoga Bridge Main 3-Pylon Cable-Stayed Span (west, ways 31610467 + 31610520)
        p_w0 = (-528.0, 2740.0)
        p_w1 = (158.0, 2760.0)
        p_w2 = (688.0, 2728.0)
        if 31610467 in by_id and 31610520 in by_id:
            west_pts = by_id[31610467]["pts"] + by_id[31610520]["pts"][::-1]
        else:
            west_pts = [p_w0, p_w1, p_w2]
        _build_diamond_pylon_bridge(
            bm_hero, west_pts, pylon_fracs=(0.24, 0.50, 0.76), pylon_h=98.0,
            wz=water_z, sample_bridge_z=sample_bridge_z, fallback_deck_z=11.0, half_w=10.5
        )

        # 2. Geoga Bridge East 2-Pylon High Span + Jungjukdo Immersed Tunnel Portal (way 1448161308 / ways 31610517..1456608855)
        east_pts = [
            by_id[31610517]["pts"][0] if 31610517 in by_id else (1381.0, 2613.0),
            (1710.0, 2557.0),
            (2083.0, 2498.0),
            (2454.0, 2433.0),
            by_id[1456608856]["pts"][-1] if 1456608856 in by_id else (2623.0, 2404.0),
        ]
        _build_diamond_pylon_bridge(
            bm_hero, east_pts, pylon_fracs=(0.35, 0.68), pylon_h=142.0,
            wz=water_z, sample_bridge_z=sample_bridge_z, fallback_deck_z=12.5, half_w=11.0
        )
        # Jungjukdo Immersed Tunnel portal ventilation complex at East landing
        tun_x, tun_y = east_pts[-1]
        _bm_box(bm_hero, tun_x + 42.0, tun_y - 8.0, water_z - 2.0, 48.0, 32.0, 12.0, M_GRANITE)
        _bm_box(bm_hero, tun_x + 45.0, tun_y - 8.0, water_z + 10.0, 24.0, 18.0, 7.0, M_STEEL)

        # 3. Maemiseong Seaside Granite Fortress (node 5106739484 (-2300.3, -2736.1))
        mm = by_id.get(5106739484, {}).get("ctr", (-2300.3, -2736.1))
        mmz = safe_z(*mm)
        for dx, dy, lx, ly, hh, yaw_m in (
            (0.0, 0.0, 28.0, 18.0, 11.5, 0.35),
            (-16.0, 10.0, 14.0, 12.0, 15.0, 0.25),
            (18.0, -8.0, 14.0, 10.0, 13.5, 0.45),
        ):
            _add_oriented_box(bm_hero, mm[0] + dx, mm[1] + dy, max(-2.8, mmz - 3.5), mmz + hh, yaw_m, lx * 0.5, ly * 0.5, M_STONE)
            _add_oriented_box(bm_hero, mm[0] + dx, mm[1] + dy, mmz + hh, mmz + hh + 1.4, yaw_m, lx * 0.52, ly * 0.52, M_GRANITE)
        # Warm courtyard beacon lamps
        _bm_box(bm_hero, mm[0] - 8.0, mm[1] + 4.0, mmz + 15.5, 3.0, 3.0, 1.8, M_AMBER)

    elif key == "kr-danyang-dodamsambong":
        # 1. Dodamsambong Three Karst Limestone Spires & Sambongjeong Pavilion (node 6216146531 (-682.3, 1123.1))
        dd = by_id.get(6216146531, {}).get("ctr", (-682.3, 1123.1))
        dwz = local_water_z_fn(*dd)
        # Central Janggunbong (22m), Flanking Cheobong (16m) & Chupong (14m) limestone peaks emerging directly from river
        _add_prism(bm_hero, uv_hero, dd[0], dd[1], dwz - 2.5, 8, 13.5, 7.5, 22.5, mat_i=M_STONE, rot=0.2)
        add_ornate_joseon_gate(bm_gate, dd[0], dd[1], dwz + 19.5, w=9.5, d=9.5, h_base=3.2, yaw=0.4, wing_walls=False)
        _add_prism(bm_hero, uv_hero, dd[0] - 24.0, dd[1] - 12.0, dwz - 2.5, 7, 10.5, 4.2, 16.5, mat_i=M_STONE, rot=0.7)
        _add_prism(bm_hero, uv_hero, dd[0] + 22.0, dd[1] + 10.0, dwz - 2.5, 7, 9.5, 3.6, 14.5, mat_i=M_KAWARA, rot=1.2)

        # 2. Seokmun Natural Stone Cliff Archway (node 4857542721 (-711.0, 1514.5))
        sm = by_id.get(4857542721, {}).get("ctr", (-711.0, 1514.5))
        smz = safe_z(*sm)
        _add_prism(bm_hero, uv_hero, sm[0] - 14.0, sm[1], smz - 4.0, 7, 8.5, 5.5, 26.0, mat_i=M_STONE)
        _add_prism(bm_hero, uv_hero, sm[0] + 14.0, sm[1], smz - 4.0, 7, 8.5, 5.5, 26.0, mat_i=M_STONE)
        _bm_box(bm_hero, sm[0], sm[1], smz + 18.0, 36.0, 12.0, 6.5, M_STONE)

        # 3. Mancheonha Cantilever Spiral Steel Skywalk Tower (way 1208474995 (-1046.7, -1063.1))
        mc = by_id.get(1208474995, {}).get("ctr", (-1046.7, -1063.1))
        mcz = safe_z(*mc)
        _bm_box(bm_hero, mc[0], mc[1], mcz - 3.0, 26.0, 26.0, 4.5, M_GRANITE)
        # Spiral gold-amber & steel outer helical ramp rings + cantilevered sky deck pointing over river (-y/+x)
        for k_s in range(5):
            rz = mcz + 2.0 + k_s * 6.5
            r_out = 14.5 - k_s * 0.7
            _add_prism(bm_hero, uv_hero, mc[0], mc[1], rz, 16, r_out, r_out, 1.4, mat_i=M_AMBER if k_s % 2 == 0 else M_STEEL, rot=k_s * 0.25)
        _add_prism(bm_hero, uv_hero, mc[0], mc[1], mcz + 1.5, 10, 6.5, 5.8, 33.0, mat_i=M_STEEL)
        # Horseshoe skywalk deck cantilevers toward Namhan River Gorge
        _add_oriented_box(bm_hero, mc[0] + 14.0, mc[1] - 6.0, mcz + 33.0, mcz + 34.8, -0.4, 18.0, 5.5, M_GLASS)
        _add_oriented_box(bm_hero, mc[0] + 14.0, mc[1] - 6.0, mcz + 34.5, mcz + 35.1, -0.4, 18.2, 5.8, M_CYAN)

        # 4. Sangjin Dual Cable/Arch Bridge (midpoint of ways 54676497 + 54676502 crossing Namhan River (-565, -1035))
        sj_a = by_id[54676497]["pts"] if 54676497 in by_id else [(-603.0, -830.0), (-542.0, -1244.0)]
        sj_b = by_id[54676502]["pts"][::-1] if 54676502 in by_id else [(-582.0, -840.0), (-524.0, -1244.0)]
        sj_pts = [
            (0.5 * (sj_a[0][0] + sj_b[0][0]), 0.5 * (sj_a[0][1] + sj_b[0][1])),
            (0.5 * (sj_a[-1][0] + sj_b[-1][0]), 0.5 * (sj_a[-1][1] + sj_b[-1][1])),
        ]
        swz = local_water_z_fn(-565.0, -1035.0)
        _build_arch_bridge(
            bm_hero, sj_pts, arch_h=28.0, arch_mat_i=M_VERMILION,
            sample_bridge_z=sample_bridge_z, fallback_deck_z=swz + 8.5, half_w=14.5, rad_arch=1.35, n_hangers=11, pier_depth=swz - 2.8,
        )

    elif key == "kr-suncheon-bay":
        # 1. Bonghwa Hill Spiral Terrace (node 4774137626 (-296.4, 22.2)) & Lake Garden Amphitheater (-398, -177)
        bh = by_id.get(4774137626, {}).get("ctr", (-296.4, 22.2))
        bhz = safe_z(*bh)
        for k_t, (rad_t, ht_t, mat_t) in enumerate((
            (38.0, 5.5, M_COPPER), (30.0, 4.5, M_GRANITE), (23.0, 4.2, M_COPPER),
            (16.0, 4.0, M_GRANITE), (10.0, 4.0, M_COPPER), (4.5, 3.0, M_PLASTER),
        )):
            _add_prism(bm_hero, uv_hero, bh[0], bh[1], bhz - 1.5 + k_t * 3.8, 18, rad_t, rad_t * 0.78, ht_t, mat_i=mat_t, rot=k_t * 0.4)

        lg = by_id.get(4948829224, {}).get("ctr", (-388.7, -154.5))
        lgz = safe_z(*lg)
        _add_prism(bm_hero, uv_hero, lg[0], lg[1], water_z - 0.5, 16, 18.0, 14.0, max(3.5, lgz - water_z + 2.5), mat_i=M_GRANITE)
        _add_prism(bm_hero, uv_hero, lg[0], lg[1], lgz + 2.0, 14, 10.0, 7.5, 3.2, mat_i=M_WOOD)

        # 2. Bridge of Dreams Enclosed Mosaic Gallery (way 484873420 (330,-62) -> (170,-120))
        bd_pts = by_id[484873420]["pts"] if 484873420 in by_id else [(330.0, -62.0), (170.0, -120.0)]
        b0, b1 = Vector(bd_pts[0]), Vector(bd_pts[-1])
        bmid = b0.lerp(b1, 0.5)
        b_dz = (sample_bridge_z(bmid.x, bmid.y) if sample_bridge_z else None) or (water_z + 7.2)
        b_ang = math.atan2(b1.y - b0.y, b1.x - b0.x)
        b_hl = max(35.0, (b1 - b0).length * 0.5)
        _add_oriented_box(bm_hero, bmid.x, bmid.y, b_dz, b_dz + 6.2, b_ang, b_hl, 4.4, M_AMBER)
        _add_oriented_box(bm_hero, bmid.x, bmid.y, b_dz + 6.2, b_dz + 7.2, b_ang, b_hl + 1.0, 5.0, M_CYAN)

        # 3. Suncheonman Eco Wetland Center (558654050 (-43, 51)) & Botanical Conservatory Dome (1225014598 (1044, 36))
        ec = by_id.get(558654050, {}).get("ctr", (-42.8, 51.4))
        ecz = safe_z(*ec)
        _add_prism(bm_hero, uv_hero, ec[0], ec[1], ecz - 1.5, 14, 34.0, 26.0, 11.5, mat_i=M_GLASS)
        _add_prism(bm_hero, uv_hero, ec[0], ec[1], ecz + 10.0, 14, 27.0, 16.0, 5.5, mat_i=M_COPPER)

        bot = by_id.get(1225014598, {}).get("ctr", (1043.8, 35.9))
        botz = safe_z(*bot)
        _add_prism(bm_hero, uv_hero, bot[0], bot[1], botz - 1.5, 16, 36.0, 24.0, 14.0, mat_i=M_GLASS)
        _add_prism(bm_hero, uv_hero, bot[0], bot[1], botz + 12.5, 16, 24.0, 6.0, 6.5, mat_i=M_STEEL)

    elif key == "kr-ulleung-dodong":
        # 1. Dokdo Observatory Aerial Cable Car (way 467677016 (-809,-621) Yaksu -> (-489,-944) Manghyangbong)
        c_pts = by_id[467677016]["pts"] if 467677016 in by_id else [(-809.0, -621.0), (-489.0, -944.0)]
        st_lo, st_hi = c_pts[0], c_pts[-1]
        if safe_z(*st_lo) > safe_z(*st_hi):
            st_lo, st_hi = st_hi, st_lo
        d2 = (Vector(st_hi) - Vector(st_lo)).normalized()
        ang_tc = math.atan2(d2.y, d2.x)
        z_lo, z_hi = safe_z(*st_lo), safe_z(*st_hi)
        p_lo, p_hi = Vector(st_lo) + d2 * 10.0, Vector(st_hi) - d2 * 10.0
        anch_lo, anch_hi = p_lo - d2 * 4.0, p_hi + d2 * 4.0
        m1 = Vector(st_lo).lerp(Vector(st_hi), 0.5)
        gz_m1 = safe_z(*m1)
        nodes = [
            (anch_lo.x, anch_lo.y, z_lo + 11.0, False, 0.0, d2),
            (m1.x, m1.y, max(gz_m1 + 28.0, 0.5 * (z_lo + z_hi) + 22.0), True, gz_m1, d2),
            (anch_hi.x, anch_hi.y, z_hi + 11.0, False, 0.0, d2),
        ]
        _build_cable_car_system(
            bm_hero, hero_mats,
            stations=[
                {"pos": st_lo, "portal": (p_lo.x, p_lo.y), "z": z_lo, "yaw": ang_tc, "dir_sign": 1.0, "next_pt": (m1.x, m1.y, nodes[1][2])},
                {"pos": st_hi, "portal": (p_hi.x, p_hi.y), "z": z_hi, "yaw": ang_tc, "dir_sign": -1.0, "next_pt": (m1.x, m1.y, nodes[1][2])},
            ],
            nodes=nodes, n_cabins=6
        )

        # 2. Haengnam Lighthouse (node 444671209 (877.1, -163.6)) & Haengnam Sea Cliff Coastal Timber Boardwalk
        hl = by_id.get(444671209, {}).get("ctr", (877.1, -163.6))
        hlz = safe_z(*hl)
        _add_prism(bm_hero, uv_hero, hl[0], hl[1], hlz - 2.0, 12, 7.2, 6.4, 2.2, mat_i=M_STONE)
        _add_prism(bm_hero, uv_hero, hl[0], hl[1], hlz + 0.2, 10, 4.8, 3.0, 20.5, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, hl[0], hl[1], hlz + 20.7, 10, 3.8, 3.6, 3.2, mat_i=M_AMBER)
        _add_prism(bm_hero, uv_hero, hl[0], hl[1], hlz + 23.9, 10, 3.4, 0.4, 2.4, mat_i=M_VERMILION)
        # Coastal cliff boardwalk promenade between Dodong east cape & Haengnam shoreline
        for kx_b in range(14):
            t_b = kx_b / 13.0
            bx_w = 460.0 + t_b * 340.0
            by_w = -520.0 + t_b * 290.0 + math.sin(t_b * math.pi) * 28.0
            ang_w = math.atan2(290.0, 340.0)
            _add_oriented_box(bm_hero, bx_w, by_w, water_z + 1.8, water_z + 3.0, ang_w, 14.0, 2.6, M_WOOD)
            _add_prism(bm_hero, uv_hero, bx_w, by_w, water_z - 2.0, 6, 0.45, 0.40, 4.0, mat_i=M_STONE)
            if kx_b % 3 == 0:
                _add_prism(bm_hero, uv_hero, bx_w, by_w, water_z + 3.0, 6, 0.25, 0.25, 2.6, mat_i=M_STEEL)
                _bm_box(bm_hero, bx_w, by_w, water_z + 5.6, 0.6, 0.6, 0.5, M_AMBER)

        # White & Red Harbor Lighthouses (4746839122 (347,901), 8883522987 (413,1031))
        for pt_b, mat_b, glow_b in (((347.1, 900.9), M_MARBLE, M_AMBER), ((412.9, 1030.9), M_VERMILION, M_RED_GLOW)):
            _add_prism(bm_hero, uv_hero, pt_b[0], pt_b[1], water_z - 2.0, 10, 5.2, 3.4, 21.0, mat_i=mat_b)
            _add_prism(bm_hero, uv_hero, pt_b[0], pt_b[1], water_z + 19.0, 10, 4.2, 3.8, 4.4, mat_i=glow_b)
            _add_prism(bm_hero, uv_hero, pt_b[0], pt_b[1], water_z + 23.4, 10, 3.8, 0.5, 2.5, mat_i=mat_b)

        # 3. Jeodong Chotdaebawi Basalt Sea Pinnacle (384, 456) & Gwanhaejeong Pavilion (9.5, 571.8)
        for dx, dy, rb, rt, hh in ((-3.0, -2.0, 12.0, 7.5, 9.0), (1.0, 1.5, 7.2, 2.2, 21.5), (9.0, -6.0, 6.0, 4.5, 4.5)):
            _add_prism(bm_hero, uv_hero, 384.0 + dx, 456.0 + dy, water_z - 2.8, 7, rb, rt, hh, mat_i=M_KAWARA, rot=dx * 0.3)
        gj = by_id.get(1026689621, {}).get("ctr", (9.5, 571.8))
        gjz = safe_z(*gj)
        add_ornate_joseon_gate(bm_gate, gj[0], gj[1], gjz, w=12.0, d=9.0, h_base=3.2, yaw=0.3, wing_walls=False)

        # 4. Dodong Ferry Terminal Quay + Terminal Building & Multi-Deck Coastal Express Ferry
        _add_oriented_box(bm_hero, 130.0, -815.0, water_z - 2.8, water_z + 2.4, math.radians(-28.0), 46.0, 15.0, M_GRANITE)
        _add_oriented_box(bm_hero, 105.0, -828.0, water_z + 2.4, water_z + 9.8, math.radians(-28.0), 16.0, 8.5, M_MARBLE)
        _add_oriented_box(bm_hero, 105.0, -828.0, water_z + 9.8, water_z + 11.4, math.radians(-28.0), 17.5, 9.5, M_CYAN)
        _add_oriented_box(bm_hero, 235.0, -785.0, water_z - 0.8, water_z + 4.8, math.radians(-28.0), 26.0, 7.2, M_MARBLE)
        _add_oriented_box(bm_hero, 235.0, -785.0, water_z + 4.8, water_z + 8.4, math.radians(-28.0), 18.0, 5.8, M_CYAN)
        _add_oriented_box(bm_hero, 231.0, -787.0, water_z + 8.4, water_z + 11.2, math.radians(-28.0), 8.5, 4.4, M_MARBLE)
        _add_oriented_box(bm_hero, 224.0, -791.0, water_z + 11.2, water_z + 14.2, math.radians(-28.0), 2.2, 1.8, M_VERMILION)
