"""Custom Blender 5.0 Hero Landmark geometry for Wave AM2_KR3 (Ecuador + Americas + 3 Korea Gems).

Covers:
  1. ec-quito-oldtown        : Basílica del Voto Twin 115m Spires, Carondelet & Cathedral, El Panecillo Winged Virgin
  2. ar-buenosaires-obelisk  : Obelisco de Buenos Aires (67.5m), Casa Rosada, Puente de la Mujer Harp Bridge, Teatro Colón
  3. cu-havana-capitol       : El Capitolio 92m Gold-Lantern Dome, Gran Teatro, Edificio Bacardí, Castillo del Morro Lighthouse
  4. kr-gongju-gongsanseong  : Gongsanseong Fortress Walls, Gongbukru & Geumseoru Pavilions, Geumgang Arch Bridge, Muryeong Tombs
  5. kr-namwon-gwanghallu    : Gwanghalluwon Gatehouse, Ojakgyo Four-Arch Stone Bridge, Wanwoljeong Waterside Pavilion
  6. kr-damyang-juknokwon    : Juknokwon Bamboo Grove & Bonghwangru Pavilion, Hyanggyo Bridge, Metasequoia Avenue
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
    _build_arch_bridge,
)
from eu_heroes import _add_dome
from joseon_gates import add_ornate_joseon_gate


def build_am2_kr3_heroes(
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

    if key == "ec-quito-oldtown":
        # 1. Basílica del Voto Nacional Twin 115m Gothic Spires (way 107938444, (589.9, 774.4))
        bs = by_id.get(107938444, {}).get("ctr", (589.9, 774.4))
        bsz = safe_z(*bs)
        _bm_box(bm_hero, bs[0], bs[1], bsz - 3.0, 44.0, 96.0, 34.0, M_STONE)
        for dx_t in (-15.0, 15.0):
            _bm_box(bm_hero, bs[0] + dx_t, bs[1] - 38.0, bsz - 3.0, 12.0, 12.0, 74.0, M_STONE)
            _add_prism(bm_hero, uv_hero, bs[0] + dx_t, bs[1] - 38.0, bsz + 71.0, 4, 6.2, 0.3, 44.0, mat_i=M_SANDSTONE, rot=math.pi * 0.25)
        _add_prism(bm_hero, uv_hero, bs[0], bs[1] + 22.0, bsz + 31.0, 8, 5.5, 0.25, 36.0, mat_i=M_COPPER)

        # 2. Quito Cathedral & Plaza Grande Monument (way 253234080 (-5.4, 123.0) & way 24734054 (46.8, 143.0))
        ct = by_id.get(253234080, {}).get("ctr", (-5.4, 123.0))
        ctz = safe_z(*ct)
        _bm_box(bm_hero, ct[0], ct[1] - 12.0, ctz - 2.0, 76.0, 34.0, 18.0, M_MARBLE)
        for dx_d in (-22.0, 6.0, 26.0):
            _add_dome(bm_hero, uv_hero, ct[0] + dx_d, ct[1] - 12.0, ctz + 16.0, 5.8, 10.0, n_sides=12, mat_i=M_COPPER, lantern=False)
        cr = by_id.get(381053952, {}).get("ctr", (-12.6, 200.0))
        _bm_box(bm_hero, cr[0], cr[1], safe_z(*cr) - 2.0, 62.0, 54.0, 16.0, M_PLASTER)
        _add_prism(bm_hero, uv_hero, 46.8, 158.4, safe_z(46.8, 158.4) - 1.0, 8, 2.2, 1.4, 19.0, mat_i=M_GOLD)
        sf = by_id.get(159408371, {}).get("ctr", (-322.3, 126.6))
        sfz = safe_z(*sf)
        _bm_box(bm_hero, sf[0], sf[1], sfz - 2.0, 78.0, 48.0, 18.0, M_MARBLE)
        for dy_s in (-16.0, 16.0):
            _bm_box(bm_hero, sf[0] + 34.0, sf[1] + dy_s, sfz - 2.0, 8.5, 8.5, 34.0, M_MARBLE)

        # 3. Virgen de El Panecillo Winged Statue (way 302694122, (-676.5, -818.6), hill crest)
        vp = by_id.get(302694122, {}).get("ctr", (-676.5, -818.6))
        vpz = safe_z(*vp)
        _add_prism(bm_hero, uv_hero, vp[0], vp[1], vpz - 3.5, 8, 12.0, 10.5, 16.0, mat_i=M_GRANITE)
        _add_prism(bm_hero, uv_hero, vp[0], vp[1], vpz + 12.5, 12, 5.5, 3.2, 26.0, mat_i=M_STEEL)
        _add_prism(bm_hero, uv_hero, vp[0], vp[1], vpz + 38.5, 12, 2.8, 2.5, 5.0, mat_i=M_GOLD)
        for sgn_w in (-1.0, 1.0):
            _add_strut(bm_hero, Vector((vp[0], vp[1], vpz + 28.0)), Vector((vp[0] + sgn_w * 13.5, vp[1] - 3.0, vpz + 41.0)), rad=1.8, mat_i=M_STEEL)

    elif key == "ar-buenosaires-obelisk":
        # 1. Obelisco de Buenos Aires (way 1332861812, (-881.6, 198.7), 67.5m)
        ob = by_id.get(1332861812, {}).get("ctr", (-881.6, 198.7))
        obz = safe_z(*ob)
        _bm_box(bm_hero, ob[0], ob[1], obz - 1.5, 14.0, 14.0, 3.5, M_GRANITE)
        _add_prism(bm_hero, uv_hero, ob[0], ob[1], obz + 2.0, 4, 4.8, 2.6, 56.0, mat_i=M_MARBLE, rot=math.pi * 0.25)
        _add_prism(bm_hero, uv_hero, ob[0], ob[1], obz + 58.0, 4, 2.6, 0.15, 9.5, mat_i=M_MARBLE, rot=math.pi * 0.25)

        # 2. Casa Rosada (rel 2337969, (153.9, -302.1))
        cr = by_id.get(2337969, {}).get("ctr", (153.9, -302.1))
        crz = safe_z(*cr)
        _bm_box(bm_hero, cr[0], cr[1], crz - 2.0, 74.0, 96.0, 24.0, M_VERMILION)
        _bm_box(bm_hero, cr[0] - 36.0, cr[1], crz + 2.0, 14.0, 48.0, 16.0, M_MARBLE)

        # 3. Puente de la Mujer Cantilevered Harp Bridge (way 307155462, (629.6, -280.1))
        pm = by_id.get(307155462, {}).get("ctr", (629.6, -280.1))
        wz_pm = max(water_z, local_water_z_fn(*pm) if local_water_z_fn else water_z)
        _add_prism(bm_hero, uv_hero, pm[0], pm[1], wz_pm - 2.5, 14, 7.5, 7.0, 9.5, mat_i=M_GRANITE)
        _bm_box(bm_hero, pm[0], pm[1], wz_pm + 5.5, 154.0, 8.5, 2.4, M_MARBLE)
        mast_base = Vector((pm[0] - 10.0, pm[1], wz_pm + 6.5))
        mast_top = Vector((pm[0] + 22.0, pm[1], wz_pm + 42.0))
        _add_strut(bm_hero, mast_base, mast_top, rad=1.8, mat_i=M_MARBLE)
        for k_w in range(9):
            fx_w = pm[0] + 10.0 + k_w * 7.5
            _add_strut(bm_hero, mast_base.lerp(mast_top, 0.45 + k_w * 0.065), Vector((fx_w, pm[1], wz_pm + 6.5)), rad=0.22, mat_i=M_STEEL)

        # 4. Teatro Colón (way 23633911, (-1035.8, 493.0))
        tc = by_id.get(23633911, {}).get("ctr", (-1035.8, 493.0))
        tcz = safe_z(*tc)
        _bm_box(bm_hero, tc[0], tc[1], tcz - 2.0, 106.0, 60.0, 24.0, M_SANDSTONE)
        _add_dome(bm_hero, uv_hero, tc[0], tc[1], tcz + 22.0, 15.0, 12.0, n_sides=14, mat_i=M_COPPER, lantern=False)

    elif key == "cu-havana-capitol":
        # 1. El Capitolio Nacional (rel 12639209, (-327.1, -697.0), 92m Rotunda Dome)
        cp = by_id.get(12639209, {}).get("ctr", (-327.1, -697.0))
        cpz = safe_z(*cp)
        _bm_box(bm_hero, cp[0], cp[1], cpz - 2.0, 64.0, 195.0, 26.0, M_SANDSTONE)
        _bm_box(bm_hero, cp[0] - 28.0, cp[1], cpz - 2.0, 18.0, 52.0, 30.0, M_MARBLE)
        _add_prism(bm_hero, uv_hero, cp[0], cp[1], cpz + 24.0, 16, 17.5, 16.5, 22.0, mat_i=M_MARBLE)
        _add_dome(bm_hero, uv_hero, cp[0], cp[1], cpz + 46.0, 16.5, 44.0, n_sides=16, mat_i=M_GOLD)

        # 2. Gran Teatro de La Habana (rel 19355360, (-309.7, -513.3)) & Edificio Bacardí (way 40705994, (-58.1, -286.1))
        gt = by_id.get(19355360, {}).get("ctr", (-309.7, -513.3))
        gtz = safe_z(*gt)
        _bm_box(bm_hero, gt[0], gt[1], gtz - 2.0, 72.0, 68.0, 24.0, M_MARBLE)
        for dx_g, dy_g in ((-30, -28), (30, -28), (-30, 28), (30, 28)):
            _add_dome(bm_hero, uv_hero, gt[0] + dx_g, gt[1] + dy_g, gtz + 22.0, 5.5, 14.0, n_sides=10, mat_i=M_COPPER, lantern=False)
        bc = by_id.get(40705994, {}).get("ctr", (-58.1, -286.1))
        bcz = safe_z(*bc)
        _bm_box(bm_hero, bc[0], bc[1], bcz - 2.0, 36.0, 30.0, 24.0, M_BRICK)
        _bm_box(bm_hero, bc[0], bc[1], bcz + 22.0, 16.0, 16.0, 22.0, M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, bc[0], bc[1], bcz + 44.0, 8, 6.5, 0.3, 12.0, mat_i=M_GOLD)

        # 3. Castillo del Morro & Lighthouse Harbor Watchtower (way 23918434 (-24.8, 992.1) & 242669481 (-71.9, 971.6))
        mr = by_id.get(23918434, {}).get("ctr", (-24.8, 992.1))
        mrz = safe_z(*mr)
        _bm_box(bm_hero, mr[0], mr[1], water_z - 2.5, 118.0, 96.0, max(16.0, mrz + 14.0 - water_z), M_SANDSTONE)
        lt = by_id.get(242669481, {}).get("ctr", (-71.9, 971.6))
        ltz = max(mrz + 8.0, safe_z(*lt))
        _add_prism(bm_hero, uv_hero, lt[0], lt[1], ltz - 2.0, 14, 4.6, 3.4, 30.0, mat_i=M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, lt[0], lt[1], ltz + 28.0, 12, 3.2, 3.2, 4.5, mat_i=M_AMBER)

    elif key == "kr-gongju-gongsanseong":
        # 1. 공산성 성곽 + 공북루 (506.8, 353.7) & 금서루 (283.5, 330.2)
        wall_pts = [
            (283.5, 330.2), (380.0, 365.0), (506.8, 353.7), (680.0, 290.0),
            (745.0, 120.0), (620.0, -90.0), (420.0, -145.0), (275.0, 65.0), (283.5, 330.2),
        ]
        for k in range(len(wall_pts) - 1):
            a = Vector(wall_pts[k])
            b = Vector(wall_pts[k + 1])
            mid = a.lerp(b, 0.5)
            ang = math.atan2(b.y - a.y, b.x - a.x)
            ln = (b - a).length
            zm = safe_z(mid.x, mid.y)
            z_low = min(safe_z(a.x, a.y), safe_z(b.x, b.y)) - 3.5
            _add_oriented_box(bm_hero, mid.x, mid.y, z_low, zm + 6.5, ang, ln * 0.5, 2.2, M_GRANITE)
        gb = by_id.get(558784320, {}).get("ctr", (506.8, 353.7))
        add_ornate_joseon_gate(bm_gate, gb[0], gb[1], safe_z(*gb) - 0.5, w=18.0, d=12.0, h_base=5.5, yaw=0.05, wing_walls=True)
        gs = by_id.get(157482717, {}).get("ctr", (283.5, 330.2))
        add_ornate_joseon_gate(bm_gate, gs[0], gs[1], safe_z(*gs) - 0.5, w=16.0, d=10.0, h_base=4.8, yaw=1.4, wing_walls=True)

        # 2. 금강교 트러스 철교 (OSM way 1455100118: (275, 536) -> (562, 966))
        gg_pts = by_id.get(1455100118, {}).get("pts") or [(275.0, 536.0), (562.0, 966.0)]
        _build_arch_bridge(bm_hero, gg_pts, arch_h=22.0, arch_mat_i=M_STEEL, sample_bridge_z=sample_bridge_z, fallback_deck_z=water_z + 9.0, half_w=4.5, n_hangers=15)

        # 3. 무령왕릉 · 송산리 고분군 봉분 (node 364709499, (-632.1, 71.5))
        ml = by_id.get(364709499, {}).get("ctr", (-632.1, 71.5))
        for dx_t, dy_t, tr in ((0.0, 0.0, 14.0), (-36.0, 18.0, 11.0), (-24.0, -28.0, 10.5), (34.0, -14.0, 9.5)):
            tx_t, ty_t = ml[0] + dx_t, ml[1] + dy_t
            tz_t = safe_z(tx_t, ty_t)
            _add_dome(bm_hero, uv_hero, tx_t, ty_t, tz_t - 2.5, tr, tr * 0.72, n_sides=16, mat_i=M_COPPER, lantern=False)

    elif key == "kr-namwon-gwanghallu":
        # 1. 광한루원: 연지 (-114.4, -9.7), 광한루 (-108.6, 49.5), 완월정 (-128.9, -63.1), 오작교 (-148.6, 16.8)
        gh = by_id.get(666037082, {}).get("ctr", (-108.6, 49.5))
        add_ornate_joseon_gate(bm_gate, gh[0], gh[1], safe_z(*gh) - 0.5, w=24.0, d=14.0, h_base=4.8, yaw=0.0, wing_walls=False)
        ww = by_id.get(666037085, {}).get("ctr", (-128.9, -63.1))
        wz_pond = max(water_z, local_water_z_fn(-114.4, -9.7) if local_water_z_fn else water_z)
        _add_prism(bm_hero, uv_hero, ww[0], ww[1], wz_pond - 2.5, 12, 11.5, 11.0, 4.5, mat_i=M_GRANITE)
        add_ornate_joseon_gate(bm_gate, ww[0], ww[1], wz_pond + 1.8, w=14.0, d=12.0, h_base=3.8, yaw=0.0, wing_walls=False)
        # 오작교 Stone Arched Causeway spanning perched 연지 pond (-140.4, 44.8) -> (-156.8, -11.1)
        p_o0, p_o1 = Vector((-140.4, 44.8)), Vector((-156.8, -11.1))
        ang_o = math.atan2(p_o1.y - p_o0.y, p_o1.x - p_o0.x)
        for ko in range(7):
            uo = (ko + 0.5) / 7.0
            po = p_o0.lerp(p_o1, uo)
            hz_o = wz_pond + 2.2 + 2.0 * math.sin(math.pi * uo)
            _add_oriented_box(bm_hero, po.x, po.y, wz_pond - 2.2, hz_o, ang_o, 4.6, 2.4, M_GRANITE)
        # 요천 승월교 Arch Footbridge (way 134103834, (432.4, 89.0))
        sw_pts = by_id.get(134103834, {}).get("pts") or [(385.0, 137.0), (480.0, 41.0)]
        _build_arch_bridge(bm_hero, sw_pts, arch_h=12.0, arch_mat_i=M_MARBLE, sample_bridge_z=sample_bridge_z, fallback_deck_z=water_z + 5.5, half_w=3.6, n_hangers=9)

    elif key == "kr-damyang-juknokwon":
        # 1. 죽녹원 봉황루 (-841.6, 160.0) & 한옥촌 (-920, 790) & 향교교 (-955, 3) -> (-887, 67)
        bh = by_id.get(597198283, {}).get("ctr", (-841.6, 160.0))
        add_ornate_joseon_gate(bm_gate, bh[0], bh[1], safe_z(*bh) - 0.5, w=18.0, d=14.0, h_base=4.2, yaw=0.2, wing_walls=False)
        for hx_d, hy_d in ((-930.0, 792.0), (-836.0, 787.0), (-900.0, 772.0)):
            add_ornate_joseon_gate(bm_gate, hx_d, hy_d, safe_z(hx_d, hy_d) - 0.5, w=12.0, d=9.0, h_base=3.2, yaw=0.0, wing_walls=False)
        hy_pts = by_id.get(143940479, {}).get("pts") or [(-955.6, 3.7), (-887.3, 67.4)]
        _build_arch_bridge(bm_hero, hy_pts, arch_h=8.5, arch_mat_i=M_SANDSTONE, sample_bridge_z=sample_bridge_z, fallback_deck_z=water_z + 5.0, half_w=3.8, n_hangers=7)
        # Slender natural clustered bamboo culm accents on 죽녹원 hillside (avoiding trails/roads)
        for ib in range(28):
            bx = -1020.0 + (ib % 7) * 46.0 + (ib % 3) * 9.0
            by = 280.0 + (ib // 7) * 85.0 + (ib % 2) * 14.0
            bz = safe_z(bx, by)
            for dsx, dsy in ((-1.1, -0.6), (0.9, 0.8), (0.0, -1.2)):
                _add_prism(bm_hero, uv_hero, bx + dsx, by + dsy, bz - 1.0, 6, 0.28, 0.16, 12.0 + (ib % 3) * 2.5, mat_i=M_COPPER)
            _add_prism(bm_hero, uv_hero, bx, by, bz + 9.5, 8, 2.2, 0.9, 4.5, mat_i=M_COPPER)

        # 2. 메타세쿼이아 가로수길 (way 325114434: (558.5, -90.1) -> (1903.8, 848.5), planted ±10.5m outside road shoulder)
        p_m0 = Vector((610.0, -54.0))
        p_m1 = Vector((1560.0, 608.0))
        dir_m = (p_m1 - p_m0).normalized()
        perp_m = Vector((-dir_m.y, dir_m.x))
        for km in range(24):
            u_m = km / 23.0
            pm = p_m0.lerp(p_m1, u_m)
            for sgn_m in (-1.0, 1.0):
                tx_m = pm.x + perp_m.x * (10.5 * sgn_m)
                ty_m = pm.y + perp_m.y * (10.5 * sgn_m)
                tz_m = safe_z(tx_m, ty_m)
                _add_prism(bm_hero, uv_hero, tx_m, ty_m, tz_m - 1.5, 8, 0.55, 0.35, 8.0, mat_i=M_WOOD)
                _add_prism(bm_hero, uv_hero, tx_m, ty_m, tz_m + 5.5, 10, 3.8, 0.4, 15.5, mat_i=M_COPPER)
