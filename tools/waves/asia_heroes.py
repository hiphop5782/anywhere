"""High-craft Blender hero monuments for Asia Wave (asia):
  1. cn-shanghai-bund     : Shanghai Tower (632m helical spiral), SWFC (492m aperture monolith), Jin Mao (420.5m art-deco pagoda), Oriental Pearl (468m 3-sphere tripod), Bund Customs & Peace Hotel + Waibaidu Steel Truss Bridge
  2. cn-beijing-forbidden : Forbidden City Taihe Hall, U-shaped Meridian Gate (Wumen), Tiananmen Gate, 4 Corner Watchtowers (Jiaolou), Monument to People's Heroes, Zhengyangmen & Jingshan Wanchunting
  3. th-bangkok-watarun   : Wat Arun 5-Prang Porcelain Dawn Spire, Grand Palace & Wat Phra Kaew Golden Stupa, Wat Pho & Memorial Steel Arch Bridge
  4. vn-hanoi-hoankiem    : Turtle Tower (Thap Rua), Red Curved The Huc Bridge & Ngoc Son Temple, Twin-Spire St. Joseph Cathedral, Beaux-Arts Opera House & Long Bien Steel Truss Bridge
  5. my-kl-petronas       : Petronas Twin Towers (452m 8-point star + Skybridge), Merdeka 118 (678.9m faceted crystal spire), KL Tower (421m), Saloma Link Bridge
  6. jp-fukuoka-momochi   : Fukuoka Tower (234m mirrored triangle prism), Mizuho PayPay Dome (216m) & Marizon Bay Pier
"""

from __future__ import annotations

import math
from mathutils import Vector

from joseon_gates import add_ornate_joseon_gate
from japan_arch_lib import _add_local_frustum
from seoul_arch_lib import _bm_box
from kr1_heroes import (
    M_GRANITE, M_STONE, M_PLASTER, M_VERMILION, M_WOOD,
    M_KAWARA, M_COPPER, M_GOLD, M_BRICK, M_GLASS,
    M_STEEL, M_CYAN, M_AMBER, M_RED_GLOW, M_GOLD_CURT, M_MARBLE, M_SANDSTONE, M_BEACON,
    _add_strut, _add_oriented_box, _add_prism, _osm_index,
)
from eu_heroes import _add_dome, _find_by_name


def _add_sphere(bm, uv, cx, cy, cz, radius, n_sides=16, mat_i=M_RED_GLOW):
    """Build a closed spherical polyhedron centered at (cx, cy, cz)."""
    rings = [math.radians(a) for a in (-82, -55, -28, 0, 28, 55, 82)]
    for i in range(len(rings) - 1):
        z0 = cz + radius * math.sin(rings[i])
        z1 = cz + radius * math.sin(rings[i + 1])
        r0 = max(0.35, radius * math.cos(rings[i]))
        r1 = max(0.35, radius * math.cos(rings[i + 1]))
        _add_prism(bm, uv, cx, cy, z0, n_sides, r0, r1, z1 - z0, mat_i=mat_i)
    z_bot = cz - radius * math.sin(math.radians(82))
    z_top = cz + radius * math.sin(math.radians(82))
    r_cap = max(0.35, radius * math.cos(math.radians(82)))
    _add_prism(bm, uv, cx, cy, cz - radius, n_sides, 0.25, r_cap, z_bot - (cz - radius), mat_i=mat_i)
    _add_prism(bm, uv, cx, cy, z_top, n_sides, r_cap, 0.25, (cz + radius) - z_top, mat_i=mat_i)


def build_asia_heroes(
    key, osm_elements, latlon_to_xy, bm_hero, uv_hero, bm_gate, bm_rails,
    safe_z, sample_elev, water_z, local_water_z_fn, hero_mats, rail_mats, sample_bridge_z=None,
):
    by_id = _osm_index(osm_elements, latlon_to_xy)

    if key == "cn-shanghai-bund":
        # 1. Shanghai Tower (way 165792123, (267.3, -107.0), 632m helical glass twist)
        st = by_id.get(165792123, {}).get("ctr", (267.3, -107.0))
        stz = safe_z(*st)
        for k_t in range(16):
            z0 = stz - 2.0 + k_t * 39.5
            r_b = 34.0 - k_t * 1.15
            r_t = 32.8 - k_t * 1.15
            _add_prism(bm_hero, uv_hero, st[0], st[1], z0, 9, r_b, r_t, 40.0, mat_i=M_GLASS, rot=k_t * 0.13)
        _add_prism(bm_hero, uv_hero, st[0], st[1], stz + 622.0, 9, 14.5, 11.0, 10.0, mat_i=M_CYAN, rot=2.08)

        # 2. Shanghai World Financial Center (way 10691100, (427.7, 10.2), 492m bottle-opener)
        sw = by_id.get(10691100, {}).get("ctr", (427.7, 10.2))
        swz = safe_z(*sw)
        _bm_box(bm_hero, sw[0], sw[1], swz - 2.0, 48.0, 48.0, 398.0, M_GLASS)
        for sx_w in (-18.0, 18.0):
            _bm_box(bm_hero, sw[0] + sx_w, sw[1], swz + 396.0, 9.0, 44.0, 82.0, M_GLASS)
        _bm_box(bm_hero, sw[0], sw[1], swz + 478.0, 44.0, 16.0, 14.0, M_STEEL)
        _bm_box(bm_hero, sw[0], sw[1], swz + 472.0, 30.0, 12.0, 4.0, M_CYAN)

        # 3. Jin Mao Tower (way 376075961, (275.4, 85.0), 420.5m tiered pagoda skyscraper)
        jm = by_id.get(376075961, {}).get("ctr", (275.4, 85.0))
        jmz = safe_z(*jm)
        for k_j in range(11):
            w_j = 46.0 - k_j * 3.1
            h_j = 36.0 - k_j * 1.1
            z_j = jmz - 2.0 + sum(36.0 - q * 1.1 for q in range(k_j))
            _add_prism(bm_hero, uv_hero, jm[0], jm[1], z_j, 8, w_j * 0.56, w_j * 0.54, h_j, mat_i=M_STEEL if k_j % 2 == 0 else M_GLASS)
        _add_prism(bm_hero, uv_hero, jm[0], jm[1], jmz + 340.0, 8, 5.5, 0.3, 80.5, mat_i=M_AMBER)

        # 4. Oriental Pearl TV Tower (way 40778038, (-307.9, 600.8), 468m)
        op = by_id.get(40778038, {}).get("ctr", (-307.9, 600.8))
        opz = safe_z(*op)
        _add_prism(bm_hero, uv_hero, op[0], op[1], opz - 2.0, 12, 34.0, 28.0, 12.0, mat_i=M_GRANITE)
        # Central continuous vertical core spine connecting base -> spheres -> upper needle
        _add_prism(bm_hero, uv_hero, op[0], op[1], opz + 6.0, 12, 6.2, 5.2, 260.0, mat_i=M_MARBLE)
        # 3 Tripod Strut Legs rising inward to Lower Sphere
        for k_leg in range(3):
            a = math.radians(k_leg * 120.0)
            p_b = (op[0] + math.cos(a) * 28.0, op[1] + math.sin(a) * 28.0, opz + 8.0)
            p_t = (op[0] + math.cos(a) * 14.0, op[1] + math.sin(a) * 14.0, opz + 86.0)
            _add_strut(bm_hero, p_b, p_t, 3.2, M_MARBLE, segs=8)
            _add_strut(bm_hero, (op[0] + math.cos(a) * 12.0, op[1] + math.sin(a) * 12.0, opz + 10.0), (op[0] + math.cos(a) * 10.0, op[1] + math.sin(a) * 10.0, opz + 266.0), 2.5, M_MARBLE, segs=8)
        # Continuous Upper Mast (opz+258 -> opz+468) + 3 True Full Spheres (no flat bottoms or air gaps)
        _add_prism(bm_hero, uv_hero, op[0], op[1], opz + 258.0, 10, 4.8, 0.3, 210.0, mat_i=M_MARBLE)
        _add_sphere(bm_hero, uv_hero, op[0], op[1], opz + 82.0, 24.5, n_sides=16, mat_i=M_RED_GLOW)
        _add_prism(bm_hero, uv_hero, op[0], op[1], opz + 79.0, 16, 25.0, 25.0, 6.0, mat_i=M_BEACON)
        _add_sphere(bm_hero, uv_hero, op[0], op[1], opz + 258.0, 19.0, n_sides=16, mat_i=M_RED_GLOW)
        _add_prism(bm_hero, uv_hero, op[0], op[1], opz + 256.0, 16, 19.4, 19.4, 4.0, mat_i=M_BEACON)
        _add_sphere(bm_hero, uv_hero, op[0], op[1], opz + 336.0, 9.5, n_sides=12, mat_i=M_BEACON)

        # 5. Bund Historic Waterfront (Customs Clock Tower (-1245, 237) + Peace Hotel green roof (-1180, 620) + Waibaidu Bridge (-1215, 981))
        ch = by_id.get(178407318, {}).get("ctr", (-1244.7, 237.1))
        chz = safe_z(*ch)
        _bm_box(bm_hero, ch[0], ch[1], chz - 1.5, 36.0, 44.0, 38.0, M_GRANITE)
        _bm_box(bm_hero, ch[0] + 10.0, ch[1], chz + 36.5, 14.0, 14.0, 28.0, M_GRANITE)
        _bm_box(bm_hero, ch[0] + 10.0, ch[1], chz + 55.0, 15.0, 8.0, 7.0, M_AMBER)
        _add_prism(bm_hero, uv_hero, ch[0] + 10.0, ch[1], chz + 64.5, 4, 10.0, 0.4, 14.0, mat_i=M_COPPER, rot=math.pi * 0.25)

        wb = by_id.get(27498117, {}).get("ctr", (-1214.9, 981.1))
        wbz = (sample_bridge_z(*wb) if sample_bridge_z else None) or (water_z + 6.8)
        _bm_box(bm_hero, wb[0], wb[1], wbz - 0.5, 20.0, 98.0, 1.8, M_GRANITE)
        for dy_w in (-26.0, 26.0):
            for sx_w in (-8.5, 8.5):
                _add_strut(bm_hero, (wb[0] + sx_w, wb[1] + dy_w - 22.0, wbz + 1.0), (wb[0] + sx_w, wb[1] + dy_w, wbz + 16.0), 0.85, M_STEEL)
                _add_strut(bm_hero, (wb[0] + sx_w, wb[1] + dy_w, wbz + 16.0), (wb[0] + sx_w, wb[1] + dy_w + 22.0, wbz + 1.0), 0.85, M_STEEL)
            _add_strut(bm_hero, (wb[0] - 8.5, wb[1] + dy_w, wbz + 16.0), (wb[0] + 8.5, wb[1] + dy_w, wbz + 16.0), 0.75, M_CYAN)

    elif key == "cn-beijing-forbidden":
        # 1. Hall of Supreme Harmony / Taihe Hall (way 638449347, (-18.4, 147.1)) — Triple White Marble Platform + Golden Imperial Roof
        th = by_id.get(638449347, {}).get("ctr", (-18.4, 147.1))
        thz = safe_z(*th)
        for kt, (pw, pd, ph) in enumerate(((88.0, 56.0, 3.5), (76.0, 48.0, 3.2), (66.0, 40.0, 3.0))):
            _bm_box(bm_hero, th[0], th[1], thz - 1.5 + kt * 3.1, pw, pd, ph, M_MARBLE)
        _bm_box(bm_hero, th[0], th[1], thz + 8.0, 58.0, 32.0, 13.5, M_VERMILION)
        _add_local_frustum(bm_hero, uv_hero, th[0], th[1], thz + 21.5, 0.0, 0.0, 0.0, 0.0, 66.0, 39.0, 46.0, 22.0, 9.5, M_GOLD)
        _add_local_frustum(bm_hero, uv_hero, th[0], th[1], thz + 31.0, 0.0, 0.0, 0.0, 0.0, 50.0, 25.0, 28.0, 8.0, 7.5, M_GOLD)

        # 2. Meridian Gate / Wumen (way 638156366, (0.1, -246.4)) — Crimson Bastion + 5 Golden Watchtowers
        wm = by_id.get(638156366, {}).get("ctr", (0.1, -246.4))
        wmz = safe_z(*wm)
        _bm_box(bm_hero, wm[0], wm[1], wmz - 1.5, 135.0, 28.0, 14.0, M_BRICK)
        _bm_box(bm_hero, wm[0], wm[1], wmz + 12.5, 68.0, 18.0, 11.0, M_VERMILION)
        _add_local_frustum(bm_hero, uv_hero, wm[0], wm[1], wmz + 23.5, 0.0, 0.0, 0.0, 0.0, 74.0, 24.0, 52.0, 12.0, 8.5, M_GOLD)
        for sx_w in (-56.0, 56.0):
            _bm_box(bm_hero, wm[0] + sx_w, wm[1] - 28.0, wmz - 1.5, 22.0, 68.0, 13.5, M_BRICK)
            _add_local_frustum(bm_hero, uv_hero, wm[0] + sx_w, wm[1] - 48.0, wmz + 16.0, 0.0, 0.0, 0.0, 0.0, 22.0, 22.0, 12.0, 12.0, 6.5, M_GOLD)

        # 3. Tiananmen Gate (0.0, -610.0) & Moat Corner Watchtowers (Jiaolou) & Zhengyangmen (way 25109960, (44.9, -1704.9))
        ta_z = safe_z(0.0, -610.0)
        _bm_box(bm_hero, 0.0, -610.0, ta_z - 1.5, 96.0, 26.0, 13.0, M_VERMILION)
        _bm_box(bm_hero, 0.0, -610.0, ta_z + 11.5, 62.0, 18.0, 10.5, M_VERMILION)
        _add_local_frustum(bm_hero, uv_hero, 0.0, -610.0, ta_z + 22.0, 0.0, 0.0, 0.0, 0.0, 68.0, 24.0, 46.0, 10.0, 8.0, M_GOLD)
        # Monument to People's Heroes (0, -1040) & Zhengyangmen (44.9, -1704.9)
        mph_z = safe_z(0.0, -1040.0)
        _bm_box(bm_hero, 0.0, -1040.0, mph_z - 1.5, 32.0, 32.0, 5.0, M_MARBLE)
        _bm_box(bm_hero, 0.0, -1040.0, mph_z + 3.5, 6.0, 6.0, 34.0, M_GRANITE)

        zy = by_id.get(25109960, {}).get("ctr", (44.9, -1704.9))
        zyz = safe_z(*zy)
        _bm_box(bm_hero, zy[0], zy[1], zyz - 1.5, 76.0, 24.0, 14.0, M_STONE)
        _bm_box(bm_hero, zy[0], zy[1], zyz + 12.5, 48.0, 18.0, 12.0, M_VERMILION)
        _add_local_frustum(bm_hero, uv_hero, zy[0], zy[1], zyz + 24.5, 0.0, 0.0, 0.0, 0.0, 52.0, 22.0, 36.0, 10.0, 8.0, M_KAWARA)

        for cx_j, cy_j in ((-420.0, -280.0), (420.0, -280.0), (-420.0, 620.0), (420.0, 620.0)):
            jz = safe_z(cx_j, cy_j)
            _bm_box(bm_hero, cx_j, cy_j, jz - 1.0, 18.0, 18.0, 10.0, M_VERMILION)
            _add_local_frustum(bm_hero, uv_hero, cx_j, cy_j, jz + 9.0, 0.0, 0.0, 0.0, 0.0, 22.0, 22.0, 6.0, 6.0, 9.0, M_GOLD)

        # 4. Jingshan Wanchunting (way 26390235, (-42.1, 1003.1))
        js = by_id.get(26390235, {}).get("ctr", (-42.1, 1003.1))
        jsz = safe_z(*js)
        add_ornate_joseon_gate(bm_gate, js[0], js[1], jsz, w=20.0, d=20.0, h_base=6.0, yaw=0.0, wing_walls=False)

    elif key == "th-bangkok-watarun":
        # 1. Wat Arun Main Central Prang (82m) + 4 Corner Satellite Prangs (way 23482275, (-498.3, -534.4))
        wa = by_id.get(23482275, {}).get("ctr", (-498.3, -534.4))
        waz = max(water_z + 1.0, safe_z(*wa))
        _bm_box(bm_hero, wa[0], wa[1], waz - 2.0, 56.0, 56.0, 6.5, M_MARBLE)
        for kt in range(8):
            r_b = 14.5 - kt * 1.55
            _add_prism(bm_hero, uv_hero, wa[0], wa[1], waz + 4.5 + kt * 8.2, 8, r_b, r_b * 0.86, 8.2, mat_i=M_MARBLE if kt % 2 == 0 else M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, wa[0], wa[1], waz + 69.5, 8, 2.5, 0.3, 14.0, mat_i=M_GOLD)
        for dx_p, dy_p in ((-18, -18), (18, -18), (-18, 18), (18, 18)):
            for kp in range(4):
                rp = 6.2 - kp * 1.15
                _add_prism(bm_hero, uv_hero, wa[0] + dx_p, wa[1] + dy_p, waz + 4.5 + kp * 6.5, 8, rp, rp * 0.82, 6.5, mat_i=M_MARBLE)
            _add_prism(bm_hero, uv_hero, wa[0] + dx_p, wa[1] + dy_p, waz + 30.5, 8, 1.8, 0.25, 7.5, mat_i=M_GOLD)

        # 2. Grand Palace & Wat Phra Kaew Golden Stupa (way 23482754 (-196, 181), way 230010054 (-122, 342))
        wp = by_id.get(230010054, {}).get("ctr", (-122.3, 341.9))
        wpz = safe_z(*wp)
        _bm_box(bm_hero, wp[0], wp[1], wpz - 1.5, 68.0, 68.0, 4.5, M_MARBLE)
        _add_prism(bm_hero, uv_hero, wp[0] - 14.0, wp[1] + 10.0, wpz + 3.0, 14, 13.0, 9.5, 16.0, mat_i=M_GOLD)
        _add_prism(bm_hero, uv_hero, wp[0] - 14.0, wp[1] + 10.0, wpz + 19.0, 14, 8.5, 0.4, 28.0, mat_i=M_GOLD)
        _bm_box(bm_hero, wp[0] + 16.0, wp[1] - 10.0, wpz + 2.0, 28.0, 36.0, 13.0, M_PLASTER)
        _add_local_frustum(bm_hero, uv_hero, wp[0] + 16.0, wp[1] - 10.0, wpz + 15.0, 0.0, 0.0, 0.0, 0.0, 32.0, 40.0, 10.0, 22.0, 10.5, M_VERMILION)

        gp = by_id.get(23482754, {}).get("ctr", (-196.4, 181.2))
        gpz = safe_z(*gp)
        _bm_box(bm_hero, gp[0], gp[1] - 15.0, gpz - 1.5, 86.0, 26.0, 16.0, M_MARBLE)
        for dx_g in (-22.0, 0.0, 22.0):
            _add_prism(bm_hero, uv_hero, gp[0] + dx_g, gp[1] - 15.0, gpz + 14.5, 6, 4.2, 0.3, 18.0 if dx_g == 0 else 13.0, mat_i=M_GOLD)

        # 3. Memorial Bridge / Phra Phuttha Yodfa Green Steel Trusses (way 25706395 (381,-1201)->(478,-915))
        if 25706395 in by_id:
            mp = by_id[25706395]["pts"]
            p0_m, p1_m = Vector(mp[0]), Vector(mp[-1])
        else:
            p0_m, p1_m = Vector((381.0, -1201.0)), Vector((478.0, -915.0))
        m_mid = p0_m.lerp(p1_m, 0.5)
        mz = (sample_bridge_z(m_mid.x, m_mid.y) if sample_bridge_z else None) or (water_z + 11.0)
        ang_m = math.atan2(p1_m.y - p0_m.y, p1_m.x - p0_m.x)
        _add_oriented_box(bm_hero, m_mid.x, m_mid.y, mz, mz + 9.0, ang_m, 95.0, 8.5, M_COPPER)

    elif key == "vn-hanoi-hoankiem":
        # 1. Turtle Tower / Tháp Rùa (way 178995269, (30.0, -404.4)) + Emergent Green/Stone Lake Islet
        tt = by_id.get(178995269, {}).get("ctr", (30.0, -404.4))
        tt_wz = max(water_z, local_water_z_fn(*tt) if local_water_z_fn else water_z)
        _add_prism(bm_hero, uv_hero, tt[0], tt[1], tt_wz - 2.5, 14, 27.0, 21.5, 4.8, mat_i=M_COPPER)
        _add_prism(bm_hero, uv_hero, tt[0], tt[1], tt_wz + 2.0, 14, 17.5, 16.0, 1.8, mat_i=M_GRANITE)
        _bm_box(bm_hero, tt[0], tt[1], tt_wz + 3.5, 12.0, 10.0, 7.0, M_SANDSTONE)
        _bm_box(bm_hero, tt[0], tt[1], tt_wz + 10.5, 9.0, 7.5, 5.2, M_SANDSTONE)
        _bm_box(bm_hero, tt[0], tt[1], tt_wz + 15.7, 5.5, 4.5, 4.2, M_AMBER)

        # 2. The Huc Arched Vermilion Footbridge (shore (114,-75) -> Ngoc Son Islet (38,-85)) & Ngoc Son Temple
        ns = by_id.get(178995262, {}).get("ctr", (37.9, -85.4))
        ns_wz = max(water_z, local_water_z_fn(*ns) if local_water_z_fn else water_z)
        _add_prism(bm_hero, uv_hero, ns[0], ns[1], ns_wz - 2.5, 14, 27.0, 22.0, 4.8, mat_i=M_COPPER)
        _add_prism(bm_hero, uv_hero, ns[0], ns[1], ns_wz + 2.0, 14, 18.0, 16.5, 1.6, mat_i=M_STONE)
        p_h0 = Vector((141.0, -71.0))
        p_h1 = Vector((ns[0] + 10.0, ns[1]))
        ang_h = math.atan2(p_h1.y - p_h0.y, p_h1.x - p_h0.x)
        shore_z = max(ns_wz + 2.2, safe_z(p_h0.x, p_h0.y) + 0.5)
        isl_z = ns_wz + 3.2
        _add_oriented_box(bm_hero, p_h0.x, p_h0.y, ns_wz - 2.0, shore_z + 0.6, ang_h, 7.5, 4.6, M_STONE)
        for kh in range(8):
            um_h = (kh + 0.5) / 8.0
            pm_h = p_h0.lerp(p_h1, um_h)
            hz = shore_z + (isl_z - shore_z) * um_h + 2.8 * math.sin(math.pi * um_h)
            _add_oriented_box(bm_hero, pm_h.x, pm_h.y, hz - 0.5, hz + 1.2, ang_h, 5.2, 2.2, M_VERMILION)
            _add_oriented_box(bm_hero, pm_h.x, pm_h.y, ns_wz - 2.0, hz - 0.4, ang_h, 0.8, 1.8, M_WOOD)
        nsz = max(ns_wz + 3.5, safe_z(*ns))
        add_ornate_joseon_gate(bm_gate, ns[0], ns[1], nsz, w=18.0, d=14.0, h_base=4.2, yaw=0.0, wing_walls=False)

        # 3. St. Joseph's Cathedral Twin Gothic Bell Towers (way 28912942, (-328.8, -318.7))
        sj = by_id.get(28912942, {}).get("ctr", (-328.8, -318.7))
        sjz = safe_z(*sj)
        _bm_box(bm_hero, sj[0] - 8.0, sj[1], sjz - 1.5, 48.0, 26.0, 18.0, M_STONE)
        for dy_s in (-9.0, 9.0):
            _bm_box(bm_hero, sj[0] + 18.0, sj[1] + dy_s, sjz - 1.5, 8.0, 8.0, 34.0, M_STONE)
            _add_prism(bm_hero, uv_hero, sj[0] + 18.0, sj[1] + dy_s, sjz + 32.5, 4, 4.8, 0.3, 14.0, mat_i=M_KAWARA, rot=math.pi * 0.25)

        # 4. Hanoi Opera House (way 37933050, (606.3, -815.0))
        op = by_id.get(37933050, {}).get("ctr", (606.3, -815.0))
        opz = safe_z(*op)
        _bm_box(bm_hero, op[0], op[1], opz - 1.5, 58.0, 42.0, 18.0, M_PLASTER)
        _add_local_frustum(bm_hero, uv_hero, op[0], op[1], opz + 16.5, 0.0, 0.0, 0.0, 0.0, 56.0, 40.0, 32.0, 16.0, 10.5, M_KAWARA)
        _bm_box(bm_hero, op[0], op[1], opz + 2.0, 60.0, 8.0, 3.0, M_AMBER)

        # 5. Long Biên Rusted Cantilever Steel Truss Spans (across Red River at (180, 1100))
        for k_lb in range(5):
            lx = -100.0 + k_lb * 145.0
            ly = 970.0 + k_lb * 62.0
            lz = (sample_bridge_z(lx, ly) if sample_bridge_z else None) or (water_z + 12.0)
            _add_oriented_box(bm_hero, lx, ly, lz, lz + 13.0, 0.40, 52.0, 5.2, M_BRICK)

    elif key == "my-kl-petronas":
        # 1. Petronas Twin Towers (452m, ways 137396373 (491.9,735.4) & 137331261 (573.2,805.3)) + Double-Deck Skybridge
        t1 = by_id.get(137396373, {}).get("ctr", (491.9, 735.4))
        t2 = by_id.get(137331261, {}).get("ctr", (573.2, 805.3))
        p_mid = (0.5 * (t1[0] + t2[0]), 0.5 * (t1[1] + t2[1]))
        ptz = min(safe_z(*t1), safe_z(*t2))
        for tx, ty in (t1, t2):
            for k_r, (r_b, r_t, h_s, z_off) in enumerate((
                (23.5, 22.0, 168.0, 0.0),
                (19.0, 17.5, 112.0, 168.0),
                (14.5, 12.5, 72.0, 280.0),
                (10.0, 6.0, 26.0, 352.0),
            )):
                _add_prism(bm_hero, uv_hero, tx, ty, ptz - 2.0 + z_off, 8, r_b, r_t, h_s, mat_i=M_STEEL, rot=0.0)
                _add_prism(bm_hero, uv_hero, tx, ty, ptz - 2.0 + z_off, 8, r_b * 1.02, r_t * 1.02, h_s * 0.96, mat_i=M_GLASS, rot=math.pi / 8.0)
            _add_prism(bm_hero, uv_hero, tx, ty, ptz + 376.0, 12, 4.5, 0.3, 76.0, mat_i=M_MARBLE)
        ang_pt = math.atan2(t2[1] - t1[1], t2[0] - t1[0])
        span_pt = math.hypot(t2[0] - t1[0], t2[1] - t1[1])
        # Double-decker skybridge at 172m + angled V-arch support legs anchored to tower waists at 112m
        _add_oriented_box(bm_hero, p_mid[0], p_mid[1], ptz + 168.0, ptz + 178.0, ang_pt, span_pt * 0.42, 4.2, M_MARBLE)
        for p_base in (t1, t2):
            _add_strut(bm_hero, (p_base[0], p_base[1], ptz + 112.0), (p_mid[0], p_mid[1], ptz + 168.0), 1.4, M_STEEL)

        # 2. Merdeka 118 (678.9m, way 645604854, (-696.4, -1035.3)) — Faceted Glass Massif + Lit Crown Bands
        m118 = by_id.get(645604854, {}).get("ctr", (-696.4, -1035.3))
        m118z = safe_z(*m118)
        for k_m, (r_b, r_t, h_s, z_off, rt) in enumerate((
            (38.0, 32.0, 185.0, 0.0, 0.3),
            (32.0, 23.0, 175.0, 185.0, 0.55),
            (23.0, 11.0, 158.0, 360.0, 0.8),
        )):
            _add_prism(bm_hero, uv_hero, m118[0], m118[1], m118z - 2.0 + z_off, 6, r_b, r_t, h_s, mat_i=M_GLASS, rot=rt)
            _add_prism(bm_hero, uv_hero, m118[0], m118[1], m118z - 2.0 + z_off + h_s - 4.0, 6, r_t + 0.6, r_t + 0.4, 4.5, mat_i=M_CYAN, rot=rt)
        _add_prism(bm_hero, uv_hero, m118[0], m118[1], m118z + 495.0, 6, 15.5, 11.5, 14.0, mat_i=M_AMBER, rot=0.8)
        _add_prism(bm_hero, uv_hero, m118[0] - 5.0, m118[1], m118z + 516.0, 8, 4.2, 0.25, 162.0, mat_i=M_CYAN)

        # 3. KL Tower / Menara Kuala Lumpur (421m, way 546501418, (-360.3, 206.8))
        kl = by_id.get(546501418, {}).get("ctr", (-360.3, 206.8))
        klz = safe_z(*kl)
        _add_prism(bm_hero, uv_hero, kl[0], kl[1], klz - 2.0, 12, 13.0, 6.2, 276.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, kl[0], kl[1], klz + 274.0, 12, 7.0, 20.5, 22.0, mat_i=M_CYAN)
        _add_prism(bm_hero, uv_hero, kl[0], kl[1], klz + 296.0, 12, 20.5, 18.0, 12.0, mat_i=M_AMBER)
        _add_prism(bm_hero, uv_hero, kl[0], kl[1], klz + 308.0, 12, 18.0, 5.5, 18.0, mat_i=M_STEEL)
        _add_prism(bm_hero, uv_hero, kl[0], kl[1], klz + 326.0, 8, 2.8, 0.2, 95.0, mat_i=M_MARBLE)

        # 4. Saloma Link Bridge (way 1237772915, (86.0, 1162.0))
        sl = by_id.get(1237772915, {}).get("ctr", (86.0, 1162.0))
        slz = safe_z(*sl)
        for dx_sl in (-24.0, -8.0, 8.0, 24.0):
            _add_prism(bm_hero, uv_hero, sl[0] + dx_sl, sl[1], slz + 5.0, 8, 6.0, 4.5, 10.0, mat_i=M_RED_GLOW if abs(dx_sl) < 12 else M_CYAN)

    elif key == "jp-fukuoka-momochi":
        # 1. Fukuoka Tower (234m Triangular Mirror Prism, way 772670682, (-466.0, -70.4))
        ft = by_id.get(772670682, {}).get("ctr", (-466.0, -70.4))
        ftz = safe_z(*ft)
        _add_prism(bm_hero, uv_hero, ft[0], ft[1], ftz - 2.0, 3, 28.0, 11.5, 138.0, mat_i=M_GLASS, rot=0.4)
        _add_prism(bm_hero, uv_hero, ft[0], ft[1], ftz + 118.0, 3, 18.0, 16.5, 10.0, mat_i=M_CYAN, rot=0.4)
        _add_prism(bm_hero, uv_hero, ft[0], ft[1], ftz + 136.0, 3, 11.5, 0.4, 98.0, mat_i=M_STEEL, rot=0.4)

        # 2. Mizuho PayPay Dome Fukuoka (way 28445837, (524.3, 144.8), r~106m domed stadium)
        pd = by_id.get(28445837, {}).get("ctr", (524.3, 144.8))
        pdz = max(water_z + 1.0, safe_z(*pd))
        pd_ring_z = min(
            [water_z + 0.5] + [safe_z(pd[0] + 104.0 * math.cos(a), pd[1] + 104.0 * math.sin(a)) for a in (0.0, 0.785, 1.57, 2.356, 3.14, 3.927, 4.712, 5.498)]
        )
        skirt_bot = min(pdz - 10.0, pd_ring_z - 3.5)
        skirt_h = (pdz + 22.0) - skirt_bot
        _add_prism(bm_hero, uv_hero, pd[0], pd[1], skirt_bot, 20, 108.0, 104.0, skirt_h, mat_i=M_GRANITE)
        _add_prism(bm_hero, uv_hero, pd[0], pd[1], pdz + 22.0, 20, 105.0, 103.0, 4.0, mat_i=M_AMBER)
        _add_dome(bm_hero, uv_hero, pd[0], pd[1], pdz + 26.0, 103.0, 44.0, n_sides=20, mat_i=M_STEEL, lantern=False)

        # 3. Marizon Seafront Wedding Pavilion & Pier (way 900420540, (-501.1, 168.4))
        mz = by_id.get(900420540, {}).get("ctr", (-501.1, 168.4))
        _bm_box(bm_hero, mz[0], mz[1], water_z - 1.5, 68.0, 72.0, 4.2, M_SANDSTONE)
        _bm_box(bm_hero, mz[0], mz[1] + 18.0, water_z + 2.7, 34.0, 24.0, 10.5, M_PLASTER)
        _add_local_frustum(bm_hero, uv_hero, mz[0], mz[1] + 18.0, water_z + 13.2, 0.0, 0.0, 0.0, 0.0, 36.0, 26.0, 14.0, 10.0, 6.5, M_BRICK)
        _add_prism(bm_hero, uv_hero, mz[0] - 10.0, mz[1] + 18.0, water_z + 19.5, 6, 4.0, 0.3, 12.0, mat_i=M_BRICK)
