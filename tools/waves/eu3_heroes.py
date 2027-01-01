"""Custom Blender 5.0 Hero Landmark geometry for Wave EU3 (6 European Classics).

Covers:
  1. ch-zurich-limmat      : Grossmünster Twin Towers, Fraumünster Teal Needle, St. Peter Clock Spire
  2. be-bruges-belfry      : Belfry of Bruges (83m Octagonal Crown), Church of Our Lady (115m Brick Spire), Stadhuis
  3. dk-copenhagen-nyhavn  : Nyhavn Colorful Gables & Tall-Masted Ships, Amalienborg & Marmorkirken Dome, Opera
  4. is-reykjavik-hallgrim : Hallgrímskirkja Basalt Column Wings (74.5m), Harpa Glass Honeycomb, Sun Voyager Keel
  5. ru-moscow-kremlin     : St. Basil's 9 Onion Domes, Spasskaya Kremlin Wall/Star, GUM, Christ the Saviour Gold Domes
  6. pl-krakow-wawel       : Sukiennice Cloth Hall, St. Mary's Asymmetric Twin Towers, Wawel Castle & Gold Dome, Barbican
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


def build_eu3_heroes(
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

    if key == "ch-zurich-limmat":
        # 1. Grossmünster Twin Romanesque Towers (way 36916418, (157.3, 7.1), 62m)
        gm = by_id.get(36916418, {}).get("ctr", (157.3, 7.1))
        gmz = safe_z(*gm)
        _bm_box(bm_hero, gm[0] + 6.0, gm[1], gmz - 2.0, 52.0, 32.0, 22.0, M_SANDSTONE)
        for dy_g in (-12.5, 12.5):
            _bm_box(bm_hero, gm[0] - 18.0, gm[1] + dy_g, gmz - 2.0, 12.0, 12.0, 44.0, M_SANDSTONE)
            _add_prism(bm_hero, uv_hero, gm[0] - 18.0, gm[1] + dy_g, gmz + 42.0, 8, 5.8, 5.2, 10.0, mat_i=M_MARBLE)
            _add_dome(bm_hero, uv_hero, gm[0] - 18.0, gm[1] + dy_g, gmz + 52.0, 5.4, 10.5, n_sides=8, mat_i=M_BRICK, cross_mat=M_GOLD)

        # 2. Fraumünster Teal Copper Spire (way 89967877, (-60.1, -27.4), 85m)
        fm = by_id.get(89967877, {}).get("ctr", (-60.1, -27.4))
        fmz = safe_z(*fm)
        _bm_box(bm_hero, fm[0], fm[1], fmz - 2.0, 54.0, 26.0, 20.0, M_SANDSTONE)
        _bm_box(bm_hero, fm[0] + 18.0, fm[1], fmz - 2.0, 11.0, 11.0, 38.0, M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, fm[0] + 18.0, fm[1], fmz + 36.0, 8, 5.5, 0.25, 48.0, mat_i=M_COPPER)

        # 3. St. Peter Church Europe's Largest Clock Tower (way 24701951, (-95.2, 124.4), 64m)
        sp = by_id.get(24701951, {}).get("ctr", (-95.2, 124.4))
        spz = safe_z(*sp)
        _bm_box(bm_hero, sp[0], sp[1], spz - 2.0, 42.0, 24.0, 19.0, M_PLASTER)
        _bm_box(bm_hero, sp[0] + 14.0, sp[1], spz - 2.0, 12.0, 12.0, 42.0, M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, sp[0] + 19.8, sp[1], spz + 33.0, 16, 4.4, 4.4, 0.8, mat_i=M_AMBER)
        _add_prism(bm_hero, uv_hero, sp[0] + 14.0, sp[1], spz + 40.0, 8, 5.6, 0.3, 24.0, mat_i=M_BRICK)

    elif key == "be-bruges-belfry":
        # 1. Belfry of Bruges / Belfort (way 182727710, (-50.0, 191.6), 83m) & Markt Flemish Guildhalls
        bf = by_id.get(182727710, {}).get("ctr", (-50.0, 191.6))
        bfz = safe_z(*bf)
        _bm_box(bm_hero, bf[0], bf[1], bfz - 2.0, 72.0, 58.0, 18.0, M_BRICK)
        for dx_g in (-26.0, 0.0, 26.0):
            _add_prism(bm_hero, uv_hero, bf[0] + dx_g, bf[1] - 22.0, bfz + 16.0, 4, 8.0, 1.0, 7.0, mat_i=M_SANDSTONE, rot=math.pi * 0.25)
        _bm_box(bm_hero, bf[0], bf[1] + 20.0, bfz - 2.0, 18.0, 18.0, 58.0, M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, bf[0], bf[1] + 29.3, bfz + 44.0, 16, 4.2, 4.2, 0.6, mat_i=M_AMBER)
        _add_prism(bm_hero, uv_hero, bf[0], bf[1] + 20.0, bfz + 56.0, 8, 7.2, 6.2, 24.0, mat_i=M_MARBLE)
        for dx_c in (-8.0, 8.0):
            for dy_c in (-8.0, 8.0):
                _add_prism(bm_hero, uv_hero, bf[0] + dx_c, bf[1] + 20.0 + dy_c, bfz + 56.0, 6, 1.5, 0.2, 12.0, mat_i=M_GOLD)
        # Stepped colorful Flemish guildhalls framing Markt plaza north facade
        guild_mats = (M_BRICK, M_AMBER, M_SANDSTONE, M_VERMILION, M_MARBLE)
        for kg in range(6):
            gx = bf[0] - 42.0 + kg * 16.5
            gy = bf[1] + 92.0
            gz = safe_z(gx, gy)
            _bm_box(bm_hero, gx, gy, gz - 1.5, 14.5, 16.0, 16.0 + (kg % 2) * 3.0, guild_mats[kg % len(guild_mats)])
            _add_prism(bm_hero, uv_hero, gx, gy, gz + 14.5 + (kg % 2) * 3.0, 4, 9.2, 0.8, 7.5, mat_i=M_GOLD if kg == 2 else guild_mats[kg % len(guild_mats)], rot=math.pi * 0.25)

        # 2. Stadhuis Gothic Town Hall (way 825379781, (114.0, 179.8))
        sh = by_id.get(825379781, {}).get("ctr", (114.0, 179.8))
        shz = safe_z(*sh)
        _bm_box(bm_hero, sh[0], sh[1], shz - 2.0, 42.0, 58.0, 22.0, M_MARBLE)
        _bm_box(bm_hero, sh[0], sh[1], shz + 20.0, 38.0, 54.0, 4.0, M_COPPER)
        for dy_s in (-24.0, 0.0, 24.0):
            _add_prism(bm_hero, uv_hero, sh[0] - 18.0, sh[1] + dy_s, shz + 20.0, 6, 2.2, 0.2, 13.0, mat_i=M_GOLD)

        # 3. Church of Our Lady (way 92235134, (-79.1, -201.4), 115.5m brick tower)
        ol = by_id.get(92235134, {}).get("ctr", (-79.1, -201.4))
        olz = safe_z(*ol)
        _bm_box(bm_hero, ol[0], ol[1], olz - 2.0, 82.0, 52.0, 24.0, M_BRICK)
        for bx_f in (-20.0, 0.0, 20.0):
            _bm_box(bm_hero, ol[0] + bx_f, ol[1], olz - 2.0, 4.5, 58.0, 20.0, M_SANDSTONE)
        _bm_box(bm_hero, ol[0] - 28.0, ol[1], olz - 2.0, 18.0, 18.0, 68.0, M_BRICK)
        _add_prism(bm_hero, uv_hero, ol[0] - 28.0, ol[1], olz + 66.0, 8, 7.5, 0.3, 49.0, mat_i=M_COPPER)

        # 4. St. Salvator's Cathedral (rel 13261411, (-274.4, -114.2))
        ss = by_id.get(13261411, {}).get("ctr", (-274.4, -114.2))
        ssz = safe_z(*ss)
        _bm_box(bm_hero, ss[0], ss[1], ssz - 2.0, 88.0, 46.0, 24.0, M_BRICK)
        _bm_box(bm_hero, ss[0] - 32.0, ss[1], ssz - 2.0, 18.0, 18.0, 62.0, M_STONE)
        _add_prism(bm_hero, uv_hero, ss[0] - 32.0, ss[1], ssz + 60.0, 8, 7.2, 0.3, 28.0, mat_i=M_COPPER)

    elif key == "dk-copenhagen-nyhavn":
        # 1. Nyhavn Canal Colorful Gables & Historic Tall-Mast Boats (north bank along x=20..240, y=-15)
        colors_ny = [M_VERMILION, M_AMBER, M_COPPER, M_SANDSTONE, M_BRICK, M_CYAN]
        wz_ny = max(water_z, local_water_z_fn(80.0, -56.0) if local_water_z_fn else water_z)
        for idx_g in range(10):
            gx = 22.0 + idx_g * 22.0
            gy = -10.0 - idx_g * 1.4
            gz = max(wz_ny + 1.0, safe_z(gx, gy))
            c_mat = colors_ny[idx_g % len(colors_ny)]
            _bm_box(bm_hero, gx, gy, gz - 1.5, 19.5, 16.0, 15.0 + (idx_g % 3) * 2.5, c_mat)
            _add_oriented_box(bm_hero, gx, gy, gz + 13.5 + (idx_g % 3) * 2.5, gz + 19.5 + (idx_g % 3) * 2.5, 0.0, 8.8, 7.2, M_KAWARA)
        # Moored wooden canal ships with vertical rigging masts
        for sx_b in (55.0, 125.0, 195.0):
            sy_b = -46.0 - (sx_b - 55.0) * 0.12
            _add_oriented_box(bm_hero, sx_b, sy_b, wz_ny - 0.5, wz_ny + 2.5, -0.1, 13.0, 3.6, M_WOOD)
            _add_prism(bm_hero, uv_hero, sx_b, sy_b, wz_ny + 2.0, 8, 0.35, 0.15, 22.0, mat_i=M_GOLD)

        # 2. Amalienborg 4 Royal Wings (way 378106484, (255.2, 382.5)) & Marmorkirken Marble Dome (way 25524833, (33.7, 498.1))
        am = by_id.get(378106484, {}).get("ctr", (255.2, 382.5))
        amz = safe_z(*am)
        for dx_a, dy_a, ang_a in ((-48, 48, 0.78), (48, 48, -0.78), (-48, -48, -0.78), (48, -48, 0.78)):
            _add_oriented_box(bm_hero, am[0] + dx_a, am[1] + dy_a, amz - 2.0, amz + 18.0, ang_a, 28.0, 11.0, M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, am[0], am[1], amz, 8, 4.0, 3.5, 11.0, mat_i=M_COPPER)
        mk = by_id.get(25524833, {}).get("ctr", (33.7, 498.1))
        mkz = safe_z(*mk)
        _add_prism(bm_hero, uv_hero, mk[0], mk[1], mkz - 2.0, 16, 26.0, 25.0, 32.0, mat_i=M_MARBLE)
        _add_dome(bm_hero, uv_hero, mk[0], mk[1], mkz + 30.0, 23.0, 48.0, n_sides=16, mat_i=M_COPPER)

        # 3. Copenhagen Opera House Cantilever Disc grounded on Deep Stone Holmen Wharf & East/South Island Quay
        op = by_id.get(1088494374, {}).get("ctr", (738.1, 147.6))
        opz = max(wz_ny + 1.5, safe_z(*op))
        pier_top = opz + 3.0
        _bm_box(bm_hero, op[0] + 10.0, op[1] - 12.0, wz_ny - 12.0, 176.0, 156.0, pier_top - (wz_ny - 12.0) - 0.8, M_GRANITE)
        _bm_box(bm_hero, op[0] + 10.0, op[1] - 12.0, pier_top - 1.2, 172.0, 152.0, 1.4, M_SANDSTONE)
        _bm_box(bm_hero, op[0] + 98.0, op[1] - 25.0, wz_ny - 10.0, 68.0, 92.0, pier_top - (wz_ny - 10.0), M_GRANITE)
        _bm_box(bm_hero, op[0] + 14.0, op[1], pier_top - 0.5, 96.0, 82.0, 26.0, M_GLASS)
        _add_prism(bm_hero, uv_hero, op[0] - 8.0, op[1], pier_top, 16, 28.0, 28.0, 22.0, mat_i=M_GOLD)
        _bm_box(bm_hero, op[0] - 10.0, op[1], pier_top + 24.5, 138.0, 92.0, 4.5, M_MARBLE)

        # 4. Christiansborg Palace Tower (way 25992657, (-654.0, -552.3), 106m)
        cb = by_id.get(25992657, {}).get("ctr", (-654.0, -552.3))
        cbz = safe_z(*cb)
        _bm_box(bm_hero, cb[0], cb[1], cbz - 2.0, 140.0, 125.0, 24.0, M_GRANITE)
        _bm_box(bm_hero, cb[0] + 18.0, cb[1], cbz - 2.0, 18.0, 18.0, 62.0, M_GRANITE)
        _add_prism(bm_hero, uv_hero, cb[0] + 18.0, cb[1], cbz + 60.0, 8, 7.2, 0.4, 44.0, mat_i=M_COPPER)

    elif key == "is-reykjavik-hallgrim":
        # 1. Hallgrímskirkja Expressionist Stepped Basalt Column Church (rel 6184378, (207.0, -410.3), 74.5m)
        hg = by_id.get(6184378, {}).get("ctr", (207.0, -410.3))
        hgz = safe_z(*hg)
        _bm_box(bm_hero, hg[0] + 14.0, hg[1], hgz - 2.5, 42.0, 24.0, 20.0, M_MARBLE)
        _bm_box(bm_hero, hg[0] - 14.0, hg[1], hgz - 2.5, 11.5, 12.0, 74.5, M_MARBLE)
        for st_k in range(1, 7):
            off_y = st_k * 4.2
            h_col = max(14.0, 66.0 - st_k * 8.6)
            for sgn_y in (-1.0, 1.0):
                _bm_box(bm_hero, hg[0] - 14.0 + st_k * 2.4, hg[1] + sgn_y * off_y, hgz - 2.5, 8.5, 3.8, h_col, M_PLASTER)

        # 2. Harpa Basalt Honeycomb Glass Concert Hall (way 108335182, (-87.7, 542.3), 43m)
        hp = by_id.get(108335182, {}).get("ctr", (-87.7, 542.3))
        hpz = max(water_z + 1.5, safe_z(*hp))
        _bm_box(bm_hero, hp[0], hp[1], hpz - 2.5, 96.0, 72.0, 28.0, M_GLASS)
        _bm_box(bm_hero, hp[0] - 18.0, hp[1] + 8.0, hpz - 2.5, 48.0, 42.0, 42.0, M_CYAN)
        _bm_box(bm_hero, hp[0] + 22.0, hp[1] - 12.0, hpz + 4.0, 32.0, 34.0, 30.0, M_AMBER)

        # 3. Sun Voyager / Sólfar Stainless Viking Vessel (node 295480918, (424.2, 234.6))
        sv = by_id.get(295480918, {}).get("ctr", (424.2, 234.6))
        svz = max(water_z + 0.8, safe_z(*sv))
        _add_prism(bm_hero, uv_hero, sv[0], sv[1], svz - 1.5, 16, 12.0, 11.5, 2.2, mat_i=M_GRANITE)
        _add_strut(bm_hero, Vector((sv[0] - 8.5, sv[1], svz + 1.5)), Vector((sv[0] + 9.0, sv[1], svz + 3.2)), rad=0.65, mat_i=M_STEEL)
        for rx_r in (-5.0, -1.5, 2.0, 5.5):
            _add_strut(bm_hero, Vector((sv[0] + rx_r, sv[1], svz + 2.0)), Vector((sv[0] + rx_r, sv[1] - 3.4, svz + 6.8)), rad=0.30, mat_i=M_STEEL)
            _add_strut(bm_hero, Vector((sv[0] + rx_r, sv[1], svz + 2.0)), Vector((sv[0] + rx_r, sv[1] + 3.4, svz + 6.8)), rad=0.30, mat_i=M_STEEL)

    elif key == "ru-moscow-kremlin":
        # 1. St. Basil's Cathedral 9 Onion Domes (rel 3030568, (346.1, 219.9), 65m)
        sb = by_id.get(3030568, {}).get("ctr", (346.1, 219.9))
        sbz = safe_z(*sb)
        _add_prism(bm_hero, uv_hero, sb[0], sb[1], sbz - 2.0, 8, 22.0, 21.0, 12.0, mat_i=M_BRICK)
        _add_prism(bm_hero, uv_hero, sb[0], sb[1], sbz + 10.0, 8, 8.0, 1.5, 42.0, mat_i=M_MARBLE)
        _add_dome(bm_hero, uv_hero, sb[0], sb[1], sbz + 52.0, 4.5, 13.0, n_sides=12, mat_i=M_GOLD)
        onion_specs = [
            (13.5, 0.0, 32.0, M_VERMILION), (-13.5, 0.0, 32.0, M_COPPER),
            (0.0, 13.5, 32.0, M_GOLD), (0.0, -13.5, 32.0, M_CYAN),
            (9.8, 9.8, 25.0, M_AMBER), (-9.8, 9.8, 25.0, M_VERMILION),
            (-9.8, -9.8, 25.0, M_COPPER), (9.8, -9.8, 25.0, M_GOLD),
        ]
        for dx_o, dy_o, h_o, m_o in onion_specs:
            _add_prism(bm_hero, uv_hero, sb[0] + dx_o, sb[1] + dy_o, sbz + 9.0, 8, 4.8, 4.2, h_o - 9.0, mat_i=M_BRICK)
            _add_dome(bm_hero, uv_hero, sb[0] + dx_o, sb[1] + dy_o, sbz + h_o, 5.4, 9.5, n_sides=12, mat_i=m_o)

        # 2. Spasskaya Clock Tower & Red Brick Kremlin Wall (rel 1360656, (245.3, 227.9), 71m)
        sp = by_id.get(1360656, {}).get("ctr", (245.3, 227.9))
        spz = safe_z(*sp)
        _bm_box(bm_hero, sp[0], sp[1], spz - 2.0, 18.0, 18.0, 38.0, M_BRICK)
        _add_prism(bm_hero, uv_hero, sp[0], sp[1], spz + 36.0, 8, 7.2, 6.4, 14.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, sp[0], sp[1], spz + 50.0, 8, 6.6, 0.4, 18.0, mat_i=M_COPPER)
        _add_prism(bm_hero, uv_hero, sp[0], sp[1], spz + 69.5, 5, 2.2, 0.3, 3.8, mat_i=M_RED_GLOW)
        # Red Square Kremlin Wall (Spasskaya (245,228) -> Nikolskaya (205,565)) + Senatskaya & Nikolskaya Towers
        _add_oriented_box(bm_hero, 225.0, 396.5, spz - 2.0, spz + 14.0, math.atan2(337.0, -40.0), 171.0, 3.2, M_BRICK)
        _bm_box(bm_hero, 225.0, 396.5, spz - 2.0, 13.0, 13.0, 26.0, M_BRICK)
        _add_prism(bm_hero, uv_hero, 225.0, 396.5, spz + 24.0, 8, 5.2, 0.3, 14.0, mat_i=M_COPPER)
        _bm_box(bm_hero, 205.0, 565.0, spz - 2.0, 16.0, 16.0, 34.0, M_BRICK)
        _add_prism(bm_hero, uv_hero, 205.0, 565.0, spz + 32.0, 8, 6.2, 5.4, 10.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, 205.0, 565.0, spz + 42.0, 8, 5.6, 0.3, 20.0, mat_i=M_COPPER)
        _add_prism(bm_hero, uv_hero, 205.0, 565.0, spz + 63.0, 5, 1.8, 0.3, 3.2, mat_i=M_RED_GLOW)

        # 3. Articulated Grand Kremlin Palace & Kremlin Senate Neoclassical Rotunda (rel 225033 & 1359233)
        gk = by_id.get(225033, {}).get("ctr", (-107.3, -1.3))
        gkz = safe_z(*gk)
        _bm_box(bm_hero, gk[0], gk[1], gkz - 2.5, 128.0, 54.0, 9.0, M_GRANITE)
        _bm_box(bm_hero, gk[0], gk[1], gkz + 6.5, 124.0, 50.0, 16.0, M_SANDSTONE)
        _bm_box(bm_hero, gk[0], gk[1] - 25.5, gkz + 9.0, 108.0, 2.2, 11.0, M_AMBER)
        for px_k in range(-48, 49, 16):
            _bm_box(bm_hero, gk[0] + px_k, gk[1] - 26.0, gkz + 6.5, 3.2, 3.0, 17.0, M_MARBLE)
        _bm_box(bm_hero, gk[0], gk[1], gkz + 22.5, 118.0, 44.0, 4.5, M_COPPER)
        _add_dome(bm_hero, uv_hero, gk[0], gk[1], gkz + 26.5, 9.5, 16.0, n_sides=12, mat_i=M_GOLD)
        sn = by_id.get(1359233, {}).get("ctr", (71.2, 306.4))
        snz = safe_z(*sn)
        _bm_box(bm_hero, sn[0], sn[1], snz - 2.0, 72.0, 72.0, 19.0, M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, sn[0], sn[1], snz + 17.0, 16, 15.0, 14.0, 9.0, mat_i=M_MARBLE)
        _add_dome(bm_hero, uv_hero, sn[0], sn[1], snz + 26.0, 14.5, 18.0, n_sides=16, mat_i=M_COPPER)
        # Ivan the Great Bell Tower (81m white limestone tiers & golden onion cupola at (44.5, 24.0))
        ibz = safe_z(44.5, 24.0)
        _add_prism(bm_hero, uv_hero, 44.5, 24.0, ibz - 2.0, 12, 8.2, 7.6, 36.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, 44.5, 24.0, ibz + 34.0, 12, 6.8, 6.2, 20.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, 44.5, 24.0, ibz + 54.0, 12, 5.2, 4.8, 12.0, mat_i=M_PLASTER)
        _add_dome(bm_hero, uv_hero, 44.5, 24.0, ibz + 66.0, 6.0, 14.0, n_sides=12, mat_i=M_GOLD)

        # 4. Cathedral of Christ the Saviour (rel 7314898, (-763.5, -698.2), 103m)
        cs = by_id.get(7314898, {}).get("ctr", (-763.5, -698.2))
        csz = safe_z(*cs)
        _bm_box(bm_hero, cs[0], cs[1], csz - 3.0, 92.0, 92.0, 48.0, M_MARBLE)
        _add_dome(bm_hero, uv_hero, cs[0], cs[1], csz + 45.0, 21.0, 52.0, n_sides=16, mat_i=M_GOLD)
        for dx_c, dy_c in ((-26, -26), (26, -26), (-26, 26), (26, 26)):
            _add_dome(bm_hero, uv_hero, cs[0] + dx_c, cs[1] + dy_c, csz + 45.0, 8.2, 24.0, n_sides=12, mat_i=M_GOLD)

    elif key == "pl-krakow-wawel":
        # 1. Sukiennice Cloth Hall (way 23256528, (24.9, 466.4))
        sk = by_id.get(23256528, {}).get("ctr", (24.9, 466.4))
        skz = safe_z(*sk)
        _bm_box(bm_hero, sk[0], sk[1], skz - 2.0, 48.0, 108.0, 20.0, M_SANDSTONE)
        _bm_box(bm_hero, sk[0], sk[1], skz + 18.0, 32.0, 96.0, 6.0, M_GOLD)
        # Adjacent Gothic Town Hall Tower (West of Sukiennice)
        _bm_box(bm_hero, sk[0] - 42.0, sk[1] - 38.0, skz - 2.0, 14.0, 14.0, 48.0, M_BRICK)
        _add_prism(bm_hero, uv_hero, sk[0] - 42.0, sk[1] - 38.0, skz + 46.0, 8, 6.5, 0.3, 22.0, mat_i=M_COPPER)

        # 2. St. Mary's Basilica Asymmetric Twin Towers (way 26195267, (176.3, 460.9), 82m & 69m)
        sm = by_id.get(26195267, {}).get("ctr", (176.3, 460.9))
        smz = safe_z(*sm)
        _bm_box(bm_hero, sm[0] + 10.0, sm[1], smz - 2.0, 68.0, 30.0, 26.0, M_BRICK)
        # Taller Hejnalica tower (north) + Gold Crown Spire
        _bm_box(bm_hero, sm[0] - 26.0, sm[1] + 10.0, smz - 2.0, 12.0, 12.0, 56.0, M_BRICK)
        _add_prism(bm_hero, uv_hero, sm[0] - 26.0, sm[1] + 10.0, smz + 54.0, 8, 5.6, 0.3, 26.0, mat_i=M_KAWARA)
        _add_prism(bm_hero, uv_hero, sm[0] - 26.0, sm[1] + 10.0, smz + 67.0, 8, 3.6, 3.8, 2.5, mat_i=M_GOLD)
        # Lower south tower
        _bm_box(bm_hero, sm[0] - 26.0, sm[1] - 10.0, smz - 2.0, 12.0, 12.0, 50.0, M_BRICK)
        _add_dome(bm_hero, uv_hero, sm[0] - 26.0, sm[1] - 10.0, smz + 48.0, 5.2, 18.0, n_sides=10, mat_i=M_COPPER)

        # 3. Wawel Royal Castle & Cathedral Sigismund Gold Dome (rel 2270819 (-27.6, -331.7) & way 85151350)
        ww = by_id.get(2270819, {}).get("ctr", (-27.6, -331.7))
        wwz = safe_z(*ww)
        _bm_box(bm_hero, ww[0], ww[1], wwz - 3.5, 92.0, 86.0, 24.0, M_SANDSTONE)
        _bm_box(bm_hero, ww[0], ww[1], wwz + 20.5, 94.0, 88.0, 4.0, M_BRICK)
        wc = by_id.get(85151350, {}).get("ctr", (-107.1, -315.1))
        wcz = safe_z(*wc)
        _bm_box(bm_hero, wc[0], wc[1], wcz - 3.0, 52.0, 38.0, 24.0, M_STONE)
        _add_dome(bm_hero, uv_hero, wc[0] - 4.0, wc[1] - 10.0, wcz + 20.0, 6.8, 13.0, n_sides=12, mat_i=M_GOLD)
        _add_prism(bm_hero, uv_hero, wc[0] + 18.0, wc[1] + 12.0, wcz + 22.0, 8, 5.5, 0.3, 34.0, mat_i=M_COPPER)

        # 4. St. Florian Barbican Round Bastion (rel 13562708, (330.4, 889.7))
        bb = by_id.get(13562708, {}).get("ctr", (330.4, 889.7))
        _add_prism(bm_hero, uv_hero, bb[0], bb[1], safe_z(*bb) - 2.0, 16, 17.5, 17.0, 14.0, mat_i=M_BRICK)
