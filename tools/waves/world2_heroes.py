"""Custom Blender 5.0 Hero Landmark geometry for Wave WORLD2 (6 Asia/Silk-Road/MENA Icons).

Covers:
  1. kh-siemreap-angkor      : Angkor Wat 5 Lotus Towers & West Causeway/Gopura, Bayon Face Towers, South Gate
  2. uz-samarkand-registan   : Registan Square Trio (Ulugh Beg, Sher-Dor, Tilya-Kori), Gur-e-Amir Dome, Bibi-Khanym
  3. np-kathmandu-durbar     : Swayambhunath Stupa Golden Spire, Durbar Pagodas (Taleju/Kasthamandap), Dharahara Tower
  4. mn-ulaanbaatar-sukh     : Government Palace & Chinggis Colonnade, Sukhbaatar Statue, Blue Sky Sail, Gandan Temple
  5. ma-marrakech-koutoubia  : Koutoubia 77m Sandstone Minaret & Mosque, Jemaa el-Fnaa Rim, Bahia & El Badi Palaces
  6. jo-amman-citadel        : Citadel Temple of Hercules & Umayyad Dome, Roman Amphitheater Tiers, King Abdullah Mosque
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


def _add_lotus_prang(bm, uv, cx, cy, z0, base_w, h, mat_i=M_SANDSTONE):
    """Multi-tiered corbelled Khmer lotus-bud prang tower."""
    cur_z = z0
    for k in range(5):
        f = k / 5.0
        th = h * (0.24 - f * 0.03)
        rw = max(1.6, base_w * (1.0 - f * 0.72))
        _add_prism(bm, uv, cx, cy, cur_z, 8, rw * 0.72, rw * 0.62, th, mat_i=mat_i, rot=math.pi * 0.125)
        cur_z += th
    _add_prism(bm, uv, cx, cy, cur_z, 8, max(1.2, base_w * 0.18), 0.3, h * 0.14, mat_i=M_GOLD)


def build_world2_heroes(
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

    if key == "kh-siemreap-angkor":
        # 1. Angkor Wat Central Temple Quincunx (rel 1648455 / 12094941 / 1535019, (257.6, -1562.9))
        aw = by_id.get(1648455, {}).get("ctr", (258.0, -1563.0))
        awz = safe_z(*aw)
        _bm_box(bm_hero, aw[0], aw[1], awz - 2.0, 215.0, 195.0, 6.0, M_STONE)
        _bm_box(bm_hero, aw[0], aw[1], awz + 4.0, 138.0, 122.0, 7.5, M_SANDSTONE)
        _bm_box(bm_hero, aw[0], aw[1], awz + 11.5, 82.0, 76.0, 8.5, M_SANDSTONE)
        # Central 65m lotus sanctuary tower + 4 corner quincunx towers
        _add_lotus_prang(bm_hero, uv_hero, aw[0], aw[1], awz + 20.0, 18.0, 45.0, M_SANDSTONE)
        for dx_q, dy_q in ((-28, -26), (28, -26), (-28, 26), (28, 26)):
            _add_lotus_prang(bm_hero, uv_hero, aw[0] + dx_q, aw[1] + dy_q, awz + 20.0, 12.5, 30.0, M_SANDSTONE)
        # West Gopura Entrance & Elevated Stone Causeway across sacred moat
        wg = by_id.get(1092292990, {}).get("ctr", (-292.5, -1556.0))
        wgz = safe_z(*wg)
        _bm_box(bm_hero, wg[0], wg[1], wgz - 2.0, 26.0, 195.0, 9.0, M_SANDSTONE)
        for dy_g in (-52.0, 0.0, 52.0):
            _add_lotus_prang(bm_hero, uv_hero, wg[0], wg[1] + dy_g, wgz + 7.0, 11.0, 22.0, M_SANDSTONE)
        # Sandstone causeway west from Gopura across moat (-292 -> -635) + east to inner temple (-292 -> +155)
        wz_aw = max(water_z, local_water_z_fn(-460.0, -1556.0) if local_water_z_fn else water_z)
        _bm_box(bm_hero, -460.0, -1556.0, wz_aw - 2.5, 340.0, 11.5, 5.2, M_SANDSTONE)
        _bm_box(bm_hero, -70.0, -1559.0, wgz - 1.5, 440.0, 11.5, 4.2, M_SANDSTONE)

        # 2. Bayon Temple of Angkor Thom (rel 6990223, (-609.2, 1640.7))
        by = by_id.get(6990223, {}).get("ctr", (-609.2, 1640.7))
        byz = safe_z(*by)
        _bm_box(bm_hero, by[0], by[1], byz - 2.0, 115.0, 108.0, 8.0, M_STONE)
        _bm_box(bm_hero, by[0], by[1], byz + 6.0, 68.0, 64.0, 9.0, M_SANDSTONE)
        _add_lotus_prang(bm_hero, uv_hero, by[0], by[1], byz + 15.0, 16.0, 32.0, M_SANDSTONE)
        for ang_b in range(8):
            a_r = ang_b * math.pi * 0.25
            _add_lotus_prang(bm_hero, uv_hero, by[0] + math.cos(a_r) * 28.0, by[1] + math.sin(a_r) * 26.0, byz + 12.0, 9.5, 19.0, M_SANDSTONE)

        # 3. Angkor Thom South Gate (way 471873115, (-540.2, 117.6))
        sg = by_id.get(471873115, {}).get("ctr", (-540.2, 117.6))
        sgz = safe_z(*sg)
        _bm_box(bm_hero, sg[0], sg[1], sgz - 2.0, 48.0, 16.0, 10.0, M_STONE)
        _add_lotus_prang(bm_hero, uv_hero, sg[0], sg[1], sgz + 8.0, 12.0, 22.0, M_SANDSTONE)

    elif key == "uz-samarkand-registan":
        # 1. Registan Square Trio (Ulugh Beg (-134.7, -38.4), Sher-Dor (-0.7, -9.0), Tilya-Kori (-82.3, 42.8))
        # Ulugh Beg Madrasah (West)
        ub = by_id.get(2437665, {}).get("ctr", (-134.7, -38.4))
        ubz = safe_z(*ub)
        _bm_box(bm_hero, ub[0], ub[1], ubz - 2.0, 62.0, 68.0, 15.0, M_SANDSTONE)
        _bm_box(bm_hero, ub[0] + 24.0, ub[1], ubz - 2.0, 16.0, 28.0, 34.0, M_CYAN)
        _bm_box(bm_hero, ub[0] + 26.0, ub[1], ubz - 1.0, 13.0, 16.0, 24.0, M_STEEL)
        for dy_u in (-32.0, 32.0):
            _add_prism(bm_hero, uv_hero, ub[0] + 28.0, ub[1] + dy_u, ubz - 2.0, 12, 3.2, 2.5, 36.0, mat_i=M_CYAN)
        # Sher-Dor Madrasah (East)
        sd = by_id.get(2437666, {}).get("ctr", (-0.7, -9.0))
        sdz = safe_z(*sd)
        _bm_box(bm_hero, sd[0], sd[1], sdz - 2.0, 62.0, 68.0, 15.0, M_SANDSTONE)
        _bm_box(bm_hero, sd[0] - 24.0, sd[1], sdz - 2.0, 16.0, 28.0, 34.0, M_CYAN)
        _bm_box(bm_hero, sd[0] - 26.0, sd[1], sdz - 1.0, 13.0, 16.0, 24.0, M_GOLD)
        for dy_s in (-20.0, 20.0):
            _add_dome(bm_hero, uv_hero, sd[0] - 18.0, sd[1] + dy_s, sdz + 13.0, 6.2, 16.0, n_sides=14, mat_i=M_CYAN, lantern=False)
            _add_prism(bm_hero, uv_hero, sd[0] - 28.0, sd[1] + dy_s * 1.6, sdz - 2.0, 12, 3.2, 2.5, 36.0, mat_i=M_CYAN)
        # Tilya-Kori Madrasah (North)
        tk = by_id.get(2437664, {}).get("ctr", (-82.3, 42.8))
        tkz = safe_z(*tk)
        _bm_box(bm_hero, tk[0], tk[1], tkz - 2.0, 74.0, 52.0, 15.0, M_SANDSTONE)
        _bm_box(bm_hero, tk[0], tk[1] - 20.0, tkz - 2.0, 28.0, 14.0, 31.0, M_CYAN)
        _add_dome(bm_hero, uv_hero, tk[0] - 18.0, tk[1] - 14.0, tkz + 13.0, 8.2, 18.0, n_sides=14, mat_i=M_CYAN, lantern=False)

        # 2. Gur-e-Amir Mausoleum Fluted Azure Dome (rel 17849587, (-634.8, -700.5))
        ga = by_id.get(17849587, {}).get("ctr", (-634.8, -700.5))
        gaz = safe_z(*ga)
        _bm_box(bm_hero, ga[0], ga[1], gaz - 2.0, 44.0, 44.0, 16.0, M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, ga[0], ga[1], gaz + 14.0, 16, 10.5, 10.0, 10.0, mat_i=M_MARBLE)
        _add_dome(bm_hero, uv_hero, ga[0], ga[1], gaz + 24.0, 11.2, 18.0, n_sides=16, mat_i=M_CYAN)

        # 3. Bibi-Khanym Mosque Portal & Dome (378.3, 548.1)
        bk = by_id.get(412912312, {}).get("ctr", (378.3, 548.1))
        bkz = safe_z(*bk)
        _bm_box(bm_hero, bk[0], bk[1] + 45.0, bkz - 2.0, 84.0, 96.0, 16.0, M_SANDSTONE)
        _bm_box(bm_hero, bk[0] - 32.0, bk[1] + 45.0, bkz - 2.0, 18.0, 34.0, 38.0, M_CYAN)
        _add_dome(bm_hero, uv_hero, bk[0] + 28.0, bk[1] + 45.0, bkz + 14.0, 14.0, 26.0, n_sides=16, mat_i=M_CYAN, lantern=False)

    elif key == "np-kathmandu-durbar":
        # 1. Swayambhunath Stupa Hilltop White Dome & Golden Harmika (way 201223707, (-1094.4, 827.0))
        sw = by_id.get(201223707, {}).get("ctr", (-1094.4, 827.0))
        swz = safe_z(*sw)
        _add_prism(bm_hero, uv_hero, sw[0], sw[1], swz - 3.0, 16, 28.0, 26.0, 5.0, mat_i=M_STONE)
        _add_dome(bm_hero, uv_hero, sw[0], sw[1], swz + 2.0, 19.0, 15.0, n_sides=16, mat_i=M_MARBLE, lantern=False)
        _bm_box(bm_hero, sw[0], sw[1], swz + 16.0, 7.2, 7.2, 5.5, M_GOLD)
        _add_prism(bm_hero, uv_hero, sw[0], sw[1], swz + 21.5, 12, 4.2, 0.3, 18.0, mat_i=M_GOLD)

        # 2. Kathmandu Durbar Square Multi-Tier Pagodas (Taleju (632.9,-283.7), Kumari (487.7,-422.4), Kasthamandap (420.0,-394.4))
        tl = by_id.get(1414600808, {}).get("ctr", (632.9, -283.7))
        tlz = safe_z(*tl)
        for st_p, sz_p in ((0, 34.0), (1, 26.0), (2, 18.0)):
            _bm_box(bm_hero, tl[0], tl[1], tlz - 2.0 + st_p * 3.5, sz_p, sz_p, 4.0, M_BRICK)
        _bm_box(bm_hero, tl[0], tl[1], tlz + 8.5, 14.0, 14.0, 22.0, M_BRICK)
        for r_z, r_w in ((16.0, 22.0), (23.0, 17.0), (29.5, 12.0)):
            _add_prism(bm_hero, uv_hero, tl[0], tl[1], tlz + r_z, 4, r_w * 0.72, 2.0, 5.5, mat_i=M_KAWARA, rot=math.pi * 0.25)
        _add_prism(bm_hero, uv_hero, tl[0], tl[1], tlz + 34.0, 8, 1.5, 0.2, 5.5, mat_i=M_GOLD)
        km = by_id.get(2688997, {}).get("ctr", (487.7, -422.4))
        kmz = safe_z(*km)
        _bm_box(bm_hero, km[0], km[1], kmz - 2.0, 26.0, 26.0, 14.0, M_BRICK)
        _add_prism(bm_hero, uv_hero, km[0], km[1], kmz + 12.0, 4, 19.0, 4.0, 6.0, mat_i=M_WOOD, rot=math.pi * 0.25)
        ks = by_id.get(183558418, {}).get("ctr", (420.0, -394.4))
        ksz = safe_z(*ks)
        _bm_box(bm_hero, ks[0], ks[1], ksz - 2.0, 22.0, 22.0, 12.0, M_WOOD)
        _add_prism(bm_hero, uv_hero, ks[0], ks[1], ksz + 10.0, 4, 17.0, 2.5, 7.5, mat_i=M_KAWARA, rot=math.pi * 0.25)

        # 3. Dharahara White Tower (node 11622074774, (1051.5, -774.3), 72m)
        dh = by_id.get(11622074774, {}).get("ctr", (1051.5, -774.3))
        dhz = safe_z(*dh)
        _add_prism(bm_hero, uv_hero, dh[0], dh[1], dhz - 2.0, 14, 9.5, 8.5, 6.0, mat_i=M_GRANITE)
        _add_prism(bm_hero, uv_hero, dh[0], dh[1], dhz + 4.0, 14, 6.2, 4.5, 52.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, dh[0], dh[1], dhz + 50.0, 14, 7.5, 7.5, 2.5, mat_i=M_GOLD)
        _add_prism(bm_hero, uv_hero, dh[0], dh[1], dhz + 56.0, 12, 4.2, 0.3, 14.0, mat_i=M_GOLD)

    elif key == "mn-ulaanbaatar-sukh":
        # 1. Government Palace & Chinggis Khan Colonnade (rel 4432623, (171.8, 342.9))
        gp = by_id.get(4432623, {}).get("ctr", (171.8, 342.9))
        gpz = safe_z(*gp)
        _bm_box(bm_hero, gp[0], gp[1], gpz - 2.0, 158.0, 68.0, 25.0, M_MARBLE)
        _bm_box(bm_hero, gp[0], gp[1] + 28.0, gpz + 23.0, 48.0, 26.0, 14.0, M_COPPER)
        _add_dome(bm_hero, uv_hero, gp[0], gp[1] + 28.0, gpz + 37.0, 14.0, 12.0, n_sides=14, mat_i=M_GOLD, lantern=False)
        _bm_box(bm_hero, gp[0], gp[1] - 42.0, gpz - 2.0, 122.0, 24.0, 18.0, M_SANDSTONE)
        for dx_col in range(-54, 55, 12):
            _add_prism(bm_hero, uv_hero, gp[0] + dx_col, gp[1] - 54.0, gpz - 1.5, 8, 1.3, 1.2, 16.5, mat_i=M_MARBLE)
        _bm_box(bm_hero, gp[0], gp[1] - 52.0, gpz - 1.0, 26.0, 20.0, 14.0, M_GOLD)
        # Sukhbaatar Equestrian Monument centering plaza (194.6, 149.8)
        sk = by_id.get(1204976221, {}).get("ctr", (194.6, 149.8))
        skz = safe_z(*sk)
        _add_prism(bm_hero, uv_hero, sk[0], sk[1], skz - 1.0, 8, 11.5, 9.5, 3.2, mat_i=M_GRANITE)
        _bm_box(bm_hero, sk[0], sk[1], skz + 2.2, 9.5, 11.5, 7.5, M_MARBLE)
        _bm_box(bm_hero, sk[0], sk[1], skz + 9.7, 5.2, 7.6, 6.8, M_COPPER)
        for lx_s in (-36.0, 36.0):
            _add_prism(bm_hero, uv_hero, sk[0] + lx_s, sk[1], skz - 0.5, 6, 0.8, 0.6, 6.5, mat_i=M_STEEL)
            _bm_box(bm_hero, sk[0] + lx_s, sk[1], skz + 6.0, 1.4, 1.4, 1.2, M_AMBER)

        # 2. Blue Sky Tower Curved Glass Sail (way 323780637, (276.9, -127.4), 105m)
        bs = by_id.get(323780637, {}).get("ctr", (276.9, -127.4))
        bsz = safe_z(*bs)
        _bm_box(bm_hero, bs[0], bs[1], bsz - 2.0, 44.0, 34.0, 16.0, M_GRANITE)
        for st_b in range(8):
            frac = st_b / 7.0
            _bm_box(
                bm_hero,
                bs[0] - frac * 7.5,
                bs[1],
                bsz + 14.0 + st_b * 11.5,
                36.0 - frac * 21.0,
                24.0 - frac * 9.0,
                12.5,
                M_CYAN if st_b % 2 == 0 else M_GLASS,
            )
            _bm_box(bm_hero, bs[0] - frac * 7.5, bs[1], bsz + 25.0 + st_b * 11.5, 36.5 - frac * 21.0, 24.4 - frac * 9.0, 0.8, M_STEEL)

        # 3. Gandan Monastery Megjid Janraisig Temple ((-1450.0, 465.0))
        gd = by_id.get(611007134, {}).get("ctr", (-1450.0, 465.0))
        gdz = safe_z(*gd)
        _bm_box(bm_hero, gd[0], gd[1], gdz - 2.0, 42.0, 34.0, 26.0, M_MARBLE)
        _add_prism(bm_hero, uv_hero, gd[0], gd[1], gdz + 24.0, 4, 26.0, 13.0, 7.5, mat_i=M_GOLD, rot=math.pi * 0.25)
        _add_prism(bm_hero, uv_hero, gd[0], gd[1], gdz + 31.5, 4, 14.0, 2.0, 8.0, mat_i=M_GOLD, rot=math.pi * 0.25)

    elif key == "ma-marrakech-koutoubia":
        # 1. Koutoubia Mosque & 77m Sandstone Minaret (rel 12255861, (-298.5, -87.8))
        kt = by_id.get(12255861, {}).get("ctr", (-298.5, -87.8))
        ktz = safe_z(*kt)
        _bm_box(bm_hero, kt[0], kt[1], ktz - 2.0, 84.0, 62.0, 14.0, M_BRICK)
        _bm_box(bm_hero, kt[0], kt[1], ktz + 12.0, 78.0, 56.0, 3.5, M_KAWARA)
        _bm_box(bm_hero, kt[0] + 44.0, kt[1] + 24.0, ktz - 2.0, 14.5, 14.5, 56.0, M_SANDSTONE)
        for z_f in (18.0, 34.0, 48.0):
            _bm_box(bm_hero, kt[0] + 44.0, kt[1] + 24.0, ktz + z_f, 15.2, 15.2, 1.8, M_COPPER)
        _bm_box(bm_hero, kt[0] + 44.0, kt[1] + 24.0, ktz + 54.0, 8.8, 8.8, 14.5, M_BRICK)
        _add_dome(bm_hero, uv_hero, kt[0] + 44.0, kt[1] + 24.0, ktz + 68.5, 4.0, 5.5, n_sides=10, mat_i=M_GOLD)
        # Three iconic golden spheres (jamur) spire atop Koutoubia
        for z_sp, r_sp in ((74.0, 1.4), (76.2, 1.1), (78.0, 0.8)):
            _add_prism(bm_hero, uv_hero, kt[0] + 44.0, kt[1] + 24.0, ktz + z_sp, 10, r_sp, r_sp, 1.8, mat_i=M_GOLD)

        # Jemaa el-Fnaa glowing market square stalls adjacent east of Koutoubia (`(-120, -100)`)
        jf_z = safe_z(-120.0, -95.0)
        for kx_m in range(4):
            for ky_m in range(3):
                sx_m = -155.0 + kx_m * 22.0
                sy_m = -115.0 + ky_m * 18.0
                _bm_box(bm_hero, sx_m, sy_m, jf_z, 8.5, 6.5, 3.2, M_VERMILION if (kx_m + ky_m) % 2 == 0 else M_GOLD)
                _bm_box(bm_hero, sx_m, sy_m, jf_z + 1.2, 9.0, 7.0, 0.8, M_AMBER)

        # 2. Bahia Palace Courtyard (rel 7117612, (793.7, -325.7)) & El Badi Palace (rel 3241554, (475.1, -692.1))
        bh = by_id.get(7117612, {}).get("ctr", (793.7, -325.7))
        bhz = safe_z(*bh)
        _bm_box(bm_hero, bh[0], bh[1], bhz - 2.0, 95.0, 75.0, 9.0, M_SANDSTONE)
        _bm_box(bm_hero, bh[0], bh[1], bhz + 6.5, 76.0, 56.0, 2.5, M_COPPER)
        eb = by_id.get(3241554, {}).get("ctr", (475.1, -692.1))
        ebz = safe_z(*eb)
        for dx_e, dy_e, ew, eh in ((0, -68, 128, 12), (0, 68, 128, 12), (-68, 0, 12, 128), (68, 0, 12, 128)):
            _bm_box(bm_hero, eb[0] + dx_e, eb[1] + dy_e, ebz - 2.0, ew, eh, 16.0, M_BRICK)

    elif key == "jo-amman-citadel":
        # 1. Amman Citadel Hill: Temple of Hercules Columns (way 245144085, (886.9, 26.9)) & Umayyad Palace Dome ((762.1, 259.1))
        hc = by_id.get(245144085, {}).get("ctr", (886.9, 26.9))
        hcz = safe_z(*hc)
        _bm_box(bm_hero, hc[0], hc[1], hcz - 3.0, 38.0, 28.0, 6.0, M_SANDSTONE)
        for k_col in range(6):
            cx_c = hc[0] - 12.5 + k_col * 5.0
            _add_prism(bm_hero, uv_hero, cx_c, hc[1] - 10.0, hcz + 3.0, 12, 1.15, 0.95, 13.5, mat_i=M_SANDSTONE)
        _bm_box(bm_hero, hc[0], hc[1] - 10.0, hcz + 16.5, 30.0, 3.2, 2.5, M_MARBLE)
        um = by_id.get(757688579, {}).get("ctr", (762.1, 259.1))
        umz = safe_z(*um)
        _bm_box(bm_hero, um[0], um[1], umz - 2.5, 28.0, 28.0, 11.0, M_SANDSTONE)
        _add_dome(bm_hero, uv_hero, um[0], um[1], umz + 8.5, 10.5, 11.0, n_sides=14, mat_i=M_WOOD, lantern=False)

        # 2. Amman Roman Theater Stepped Amphitheater (way 608094627, (1308.6, -216.1))
        rt = by_id.get(608094627, {}).get("ctr", (1308.6, -216.1))
        rtz = safe_z(*rt)
        for tier in range(6):
            rad_r = 46.0 - tier * 5.5
            _add_prism(bm_hero, uv_hero, rt[0], rt[1], rtz - 2.0 + tier * 4.5, 16, rad_r, rad_r - 2.0, 5.0, mat_i=M_SANDSTONE)
        _bm_box(bm_hero, rt[0] + 18.0, rt[1] + 24.0, rtz - 2.0, 48.0, 10.0, 14.0, M_MARBLE)

        # 3. King Abdullah I Blue Mosque (way 333946090, (-1181.7, 842.0))
        ka = by_id.get(333946090, {}).get("ctr", (-1181.7, 842.0))
        kaz = safe_z(*ka)
        _add_prism(bm_hero, uv_hero, ka[0], ka[1], kaz - 2.5, 8, 34.0, 32.0, 18.0, mat_i=M_MARBLE)
        _add_dome(bm_hero, uv_hero, ka[0], ka[1], kaz + 15.5, 21.0, 26.0, n_sides=16, mat_i=M_CYAN)
        for dx_m in (-36.0, 36.0):
            _add_prism(bm_hero, uv_hero, ka[0] + dx_m, ka[1] + 14.0, kaz - 2.5, 8, 3.6, 2.8, 52.0, mat_i=M_MARBLE)
            _add_dome(bm_hero, uv_hero, ka[0] + dx_m, ka[1] + 14.0, kaz + 49.5, 3.2, 6.0, n_sides=10, mat_i=M_CYAN)
