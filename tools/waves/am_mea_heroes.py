"""High-craft Blender hero monuments for Americas (am) & MEA/Oceania (mea) Waves:
  1. us-dc-mall        : U.S. Capitol Dome & Wings, 169.3m Washington Monument Obelisk, Lincoln Memorial Colonade, Jefferson Memorial Dome, White House South Portico
  2. us-chicago-loop   : Willis Tower 9-Tube Bundled Grid + 527m Twin Spires, 346m Aon Center, Marina City Corncob Twins, Mirrored Cloud Gate & River Drawbridges
  3. ca-toronto-cn     : 553m CN Tower Y-Buttressed Shaft & Glowing Observation Pod, Rogers Centre Clamshell Bowl, Gooderham Red-Brick Flatiron & Green Copper Turret
  4. mx-cdmx-zocalo    : Catedral Metropolitana Twin Towers, Aztec Templo Mayor Pyramid, Palacio de Bellas Artes Gold Dome, 182m Torre Latino, Revolution Monument & Golden Angel of Independence
  5. pe-cusco-plaza    : Cusco Renaissance Cathedral, La Compania Baroque Church, Zigzag Sacsayhuaman Megalithic Walls & Cristo Blanco, Qorikancha Sun Temple Curve
  6. za-capetown-table : Green Point Stadium Bowl, V&A Waterfront Zeitz MOCAA Glass Silo & Red Clocktower, Green Point Striped Lighthouse & Signal Hill Lookouts
  7. qa-doha-westbay   : I.M. Pei Museum of Islamic Art Island, 238m Burj Doha Diagrid Bullet, 195m Tornado Hourglass Tower, Twin 245m Palm Towers & Al-Fanar Spiral Minaret
  8. nz-auckland-sky   : 328m Sky Tower Triple-Pod Needle, 180m PwC/Commercial Bay Towers, Edwardian Red-Brick Ferry Building & Viaduct Harbour Bascule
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
from eu_heroes import _add_dome, _find_by_name


def _find_by_tag_near(by_id, key, val, nx, ny, max_d=450.0):
    best = None
    best_d = max_d
    for item in by_id.values():
        t = item["el"].get("tags", {})
        if t.get(key) != val:
            continue
        cx, cy = item["ctr"]
        d = math.hypot(cx - nx, cy - ny)
        if d < best_d:
            best_d = d
            best = item
    return best


def build_am_mea_heroes(
    key, osm_elements, latlon_to_xy, bm_hero, uv_hero, bm_gate, bm_rails,
    safe_z, sample_elev, water_z, local_water_z_fn, hero_mats, rail_mats, sample_bridge_z=None,
):
    by_id = _osm_index(osm_elements, latlon_to_xy)

    if key == "us-dc-mall":
        # 1. U.S. Capitol (way 66418809, (1834.7, 35.2), 87.6m)
        cp = by_id.get(66418809, {}).get("ctr", (1834.7, 35.2))
        cpz = safe_z(*cp)
        _bm_box(bm_hero, cp[0], cp[1], cpz - 2.0, 58.0, 210.0, 24.0, M_MARBLE)
        _bm_box(bm_hero, cp[0], cp[1], cpz + 22.0, 44.0, 62.0, 12.0, M_MARBLE)
        _add_prism(bm_hero, uv_hero, cp[0], cp[1], cpz + 32.0, 16, 20.5, 19.5, 18.0, mat_i=M_MARBLE)
        _add_dome(bm_hero, uv_hero, cp[0], cp[1], cpz + 50.0, 19.0, 28.0, n_sides=16, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, cp[0], cp[1], cpz + 78.0, 8, 2.2, 0.4, 10.0, mat_i=M_GOLD)

        # 2. Washington Monument (way 766761337, (-450.6, -2.1), 169.3m)
        wm = by_id.get(766761337, {}).get("ctr", (-450.6, -2.1))
        wmz = safe_z(*wm)
        _add_prism(bm_hero, uv_hero, wm[0], wm[1], wmz - 1.5, 4, 12.0, 7.6, 152.0, mat_i=M_MARBLE, rot=math.pi * 0.25)
        _add_prism(bm_hero, uv_hero, wm[0], wm[1], wmz + 150.5, 4, 7.6, 0.25, 17.5, mat_i=M_GRANITE, rot=math.pi * 0.25)
        _bm_box(bm_hero, wm[0], wm[1], wmz + 148.0, 7.0, 7.0, 1.8, M_RED_GLOW)

        # 3. Lincoln Memorial (way 398769543, (-1737.5, -21.2))
        lm = by_id.get(398769543, {}).get("ctr", (-1737.5, -21.2))
        lmz = safe_z(*lm)
        _bm_box(bm_hero, lm[0], lm[1], lmz - 2.0, 44.0, 66.0, 4.5, M_GRANITE)
        _bm_box(bm_hero, lm[0], lm[1], lmz + 2.5, 28.0, 46.0, 15.0, M_MARBLE)
        for iy_l in range(-22, 23, 5):
            for ix_l in (-17.5, 17.5):
                _add_prism(bm_hero, uv_hero, lm[0] + ix_l, lm[1] + iy_l, lmz + 2.5, 8, 1.0, 0.85, 14.5, mat_i=M_MARBLE)
        _bm_box(bm_hero, lm[0], lm[1], lmz + 17.0, 38.0, 56.0, 4.2, M_MARBLE)
        _bm_box(bm_hero, lm[0] + 5.0, lm[1], lmz + 5.0, 10.0, 12.0, 6.0, M_AMBER)

        # 4. Jefferson Memorial (way 248460669, (-568.3, -896.5))
        jm = by_id.get(248460669, {}).get("ctr", (-568.3, -896.5))
        jmz = max(water_z + 1.0, safe_z(*jm))
        _add_prism(bm_hero, uv_hero, jm[0], jm[1], jmz - 2.0, 18, 32.0, 30.0, 4.5, mat_i=M_GRANITE)
        _add_prism(bm_hero, uv_hero, jm[0], jm[1], jmz + 2.5, 16, 22.0, 21.5, 15.0, mat_i=M_MARBLE)
        _add_dome(bm_hero, uv_hero, jm[0], jm[1], jmz + 17.5, 21.5, 14.0, n_sides=16, mat_i=M_MARBLE, lantern=False)

        # 5. White House (-585.0, 915.0)
        whz = safe_z(-585.0, 915.0)
        _bm_box(bm_hero, -585.0, 915.0, whz - 1.5, 54.0, 28.0, 19.0, M_MARBLE)
        _add_prism(bm_hero, uv_hero, -585.0, 899.0, whz - 1.0, 12, 11.0, 11.0, 18.0, mat_i=M_MARBLE)
        _bm_box(bm_hero, -585.0, 915.0, whz + 4.0, 18.0, 29.0, 3.0, M_AMBER)

    elif key == "us-chicago-loop":
        # 1. Willis Tower (way 380868216, (-621.0, -534.1), 442m roof / 527m antennas)
        wt = by_id.get(380868216, {}).get("ctr", (-621.0, -534.1))
        wtz = safe_z(*wt)
        tubes = [
            (-1, -1, 205), (1, 1, 205),
            (-1, 1, 270), (1, -1, 270),
            (0, -1, 366), (1, 0, 366), (0, 1, 366),
            (-1, 0, 442), (0, 0, 442),
        ]
        for gx, gy, gh in tubes:
            _bm_box(bm_hero, wt[0] + gx * 22.0, wt[1] + gy * 22.0, wtz - 2.0, 21.6, 21.6, gh, M_KAWARA)
            _bm_box(bm_hero, wt[0] + gx * 22.0, wt[1] + gy * 22.0, wtz + gh - 3.0, 21.8, 21.8, 1.5, M_AMBER)
        for sx_a in (-13.0, 13.0):
            _add_prism(bm_hero, uv_hero, wt[0] - 8.0 + sx_a, wt[1], wtz + 440.0, 8, 2.5, 0.25, 85.0, mat_i=M_MARBLE)
            _add_prism(bm_hero, uv_hero, wt[0] - 8.0 + sx_a, wt[1], wtz + 522.0, 6, 1.2, 0.2, 5.0, mat_i=M_RED_GLOW)

        # 2. Aon Center (way 64388609, (573.0, 197.4), 346m)
        ac = by_id.get(64388609, {}).get("ctr", (573.0, 197.4))
        acz = safe_z(*ac)
        _bm_box(bm_hero, ac[0], ac[1], acz - 2.0, 56.0, 38.0, 346.0, M_MARBLE)

        # 3. Marina City Twin Corncob Towers (ways 1177923716 (-52.6, 496.5), 284822929 (2.6, 524.3))
        for wid, df in ((1177923716, (-52.6, 496.5)), (284822929, (2.6, 524.3))):
            mc = by_id.get(wid, {}).get("ctr", df)
            mcz = safe_z(*mc)
            _add_prism(bm_hero, uv_hero, mc[0], mc[1], mcz - 2.0, 16, 19.0, 19.0, 58.0, mat_i=M_GRANITE)
            _add_prism(bm_hero, uv_hero, mc[0], mc[1], mcz + 56.0, 16, 17.5, 17.2, 122.0, mat_i=M_MARBLE)

        # 4. Cloud Gate ("The Bean", way 137060274, (428.4, -90.6))
        cg = by_id.get(137060274, {}).get("ctr", (428.4, -90.6))
        cgz = safe_z(*cg)
        _bm_box(bm_hero, cg[0], cg[1], cgz - 0.5, 28.0, 22.0, 1.5, M_GRANITE)
        _add_prism(bm_hero, uv_hero, cg[0], cg[1], cgz + 2.5, 14, 10.5, 8.5, 9.5, mat_i=M_STEEL)

    elif key == "ca-toronto-cn":
        # 1. CN Tower (way 32742038, (-128.7, -100.6), 553.3m)
        cn = by_id.get(32742038, {}).get("ctr", (-128.7, -100.6))
        cnz = safe_z(*cn)
        _add_prism(bm_hero, uv_hero, cn[0], cn[1], cnz - 2.0, 6, 22.0, 8.2, 336.0, mat_i=M_GRANITE)
        _add_prism(bm_hero, uv_hero, cn[0], cn[1], cnz + 334.0, 16, 10.0, 24.5, 11.0, mat_i=M_GLASS)
        _add_prism(bm_hero, uv_hero, cn[0], cn[1], cnz + 345.0, 16, 24.5, 24.0, 6.5, mat_i=M_CYAN)
        _add_prism(bm_hero, uv_hero, cn[0], cn[1], cnz + 351.5, 16, 24.0, 9.0, 11.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, cn[0], cn[1], cnz + 362.5, 10, 8.2, 5.2, 84.0, mat_i=M_GRANITE)
        _add_prism(bm_hero, uv_hero, cn[0], cn[1], cnz + 446.5, 14, 9.5, 7.5, 11.0, mat_i=M_RED_GLOW)
        _add_prism(bm_hero, uv_hero, cn[0], cn[1], cnz + 457.5, 8, 4.0, 0.25, 96.0, mat_i=M_MARBLE)

        # 2. Rogers Centre (way 7969701, (-298.8, -190.2), 254x244m)
        rc = by_id.get(7969701, {}).get("ctr", (-298.8, -190.2))
        rcz = safe_z(*rc)
        _add_prism(bm_hero, uv_hero, rc[0], rc[1], rcz - 2.0, 20, 108.0, 106.0, 32.0, mat_i=M_GRANITE)
        _add_dome(bm_hero, uv_hero, rc[0], rc[1], rcz + 30.0, 104.0, 48.0, n_sides=20, mat_i=M_STEEL, lantern=False)

        # 3. Gooderham "Flatiron" Building (way 300884214, (911.2, 548.5))
        gb = by_id.get(300884214, {}).get("ctr", (911.2, 548.5))
        gbz = safe_z(*gb)
        _add_prism(bm_hero, uv_hero, gb[0], gb[1], gbz - 1.5, 3, 21.0, 21.0, 21.0, mat_i=M_BRICK, rot=0.1)
        _add_prism(bm_hero, uv_hero, gb[0] - 11.0, gb[1], gbz + 19.5, 8, 3.2, 0.3, 8.5, mat_i=M_COPPER)

    elif key == "mx-cdmx-zocalo":
        # 1. Catedral Metropolitana (way 862852010, (1621.2, 382.6)) & Templo Mayor (way 1423783282, (1768.8, 437.7))
        ct = by_id.get(862852010, {}).get("ctr", (1621.2, 382.6))
        ctz = safe_z(*ct)
        _bm_box(bm_hero, ct[0], ct[1], ctz - 1.5, 62.0, 105.0, 26.0, M_SANDSTONE)
        for dx_c in (-18.0, 18.0):
            _bm_box(bm_hero, ct[0] + dx_c, ct[1] - 45.0, ctz + 24.5, 11.0, 11.0, 32.0, M_SANDSTONE)
            _add_dome(bm_hero, uv_hero, ct[0] + dx_c, ct[1] - 45.0, ctz + 56.5, 5.5, 8.5, n_sides=10, mat_i=M_COPPER)
        _add_dome(bm_hero, uv_hero, ct[0], ct[1], ctz + 24.5, 14.0, 16.0, n_sides=12, mat_i=M_COPPER)

        tm = by_id.get(1423783282, {}).get("ctr", (1768.8, 437.7))
        tmz = safe_z(*tm)
        for kt in range(4):
            _bm_box(bm_hero, tm[0], tm[1], tmz - 1.0 + kt * 5.2, 66.0 - kt * 11.0, 62.0 - kt * 10.0, 5.2, M_STONE)
        _bm_box(bm_hero, tm[0] - 8.0, tm[1], tmz + 19.5, 12.0, 12.0, 8.0, M_VERMILION)
        _bm_box(bm_hero, tm[0] + 8.0, tm[1], tmz + 19.5, 12.0, 12.0, 8.0, M_CYAN)

        # 2. Palacio de Bellas Artes (way 157051087, (758.0, 488.0)) & Torre Latino (way 1095452896, (832.0, 322.3))
        ba = by_id.get(157051087, {}).get("ctr", (758.0, 488.0))
        baz = safe_z(*ba)
        _bm_box(bm_hero, ba[0], ba[1], baz - 1.5, 68.0, 88.0, 22.0, M_MARBLE)
        _add_dome(bm_hero, uv_hero, ba[0], ba[1], baz + 20.5, 16.0, 24.0, n_sides=14, mat_i=M_GOLD)

        tl = by_id.get(1095452896, {}).get("ctr", (832.0, 322.3))
        tlz = safe_z(*tl)
        for kl_b, (wb, hb, zb) in enumerate(((36, 105, 0), (28, 32, 105), (18, 22, 137))):
            _bm_box(bm_hero, tl[0], tl[1], tlz - 1.5 + zb, wb, wb, hb, M_GLASS)
        _add_prism(bm_hero, uv_hero, tl[0], tl[1], tlz + 157.0, 8, 2.2, 0.25, 25.0, mat_i=M_MARBLE)

        # 3. Monumento a la Revolución (way 158032450, (-643.0, 576.3)) & Ángel de la Independencia (node 11875045317, (-2012.3, -444.9))
        mr = by_id.get(158032450, {}).get("ctr", (-643.0, 576.3))
        mrz = safe_z(*mr)
        for dx_m, dy_m in ((-14, -14), (14, -14), (-14, 14), (14, 14)):
            _bm_box(bm_hero, mr[0] + dx_m, mr[1] + dy_m, mrz - 1.5, 12.0, 12.0, 32.0, M_SANDSTONE)
        _bm_box(bm_hero, mr[0], mr[1], mrz + 30.5, 40.0, 40.0, 9.0, M_SANDSTONE)
        _add_dome(bm_hero, uv_hero, mr[0], mr[1], mrz + 39.5, 18.0, 26.0, n_sides=14, mat_i=M_COPPER)

        ag = by_id.get(11875045317, {}).get("ctr", (-2012.3, -444.9))
        agz = safe_z(*ag)
        _add_prism(bm_hero, uv_hero, ag[0], ag[1], agz - 1.5, 12, 16.0, 12.0, 9.0, mat_i=M_GRANITE)
        _add_prism(bm_hero, uv_hero, ag[0], ag[1], agz + 7.5, 12, 3.8, 2.8, 36.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, ag[0], ag[1], agz + 43.5, 8, 2.4, 0.5, 8.5, mat_i=M_GOLD)

    elif key == "pe-cusco-plaza":
        # 1. Catedral del Cusco (way 448924553, (119.5, -195.8)) & La Compañía (way 23799161, (111.3, -345.7))
        cc = by_id.get(448924553, {}).get("ctr", (119.5, -195.8))
        ccz = safe_z(*cc)
        _bm_box(bm_hero, cc[0], cc[1], ccz - 1.5, 76.0, 52.0, 16.0, M_BRICK)
        for dy_t in (-18.0, 18.0):
            _bm_box(bm_hero, cc[0] - 32.0, cc[1] + dy_t, ccz + 14.5, 10.0, 10.0, 14.0, M_SANDSTONE)
            _add_dome(bm_hero, uv_hero, cc[0] - 32.0, cc[1] + dy_t, ctz_c := ccz + 28.5, 5.2, 6.5, n_sides=10, mat_i=M_BRICK)

        cj = by_id.get(23799161, {}).get("ctr", (111.3, -345.7))
        cjz = safe_z(*cj)
        _bm_box(bm_hero, cj[0], cj[1], cjz - 1.5, 48.0, 32.0, 16.0, M_SANDSTONE)
        for dx_j in (-12.0, 12.0):
            _bm_box(bm_hero, cj[0] + dx_j, cj[1] + 12.0, cjz + 14.5, 8.5, 8.5, 16.0, M_SANDSTONE)

        # 2. Sacsayhuamán Megalithic Terraces (way 689230841, (-333.1, 683.7)) & Cristo Blanco (4746310711, (98.7, 549.3))
        ss = by_id.get(689230841, {}).get("ctr", (-333.1, 683.7))
        ssz = safe_z(*ss)
        for tier in range(3):
            for kz in range(-5, 6):
                wx = ss[0] + kz * 24.0
                wy = ss[1] + tier * 16.0 + (4.0 if kz % 2 == 0 else -4.0)
                wz_s = safe_z(wx, wy)
                _add_oriented_box(bm_hero, wx, wy, wz_s - 2.0, wz_s + 5.5, 0.45 if kz % 2 == 0 else -0.45, 14.0, 4.0, M_STONE)

        cb = by_id.get(4746310711, {}).get("ctr", (98.7, 549.3))
        cbz = safe_z(*cb)
        _add_prism(bm_hero, uv_hero, cb[0], cb[1], cbz - 1.5, 10, 4.5, 3.8, 4.0, mat_i=M_GRANITE)
        _add_prism(bm_hero, uv_hero, cb[0], cb[1], cbz + 2.5, 10, 2.2, 1.8, 12.0, mat_i=M_MARBLE)
        _bm_box(bm_hero, cb[0], cb[1], cbz + 11.5, 11.0, 2.0, 2.0, M_MARBLE)

        # 3. Qorikancha (node 803941090, (417.7, -641.4))
        qk = by_id.get(803941090, {}).get("ctr", (417.7, -641.4))
        qkz = safe_z(*qk)
        _add_prism(bm_hero, uv_hero, qk[0], qk[1], qkz - 2.5, 16, 23.0, 22.0, 9.5, mat_i=M_STONE)
        _bm_box(bm_hero, qk[0] + 2.5, qk[1], qkz + 7.0, 22.0, 18.0, 9.5, M_PLASTER)

    elif key == "za-capetown-table":
        # 1. Cape Town / DHL Stadium (relation 8706182, (13.5, 839.3))
        st_item = by_id.get(8706182) or _find_by_tag_near(by_id, "leisure", "stadium", 13.5, 839.3, max_d=450.0)
        st = st_item["ctr"] if st_item else (13.5, 839.3)
        stz = max(water_z + 0.5, safe_z(*st))
        _add_prism(bm_hero, uv_hero, st[0], st[1], stz - 2.0, 24, 142.0, 136.0, 38.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, st[0], st[1], stz + 36.0, 24, 140.0, 92.0, 10.0, mat_i=M_GLASS)
        _add_prism(bm_hero, uv_hero, st[0], st[1], stz + 20.0, 24, 143.0, 143.0, 4.5, mat_i=M_AMBER)

        # 2. Zeitz MOCAA Grain Silos (way 36852808, (1099.7, 285.0)) & V&A Clock Tower (way 8035456, (1060.6, 437.5))
        zm = by_id.get(36852808, {}).get("ctr", (1099.7, 285.0))
        zmz = max(water_z + 0.5, safe_z(*zm))
        _bm_box(bm_hero, zm[0], zm[1], zmz - 1.5, 48.0, 36.0, 38.0, M_GRANITE)
        _bm_box(bm_hero, zm[0], zm[1], zmz + 36.5, 38.0, 28.0, 18.0, M_GLASS)

        ct = by_id.get(8035456, {}).get("ctr", (1060.6, 437.5))
        ctz = max(water_z + 0.5, safe_z(*ct))
        _bm_box(bm_hero, ct[0] + 15.0, ct[1], ctz - 1.0, 10.0, 10.0, 22.0, M_BRICK)
        _add_prism(bm_hero, uv_hero, ct[0] + 15.0, ct[1], ctz + 21.0, 4, 6.5, 0.3, 9.0, mat_i=M_KAWARA, rot=math.pi * 0.25)

        # 3. Green Point Red-White Striped Lighthouse (way 134572381, (-1024.2, 1066.3))
        gp = by_id.get(134572381, {}).get("ctr", (-1024.2, 1066.3))
        gpz = max(water_z + 0.5, safe_z(*gp))
        _bm_box(bm_hero, gp[0], gp[1], gpz - 1.0, 12.0, 12.0, 12.0, M_VERMILION)
        _bm_box(bm_hero, gp[0], gp[1], gpz + 11.0, 12.0, 12.0, 10.0, M_MARBLE)
        _add_prism(bm_hero, uv_hero, gp[0], gp[1], gpz + 21.0, 10, 4.5, 3.8, 4.0, mat_i=M_AMBER)

    elif key == "qa-doha-westbay":
        # 1. Museum of Islamic Art (island building near (860, -450))
        mia_item = _find_by_tag_near(by_id, "tourism", "museum", 920.0, -460.0, max_d=450.0)
        ma = mia_item["ctr"] if mia_item else (880.0, -440.0)
        _add_prism(bm_hero, uv_hero, ma[0], ma[1], water_z - 2.0, 8, 62.0, 56.0, 4.5, mat_i=M_SANDSTONE)
        _bm_box(bm_hero, ma[0], ma[1], water_z + 2.5, 68.0, 68.0, 22.0, M_MARBLE)
        _bm_box(bm_hero, ma[0], ma[1], water_z + 24.5, 42.0, 42.0, 16.0, M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, ma[0], ma[1], water_z + 40.5, 8, 13.0, 9.0, 9.0, mat_i=M_GOLD)

        # 2. Burj Doha / Doha Tower (way 153463305, (-317.7, 1662.6), 238m diagrid bullet)
        bd = by_id.get(153463305, {}).get("ctr", (-317.7, 1662.6))
        bdz = safe_z(*bd)
        _add_prism(bm_hero, uv_hero, bd[0], bd[1], bdz - 2.0, 16, 24.0, 22.0, 158.0, mat_i=M_STEEL)
        _add_dome(bm_hero, uv_hero, bd[0], bd[1], bdz + 156.0, 22.0, 44.0, n_sides=16, mat_i=M_AMBER, cross_mat=M_CYAN)
        _add_prism(bm_hero, uv_hero, bd[0], bd[1], bdz + 200.0, 8, 2.0, 0.2, 38.0, mat_i=M_CYAN)

        # 3. Tornado Tower (way 152653058, (-354.8, 1870.2), 195m hourglass hyperboloid)
        tt = by_id.get(152653058, {}).get("ctr", (-354.8, 1870.2))
        ttz = safe_z(*tt)
        _add_prism(bm_hero, uv_hero, tt[0], tt[1], ttz - 2.0, 16, 27.0, 16.5, 98.0, mat_i=M_GLASS)
        _add_prism(bm_hero, uv_hero, tt[0], tt[1], ttz + 96.0, 16, 16.5, 25.0, 96.0, mat_i=M_GLASS)
        _add_prism(bm_hero, uv_hero, tt[0], tt[1], ttz + 190.0, 16, 25.2, 24.0, 4.0, mat_i=M_CYAN)

        # 4. Twin Palm Towers (ways 153463375 (-539.3, 1755.9), 153463378 (-414.5, 1762.3), 245m)
        for pid, dpt in ((153463375, (-539.3, 1755.9)), (153463378, (-414.5, 1762.3))):
            pt_c = by_id.get(pid, {}).get("ctr", dpt)
            pt_z = safe_z(*pt_c)
            _add_prism(bm_hero, uv_hero, pt_c[0], pt_c[1], pt_z - 2.0, 6, 21.0, 15.0, 225.0, mat_i=M_GLASS)
            _add_prism(bm_hero, uv_hero, pt_c[0], pt_c[1], pt_z + 223.0, 6, 14.5, 0.5, 22.0, mat_i=M_MARBLE)

        # 5. Al-Fanar Spiral Mosque Minaret & Souq Waqif (355.3, -1501.1 / (203.8, -1563.2))
        fz = safe_z(355.3, -1501.1)
        for ks in range(6):
            r_f = 9.0 - ks * 1.15
            _add_prism(bm_hero, uv_hero, 355.3, -1501.1, fz - 1.5 + ks * 5.2, 12, r_f, r_f * 0.88, 5.2, mat_i=M_SANDSTONE)
        _add_dome(bm_hero, uv_hero, 355.3, -1501.1, fz + 29.5, 3.2, 5.0, n_sides=10, mat_i=M_GOLD, lantern=False)

    elif key == "nz-auckland-sky":
        # 1. Sky Tower (way 1173272336, (-117.2, -219.1), 328m)
        sk = by_id.get(1173272336, {}).get("ctr", (-117.2, -219.1))
        skz = safe_z(*sk)
        _add_prism(bm_hero, uv_hero, sk[0], sk[1], skz - 2.0, 12, 14.0, 7.2, 186.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, sk[0], sk[1], skz + 184.0, 16, 14.5, 16.5, 16.0, mat_i=M_GLASS)
        _add_prism(bm_hero, uv_hero, sk[0], sk[1], skz + 200.0, 16, 16.5, 15.5, 5.0, mat_i=M_CYAN)
        _add_prism(bm_hero, uv_hero, sk[0], sk[1], skz + 205.0, 12, 11.0, 8.5, 22.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, sk[0], sk[1], skz + 227.0, 8, 3.8, 0.25, 101.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, sk[0], sk[1], skz + 260.0, 8, 4.2, 3.2, 8.0, mat_i=M_RED_GLOW)

        # 2. Ferry Building (way 23904427, (304.8, 387.4))
        fb = by_id.get(23904427, {}).get("ctr", (304.8, 387.4))
        fbz = max(water_z + 0.5, safe_z(*fb))
        _bm_box(bm_hero, fb[0], fb[1], fbz - 1.5, 54.0, 22.0, 14.0, M_BRICK)
        _bm_box(bm_hero, fb[0], fb[1], fbz + 12.5, 12.0, 12.0, 12.0, M_SANDSTONE)
        _add_dome(bm_hero, uv_hero, fb[0], fb[1], fbz + 24.5, 5.5, 7.0, n_sides=10, mat_i=M_COPPER)

        # 3. PwC / Commercial Bay (way 816075709, (214.8, 268.4), 180m)
        pw = by_id.get(816075709, {}).get("ctr", (214.8, 268.4))
        pwz = safe_z(*pw)
        _bm_box(bm_hero, pw[0], pw[1], pwz - 2.0, 48.0, 42.0, 180.0, M_GLASS)
