"""Custom Blender 5.0 Hero Landmark geometry for Wave EU2 (6 European Capitals & Norway).

Covers:
  1. no-oslo-fjord         : Oslo Opera House Marble Slant Roof, Akershus Fortress, Twin-Tower Rådhus, Royal Palace
  2. at-vienna-ring        : St. Stephen's Cathedral (136m Steffl), Hofburg Crescent & Dome, Staatsoper, Rathaus
  3. hu-budapest-danube    : Hungarian Parliament (96m Dome), Széchenyi Chain Bridge, Buda Castle, Fisherman's Bastion
  4. pt-lisbon-tejo        : Praça do Comércio & Augusta Arch, Ponte 25 de Abril Red Towers, Castelo São Jorge, Santa Justa
  5. se-stockholm-gamlastan: Stockholm Royal Palace, City Hall 106m Gold-Crown Tower, Riddarholmen Iron Spire, Storkyrkan
  6. hr-dubrovnik-walls    : Dubrovnik City Bastion Walls, Minčeta Round Keep, Fort Lovrijenac, Rector's Palace & Cathedral
"""

from __future__ import annotations

import math
from mathutils import Vector

from seoul_arch_lib import _bm_box
from kr1_heroes import (
    M_GRANITE, M_STONE, M_PLASTER, M_VERMILION, M_WOOD,
    M_KAWARA, M_COPPER, M_GOLD, M_BRICK, M_GLASS,
    M_STEEL, M_CYAN, M_AMBER, M_RED_GLOW, M_MARBLE, M_SANDSTONE,
    _add_strut, _add_oriented_box, _add_prism, _osm_index,
)
from eu_heroes import _add_dome


def build_eu2_heroes(
    key: str,
    osm_elements: list,
    latlon_to_xy,
    bm_hero,
    uv_hero,
    bm_gate,
    bm_rails,
    safe_z,
    sample_elev,
    water_z,
    local_water_z_fn,
    hero_mats,
    rail_mats,
    sample_bridge_z=None,
):
    by_id = _osm_index(osm_elements, latlon_to_xy)

    if key == "no-oslo-fjord":
        # 1. Oslo Opera House (way 810259696, (488.7, -387.9)) — sloped Carrara marble roofs into fjord
        op = by_id.get(810259696, {}).get("ctr", (488.7, -387.9))
        wz_op = max(water_z, local_water_z_fn(*op) if local_water_z_fn else water_z)
        _bm_box(bm_hero, op[0], op[1], wz_op - 2.5, 136.0, 96.0, 6.5, M_MARBLE)
        for st in range(7):
            frac = st / 6.0
            _bm_box(
                bm_hero,
                op[0] - 32.0 + frac * 54.0,
                op[1],
                wz_op + 1.5,
                68.0 - frac * 28.0,
                92.0 - frac * 14.0,
                2.5 + frac * 11.5,
                M_MARBLE,
            )
        # Main auditorium timber/glass volume tucked neatly below sloping glacier marble steps
        _bm_box(bm_hero, op[0] + 24.0, op[1], wz_op + 6.0, 44.0, 48.0, 26.0, M_GOLD)
        _bm_box(bm_hero, op[0] - 30.0, op[1], wz_op - 1.5, 36.0, 70.0, 7.5, M_GLASS)
        # "She Lies" floating harbor sculpture off west foreshore
        _add_prism(bm_hero, uv_hero, 355.0, -455.0, wz_op - 1.5, 5, 11.0, 3.0, 13.5, mat_i=M_STEEL, rot=0.4)

        # 2. Akershus Fortress & Castle (rel 13931023, (-435.8, -477.3))
        ak = by_id.get(13931023, {}).get("ctr", (-435.8, -477.3))
        akz = max(wz_op + 2.0, safe_z(*ak))
        _bm_box(bm_hero, ak[0], ak[1], akz - 3.0, 82.0, 96.0, 14.0, M_GRANITE)
        _bm_box(bm_hero, ak[0], ak[1], akz + 11.0, 48.0, 62.0, 16.0, M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, ak[0] + 18.0, ak[1] + 22.0, akz + 11.0, 8, 5.5, 4.5, 22.0, mat_i=M_BRICK)
        _add_prism(bm_hero, uv_hero, ak[0] + 18.0, ak[1] + 22.0, akz + 33.0, 8, 5.0, 0.3, 18.0, mat_i=M_COPPER)

        # 3. Oslo Rådhus Twin-Tower Brick City Hall (way 24900009, (-569.4, 130.3), 66m)
        rh = by_id.get(24900009, {}).get("ctr", (-569.4, 130.3))
        rhz = safe_z(*rh)
        _bm_box(bm_hero, rh[0], rh[1], rhz - 2.0, 74.0, 82.0, 22.0, M_BRICK)
        for dy_t in (-24.0, 24.0):
            _bm_box(bm_hero, rh[0] - 18.0, rh[1] + dy_t, rhz - 2.0, 22.0, 20.0, 66.0, M_BRICK)
            _bm_box(bm_hero, rh[0] - 18.0, rh[1] + dy_t, rhz + 63.0, 23.0, 21.0, 3.0, M_COPPER)
        _add_prism(bm_hero, uv_hero, rh[0] - 7.0, rh[1], rhz + 28.0, 16, 6.2, 6.2, 1.5, mat_i=M_GOLD)

        # 4. Royal Palace (rel 12267199, (-928.0, 683.2))
        rp = by_id.get(12267199, {}).get("ctr", (-928.0, 683.2))
        rpz = safe_z(*rp)
        _bm_box(bm_hero, rp[0], rp[1], rpz - 2.0, 84.0, 96.0, 20.0, M_SANDSTONE)
        _bm_box(bm_hero, rp[0] + 32.0, rp[1], rpz + 2.0, 28.0, 42.0, 22.0, M_MARBLE)

    elif key == "at-vienna-ring":
        # 1. St. Stephen's Cathedral / Stephansdom (way 212496461, (227.1, 109.5), 136m Steffl)
        sd = by_id.get(212496461, {}).get("ctr", (227.1, 109.5))
        sdz = safe_z(*sd)
        _bm_box(bm_hero, sd[0], sd[1], sdz - 2.0, 92.0, 42.0, 28.0, M_STONE)
        _add_oriented_box(bm_hero, sd[0], sd[1], sdz + 26.0, sdz + 44.0, 0.0, 44.0, 16.0, M_KAWARA)
        _bm_box(bm_hero, sd[0], sd[1], sdz + 38.0, 82.0, 10.0, 6.0, M_GOLD)
        # Tall South Spire (Steffl, 136.4m)
        _bm_box(bm_hero, sd[0] - 8.0, sd[1] - 24.0, sdz - 2.0, 16.0, 16.0, 62.0, M_STONE)
        _add_prism(bm_hero, uv_hero, sd[0] - 8.0, sd[1] - 24.0, sdz + 60.0, 8, 9.2, 6.2, 22.0, mat_i=M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, sd[0] - 8.0, sd[1] - 24.0, sdz + 82.0, 8, 6.0, 0.3, 54.0, mat_i=M_STONE)
        # North Eagle Tower (68m)
        _add_prism(bm_hero, uv_hero, sd[0] - 8.0, sd[1] + 22.0, sdz - 2.0, 8, 7.0, 5.5, 52.0, mat_i=M_STONE)
        _add_prism(bm_hero, uv_hero, sd[0] - 8.0, sd[1] + 22.0, sdz + 50.0, 8, 6.0, 2.0, 18.0, mat_i=M_COPPER)

        # 2. Hofburg Imperial Palace Crescent & Dome (rel 3898175, (-289.5, -138.8))
        hb = by_id.get(3898175, {}).get("ctr", (-289.5, -138.8))
        hbz = safe_z(*hb)
        for seg_i in range(5):
            ang_h = -0.55 + seg_i * 0.275
            hx = hb[0] - 20.0 + math.cos(ang_h) * 85.0
            hy = hb[1] + math.sin(ang_h) * 85.0
            _add_oriented_box(bm_hero, hx, hy, hbz - 2.0, hbz + 25.0, ang_h + math.pi * 0.5, 28.0, 14.0, M_MARBLE)
        _bm_box(bm_hero, hb[0] + 65.0, hb[1] + 45.0, hbz - 2.0, 110.0, 85.0, 24.0, M_SANDSTONE)
        _add_dome(bm_hero, uv_hero, hb[0] + 65.0, hb[1] + 85.0, hbz + 22.0, 20.0, 32.0, n_sides=16, mat_i=M_COPPER)

        # 3. Wiener Staatsoper (way 8097595, (-75.2, -481.8))
        so = by_id.get(8097595, {}).get("ctr", (-75.2, -481.8))
        soz = safe_z(*so)
        _bm_box(bm_hero, so[0], so[1], soz - 2.0, 92.0, 108.0, 24.0, M_SANDSTONE)
        _bm_box(bm_hero, so[0], so[1], soz + 22.0, 48.0, 56.0, 14.0, M_COPPER)
        _bm_box(bm_hero, so[0], so[1] + 52.0, soz + 8.0, 54.0, 10.0, 14.0, M_AMBER)

        # 4. Wiener Rathaus Gothic Tower (rel 11101, (-914.1, 366.3), 98m)
        rt = by_id.get(11101, {}).get("ctr", (-914.1, 366.3))
        rtz = safe_z(*rt)
        _bm_box(bm_hero, rt[0], rt[1], rtz - 2.0, 115.0, 125.0, 28.0, M_SANDSTONE)
        _bm_box(bm_hero, rt[0] + 42.0, rt[1], rtz - 2.0, 22.0, 22.0, 62.0, M_STONE)
        _add_prism(bm_hero, uv_hero, rt[0] + 42.0, rt[1], rtz + 60.0, 4, 8.5, 0.3, 40.0, mat_i=M_STONE, rot=math.pi * 0.25)
        for dy_s in (-38.0, 38.0):
            _add_prism(bm_hero, uv_hero, rt[0] + 38.0, rt[1] + dy_s, rtz + 26.0, 4, 5.2, 0.2, 34.0, mat_i=M_COPPER, rot=math.pi * 0.25)

    elif key == "hu-budapest-danube":
        # 1. Hungarian Parliament Building (rel 3199085, (281.1, 617.1), 96m dome)
        pa = by_id.get(3199085, {}).get("ctr", (281.1, 617.1))
        paz = safe_z(*pa)
        _bm_box(bm_hero, pa[0], pa[1], paz - 2.5, 112.0, 248.0, 26.0, M_SANDSTONE)
        _bm_box(bm_hero, pa[0], pa[1], paz + 23.5, 86.0, 220.0, 6.0, M_BRICK)
        _add_dome(bm_hero, uv_hero, pa[0], pa[1], paz + 27.0, 24.0, 69.0, n_sides=16, mat_i=M_BRICK, cross_mat=M_GOLD)
        for dy_p in (-105.0, -52.0, 52.0, 105.0):
            _add_prism(bm_hero, uv_hero, pa[0] - 46.0, pa[1] + dy_p, paz + 24.0, 6, 4.2, 0.3, 28.0, mat_i=M_MARBLE)

        # 2. Széchenyi Chain Bridge (way 197110386, (-60, -333) -> (322, -229))
        w_ab = Vector((-55.0, -332.0))
        e_ab = Vector((315.0, -231.0))
        ang_cb = math.atan2(e_ab.y - w_ab.y, e_ab.x - w_ab.x)
        wz_cb = max(water_z, local_water_z_fn(*w_ab.lerp(e_ab, 0.5)) if local_water_z_fn else water_z)
        br_z = (sample_bridge_z(*w_ab.lerp(e_ab, 0.5)) if sample_bridge_z else None) or (wz_cb + 10.5)
        p1 = w_ab.lerp(e_ab, 0.25)
        p2 = w_ab.lerp(e_ab, 0.75)
        for pt_p in (p1, p2):
            _add_oriented_box(bm_hero, pt_p.x, pt_p.y, wz_cb - 3.5, br_z + 36.0, ang_cb, 9.5, 11.5, M_SANDSTONE)
            _add_oriented_box(bm_hero, pt_p.x, pt_p.y, br_z + 35.0, br_z + 39.0, ang_cb, 10.2, 12.2, M_MARBLE)
        for side_c in (-8.5, 8.5):
            nx_c = -math.sin(ang_cb) * side_c
            ny_c = math.cos(ang_cb) * side_c
            pts_c = []
            for k in range(19):
                u = k / 18.0
                pu = w_ab.lerp(e_ab, u)
                if u <= 0.25:
                    t = u / 0.25
                    zc = br_z + 1.5 + 34.0 * (t * t)
                elif u >= 0.75:
                    t = (1.0 - u) / 0.25
                    zc = br_z + 1.5 + 34.0 * (t * t)
                else:
                    t = (u - 0.25) / 0.50
                    zc = br_z + 35.5 - 29.0 * math.sin(math.pi * t)
                pts_c.append(Vector((pu.x + nx_c, pu.y + ny_c, zc)))
            for k in range(len(pts_c) - 1):
                _add_strut(bm_hero, pts_c[k], pts_c[k + 1], rad=0.45, mat_i=M_STEEL)
                if k % 2 == 1:
                    _add_strut(bm_hero, pts_c[k], Vector((pts_c[k].x, pts_c[k].y, br_z)), rad=0.18, mat_i=M_STEEL)

        # 3. Buda Castle (rel 6486918, (-185.9, -632.5)) & Fisherman's Bastion / Matthias Church ((-537.7, 81.0))
        bc = by_id.get(6486918, {}).get("ctr", (-185.9, -632.5))
        bcz = safe_z(*bc)
        _bm_box(bm_hero, bc[0], bc[1], bcz - 4.0, 96.0, 210.0, 26.0, M_SANDSTONE)
        _add_dome(bm_hero, uv_hero, bc[0] + 10.0, bc[1], bcz + 22.0, 18.0, 38.0, n_sides=16, mat_i=M_COPPER)
        fb = by_id.get(17948384, {}).get("ctr", (-537.7, 81.0))
        fbz = safe_z(*fb)
        _bm_box(bm_hero, fb[0], fb[1], fbz - 3.0, 34.0, 108.0, 14.0, M_MARBLE)
        for dy_f in (-42.0, 0.0, 42.0):
            _add_prism(bm_hero, uv_hero, fb[0] + 10.0, fb[1] + dy_f, fbz + 8.0, 10, 6.2, 5.8, 12.0, mat_i=M_MARBLE)
            _add_prism(bm_hero, uv_hero, fb[0] + 10.0, fb[1] + dy_f, fbz + 20.0, 10, 6.8, 0.25, 13.0, mat_i=M_KAWARA)
        mc = by_id.get(37135081, {}).get("ctr", (-581.3, 57.2))
        mcz = safe_z(*mc)
        _bm_box(bm_hero, mc[0], mc[1], mcz - 2.0, 46.0, 28.0, 20.0, M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, mc[0] + 18.0, mc[1] - 6.0, mcz - 2.0, 8, 5.8, 0.3, 74.0, mat_i=M_MARBLE)

    elif key == "pt-lisbon-tejo":
        # 1. Praça do Comércio & Arco da Rua Augusta ((1606.3, 185.3)) + Cais das Colunas
        pc = by_id.get(677181958, {}).get("ctr", (1606.3, 185.3))
        pcz = safe_z(*pc)
        # U-shaped Pombaline yellow wings around open waterfront square
        _bm_box(bm_hero, pc[0] - 88.0, pc[1] + 20.0, pcz - 2.0, 26.0, 165.0, 18.0, M_GOLD)
        _bm_box(bm_hero, pc[0] + 88.0, pc[1] + 20.0, pcz - 2.0, 26.0, 165.0, 18.0, M_GOLD)
        _bm_box(bm_hero, pc[0] - 48.0, pc[1] + 102.0, pcz - 2.0, 68.0, 26.0, 18.0, M_GOLD)
        _bm_box(bm_hero, pc[0] + 48.0, pc[1] + 102.0, pcz - 2.0, 68.0, 26.0, 18.0, M_GOLD)
        # Arco da Rua Augusta triumphal gate
        _bm_box(bm_hero, pc[0], pc[1] + 102.0, pcz - 2.0, 28.0, 22.0, 32.0, M_MARBLE)
        _add_prism(bm_hero, uv_hero, pc[0], pc[1] - 15.0, pcz, 8, 6.0, 5.5, 4.0, mat_i=M_STONE)
        _add_prism(bm_hero, uv_hero, pc[0], pc[1] - 15.0, pcz + 4.0, 8, 2.8, 1.8, 9.0, mat_i=M_COPPER)
        # Cais das Colunas twin waterfront marble pillars
        wz_pt = max(water_z, local_water_z_fn(1608.0, 55.0) if local_water_z_fn else water_z)
        for dx_col in (-14.0, 14.0):
            _add_prism(bm_hero, uv_hero, pc[0] + dx_col, pc[1] - 115.0, wz_pt - 2.0, 12, 1.8, 1.5, 16.0, mat_i=M_MARBLE)

        # 2. Elevador de Santa Justa (way 115238861, (1354.7, 680.9), 45m)
        sj = by_id.get(115238861, {}).get("ctr", (1354.7, 680.9))
        sjz = safe_z(*sj)
        _bm_box(bm_hero, sj[0], sj[1], sjz - 2.0, 11.0, 11.0, 45.0, M_STEEL)
        _bm_box(bm_hero, sj[0] - 16.0, sj[1], sjz + 41.0, 36.0, 4.5, 4.0, M_STEEL)

        # 3. Castelo de São Jorge (way 1382432568, (1859.9, 885.3))
        cj = by_id.get(1382432568, {}).get("ctr", (1859.9, 885.3))
        cjz = safe_z(*cj)
        _bm_box(bm_hero, cj[0], cj[1], cjz - 3.0, 82.0, 78.0, 16.0, M_SANDSTONE)
        for dx_j, dy_j in ((-36, -34), (36, -34), (-36, 34), (36, 34), (0, -34), (0, 34)):
            _bm_box(bm_hero, cj[0] + dx_j, cj[1] + dy_j, cjz - 3.0, 12.0, 12.0, 26.0, M_STONE)

        # 4. Ponte 25 de Abril Twin Vermilion Suspension Towers (along x=-2004, y=-150 & y=-1160)
        p_s = Vector((-2004.0, -1160.0))
        p_n = Vector((-2004.0, -150.0))
        wz_25 = water_z
        deck_25 = wz_25 + 68.0
        for p_tw in (p_s, p_n):
            _bm_box(bm_hero, p_tw.x, p_tw.y, wz_25 - 3.5, 34.0, 16.0, 24.0, M_GRANITE)
            for dx_t in (-11.0, 11.0):
                _bm_box(bm_hero, p_tw.x + dx_t, p_tw.y, wz_25 + 16.0, 5.5, 7.5, 174.0, M_VERMILION)
            for bz_c in (68.0, 128.0, 184.0):
                _bm_box(bm_hero, p_tw.x, p_tw.y, wz_25 + bz_c, 26.0, 5.5, 5.0, M_VERMILION)
        # Continuous double-deck steel roadway across Tagus Estuary
        _bm_box(bm_hero, p_s.x, -660.0, deck_25 - 4.0, 22.0, 1640.0, 6.5, M_STEEL)
        for dx_c in (-11.0, 11.0):
            pts_m = []
            for k in range(21):
                u = k / 20.0
                ym = -1480.0 + u * 1680.0
                # towers at -1160 (u=0.19) and -150 (u=0.79)
                if ym < -1160.0:
                    t = (ym - (-1480.0)) / 320.0
                    zm = deck_25 + (190.0 - deck_25) * (t * t)
                elif ym > -150.0:
                    t = (160.0 - ym) / 310.0
                    zm = deck_25 + (190.0 - deck_25) * (t * t)
                else:
                    t = (ym - (-1160.0)) / 1010.0
                    zm = 190.0 - 118.0 * math.sin(math.pi * t)
                pts_m.append(Vector((p_s.x + dx_c, ym, wz_25 + zm)))
            for k in range(len(pts_m) - 1):
                _add_strut(bm_hero, pts_m[k], pts_m[k + 1], rad=0.75, mat_i=M_VERMILION)
                if k % 2 == 0 and -1160.0 <= pts_m[k].y <= -150.0:
                    _add_strut(bm_hero, pts_m[k], Vector((pts_m[k].x, pts_m[k].y, deck_25)), rad=0.22, mat_i=M_VERMILION)

    elif key == "se-stockholm-gamlastan":
        # 1. Stockholm Royal Palace / Kungliga Slottet (angled +0.56 rad parallel to Slottskajen quay, 4 Baroque quadrangle wings)
        sl = (312.0, 22.0)
        slz = safe_z(*sl)
        ca_s, sa_s = math.cos(0.56), math.sin(0.56)
        for wx_q, wy_q, ww_q, wd_q, wh_q in (
            (0.0, -30.0, 96.0, 18.0, 29.0),
            (0.0, 30.0, 96.0, 18.0, 29.0),
            (-42.0, 0.0, 18.0, 74.0, 29.0),
            (42.0, 0.0, 18.0, 74.0, 29.0),
        ):
            gx_s = sl[0] + wx_q * ca_s - wy_q * sa_s
            gy_s = sl[1] + wx_q * sa_s + wy_q * ca_s
            _bm_box(bm_hero, gx_s, gy_s, slz - 2.0, ww_q, wd_q, wh_q, M_SANDSTONE, yaw=0.56)
            _bm_box(bm_hero, gx_s, gy_s, slz + wh_q - 2.2, ww_q * 0.94, wd_q * 0.94, 2.8, M_COPPER, yaw=0.56)
        _bm_box(bm_hero, sl[0], sl[1], slz - 2.0, 56.0, 40.0, 2.2, M_GRANITE, yaw=0.56)
        # Strömbron south quay bridge ramp connector ((394,175) -> (397.5,195))
        wz_st = max(water_z, local_water_z_fn(396.0, 185.0) if local_water_z_fn else water_z)
        _add_oriented_box(bm_hero, 395.8, 185.0, wz_st + 0.5, wz_st + 3.2, math.atan2(20.0, 3.5), 12.5, 5.2, M_GRANITE)

        # 2. Storkyrkan (way 8049504, (246.2, -85.4), 63m Baroque clock tower)
        sk = by_id.get(8049504, {}).get("ctr", (246.2, -85.4))
        skz = safe_z(*sk)
        _bm_box(bm_hero, sk[0], sk[1], skz - 2.0, 58.0, 36.0, 24.0, M_BRICK)
        _bm_box(bm_hero, sk[0], sk[1], skz + 22.0, 54.0, 32.0, 4.5, M_COPPER)
        _bm_box(bm_hero, sk[0] - 24.0, sk[1], skz - 2.0, 13.0, 13.0, 44.0, M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, sk[0] - 24.0, sk[1], skz + 42.0, 8, 6.5, 4.2, 12.0, mat_i=M_GOLD)
        _add_prism(bm_hero, uv_hero, sk[0] - 24.0, sk[1], skz + 54.0, 8, 4.2, 0.3, 14.0, mat_i=M_COPPER)

        # 3. Riddarholmen Church Cast-Iron Openwork Spire (way 23841420, (-75.3, -206.0), 87m)
        rh = by_id.get(23841420, {}).get("ctr", (-75.3, -206.0))
        rhz = safe_z(*rh)
        _bm_box(bm_hero, rh[0], rh[1], rhz - 2.0, 54.0, 28.0, 22.0, M_BRICK)
        _bm_box(bm_hero, rh[0] - 18.0, rh[1], rhz - 2.0, 12.0, 12.0, 40.0, M_BRICK)
        _add_prism(bm_hero, uv_hero, rh[0] - 18.0, rh[1], rhz + 38.0, 8, 5.8, 2.2, 22.0, mat_i=M_KAWARA)
        _add_prism(bm_hero, uv_hero, rh[0] - 18.0, rh[1], rhz + 60.0, 8, 2.2, 0.2, 27.0, mat_i=M_STEEL)

        # 4. Stockholm City Hall / Stadshuset (rel 29368, (-624.7, 119.3), 106m Gold Crown Tower & Waterfront Colonnade)
        ch = by_id.get(29368, {}).get("ctr", (-624.7, 119.3))
        chz = max(water_z + 1.5, safe_z(*ch))
        for wx_c, wy_c, ww_c, wd_c in ((0, -32, 132, 18), (0, 32, 132, 18), (-56, 0, 20, 82), (56, 0, 20, 82)):
            _bm_box(bm_hero, ch[0] + wx_c, ch[1] + wy_c, chz - 2.5, ww_c, wd_c, 22.0, M_BRICK)
            _bm_box(bm_hero, ch[0] + wx_c, ch[1] + wy_c, chz + 19.5, ww_c, wd_c, 3.0, M_COPPER)
        _bm_box(bm_hero, ch[0] + 54.0, ch[1] - 28.0, chz - 2.5, 16.0, 16.0, 82.0, M_BRICK)
        _bm_box(bm_hero, ch[0] + 54.0, ch[1] - 28.0, chz + 75.5, 18.0, 18.0, 4.0, M_AMBER)
        _add_prism(bm_hero, uv_hero, ch[0] + 54.0, ch[1] - 28.0, chz + 79.5, 8, 7.2, 6.2, 12.0, mat_i=M_COPPER)
        _add_prism(bm_hero, uv_hero, ch[0] + 54.0, ch[1] - 28.0, chz + 91.5, 8, 3.0, 0.4, 14.0, mat_i=M_GOLD)

    elif key == "hr-dubrovnik-walls":
        # 1. Dubrovnik Old Town Walls loop connecting Minčeta (-88,163) -> Rector (97,-129) -> Bokar (-278,-63) -> Pile (-218,27)
        wz_db = water_z
        wall_loop = [
            (-218.0, 27.0), (-155.0, 120.0), (-88.0, 163.0), (50.0, 115.0),
            (175.0, -30.0), (165.0, -145.0), (75.0, -210.0), (-145.0, -165.0), (-278.0, -63.0), (-218.0, 27.0),
        ]
        for k in range(len(wall_loop) - 1):
            a = Vector(wall_loop[k])
            b = Vector(wall_loop[k + 1])
            mid = a.lerp(b, 0.5)
            ang = math.atan2(b.y - a.y, b.x - a.x)
            ln = (b - a).length
            z_w = max(wz_db + 1.0, safe_z(mid.x, mid.y))
            _add_oriented_box(bm_hero, mid.x, mid.y, wz_db - 2.0, z_w + 15.0, ang, ln * 0.5, 3.2, M_SANDSTONE)
        # Minčeta Round Fortress Tower ((-87.9, 163.4))
        mc = by_id.get(172454061, {}).get("ctr", (-87.9, 163.4))
        mcz = safe_z(*mc)
        _add_prism(bm_hero, uv_hero, mc[0], mc[1], mcz - 3.0, 16, 17.5, 16.5, 24.0, mat_i=M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, mc[0], mc[1], mcz + 21.0, 12, 9.0, 8.2, 12.0, mat_i=M_STONE)
        # Fort Bokar ((-278.1, -62.5)) & Pile Gate
        bk = by_id.get(172456340, {}).get("ctr", (-278.1, -62.5))
        bkz = max(wz_db + 1.0, safe_z(*bk))
        _add_prism(bm_hero, uv_hero, bk[0], bk[1], wz_db - 2.5, 14, 15.0, 14.0, max(16.0, bkz + 14.0 - wz_db), mat_i=M_SANDSTONE)
        # Fort Lovrijenac Sea-Cliff Fortress ((-428.5, -83.1))
        lv = by_id.get(165354386, {}).get("ctr", (-428.5, -83.1))
        lvz = max(wz_db + 18.0, safe_z(*lv))
        _add_prism(bm_hero, uv_hero, lv[0], lv[1], wz_db - 3.0, 10, 32.0, 26.0, lvz - wz_db + 2.0, mat_i=M_GRANITE)
        _bm_box(bm_hero, lv[0], lv[1], lvz - 2.0, 38.0, 42.0, 22.0, M_SANDSTONE)
        # Rector's Palace ((97.0, -129.4)) & Dubrovnik Cathedral Dome ((68.3, -177.0))
        rp = by_id.get(5861269, {}).get("ctr", (97.0, -129.4))
        _bm_box(bm_hero, rp[0], rp[1], safe_z(*rp) - 2.0, 36.0, 34.0, 18.0, M_MARBLE)
        ct = by_id.get(737699509, {}).get("ctr", (68.3, -177.0))
        ctz = safe_z(*ct)
        _bm_box(bm_hero, ct[0], ct[1], ctz - 2.0, 40.0, 26.0, 20.0, M_SANDSTONE)
        _add_dome(bm_hero, uv_hero, ct[0], ct[1], ctz + 18.0, 11.0, 18.0, n_sides=14, mat_i=M_COPPER)
