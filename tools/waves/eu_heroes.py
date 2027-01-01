"""High-craft Blender hero monuments for Europe Wave 1 cities (eu):
  1. eu-venice-sanmarco     : St. Mark's Campanile (98.6m), Basilica 5-Dome, Palazzo Ducale, Ponte di Rialto, Santa Maria della Salute, San Giorgio Maggiore & Gondolas
  2. eu-prague-charles      : Charles Bridge Multi-Arch & Twin Gothic Gate Towers, Old Town Astronomical Clock & Twin-Spire Tyn Church, Prague Castle & St. Vitus, Petrin Tower
  3. eu-istanbul-bosphorus  : Hagia Sophia 4-Minaret Great Dome, Blue Mosque 6-Minaret Cascade, Topkapi Palace Gate Towers, Galata Stone Tower & Galata Bascule Bridge
  4. eu-athens-acropolis    : Parthenon Peripteral Doric Temple, Erechtheion, Propylaea, Odeon of Herodes Atticus, Acropolis Museum, Temple of Olympian Zeus
  5. eu-berlin-brandenburg  : Brandenburg Gate + Quadriga, Reichstag + Illuminated Glass Dome, Berlin Cathedral Copper Dome, 368m Fernsehturm Sphere & Gendarmenmarkt
  6. eu-amsterdam-canals    : Dam Square Royal Palace & National Monument, Nieuwe Kerk, Westerkerk 85m Crown Tower, Centraal Station, Magere Brug & NEMO Copper Prow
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


def _add_dome(bm, uv, cx, cy, z0, radius, height, n_sides=16, mat_i=M_STEEL, lantern=True, cross_mat=M_GOLD):
    """Build a multi-ring curved dome shell + optional glazed/gold cupola lantern."""
    rings = [
        (0.0, 1.00),
        (0.28, 0.94),
        (0.55, 0.78),
        (0.78, 0.54),
        (0.94, 0.28),
        (1.00, 0.08),
    ]
    for idx in range(len(rings) - 1):
        f0, r0 = rings[idx]
        f1, r1 = rings[idx + 1]
        _add_prism(bm, uv, cx, cy, z0 + f0 * height, n_sides, radius * r0, radius * r1, (f1 - f0) * height, mat_i=mat_i)
    if lantern:
        lz = z0 + height
        lh = max(2.2, radius * 0.35)
        lr = max(1.0, radius * 0.17)
        _add_prism(bm, uv, cx, cy, lz, 10, lr, lr * 0.9, lh * 0.55, mat_i=M_AMBER)
        _add_prism(bm, uv, cx, cy, lz + lh * 0.55, 10, lr * 1.05, 0.25, lh * 0.45, mat_i=cross_mat)


def _find_by_name(by_id, terms, prefer_way=True):
    best = None
    for item in by_id.values():
        t = item["el"].get("tags", {})
        nm = " ".join(filter(None, [t.get("name"), t.get("name:en")])).lower()
        if all(tm in nm for tm in terms):
            if prefer_way and item["el"]["type"] != "way":
                if best is None:
                    best = item
                continue
            return item
    return best


def build_eu_heroes(
    key, osm_elements, latlon_to_xy, bm_hero, uv_hero, bm_gate, bm_rails,
    safe_z, sample_elev, water_z, local_water_z_fn, hero_mats, rail_mats, sample_bridge_z=None,
):
    by_id = _osm_index(osm_elements, latlon_to_xy)

    if key == "eu-venice-sanmarco":
        # 1. St. Mark's Campanile (way 252637693, (118.3, -215.5), 98.6m)
        cm = by_id.get(252637693, {}).get("ctr", (118.3, -215.5))
        cmz = safe_z(*cm)
        _bm_box(bm_hero, cm[0], cm[1], cmz - 2.0, 15.0, 15.0, 4.0, M_MARBLE)
        _add_prism(bm_hero, uv_hero, cm[0], cm[1], cmz + 2.0, 4, 9.2, 8.2, 50.0, mat_i=M_BRICK, rot=math.pi * 0.25)
        for dx, dy in ((-4.8, -4.8), (4.8, -4.8), (4.8, 4.8), (-4.8, 4.8)):
            _bm_box(bm_hero, cm[0] + dx, cm[1] + dy, cmz + 52.0, 2.2, 2.2, 13.0, M_MARBLE)
        _bm_box(bm_hero, cm[0], cm[1], cmz + 53.0, 8.2, 8.2, 11.0, M_AMBER)
        _add_prism(bm_hero, uv_hero, cm[0], cm[1], cmz + 65.0, 4, 9.0, 7.2, 7.0, mat_i=M_MARBLE, rot=math.pi * 0.25)
        _add_prism(bm_hero, uv_hero, cm[0], cm[1], cmz + 72.0, 4, 8.0, 0.35, 25.0, mat_i=M_COPPER, rot=math.pi * 0.25)
        _add_prism(bm_hero, uv_hero, cm[0], cm[1], cmz + 96.5, 8, 1.2, 0.2, 3.0, mat_i=M_GOLD)

        # 2. Basilica di San Marco (way 138800932, (170.7, -162.0)) — 5 Byzantine Lead Domes + Gold Facade
        bs = by_id.get(138800932, {}).get("ctr", (170.7, -162.0))
        bsz = safe_z(*bs)
        _bm_box(bm_hero, bs[0], bs[1], bsz - 1.5, 62.0, 52.0, 14.5, M_MARBLE)
        _bm_box(bm_hero, bs[0] - 28.0, bs[1], bsz + 2.0, 8.0, 48.0, 13.0, M_GOLD)
        for dx, dy, rad, dh in ((0, 0, 11.5, 11.5), (-18, 0, 9.5, 9.5), (18, 0, 9.5, 9.5), (0, 18, 9.5, 9.5), (0, -18, 9.5, 9.5)):
            _add_prism(bm_hero, uv_hero, bs[0] + dx, bs[1] + dy, bsz + 13.0, 14, rad, rad, 5.5, mat_i=M_MARBLE)
            _add_dome(bm_hero, uv_hero, bs[0] + dx, bs[1] + dy, bsz + 18.5, rad * 1.02, dh, n_sides=14, mat_i=M_STEEL)

        # 3. Palazzo Ducale (Doge's Palace, way 138803915, (217.2, -189.1)) — Istrian Arcade + Rose Marble Upper Block
        pd = by_id.get(138803915, {}).get("ctr", (217.2, -189.1))
        pdz = safe_z(*pd)
        for wx, wy, sx, sy in (
            (pd[0] - 18.0, pd[1] - 32.0, 68.0, 18.0),
            (pd[0] - 42.0, pd[1] - 8.0, 20.0, 68.0),
            (pd[0] + 18.0, pd[1] - 8.0, 20.0, 68.0),
        ):
            _bm_box(bm_hero, wx, wy, pdz - 1.5, sx, sy, 9.0, M_MARBLE)
            _bm_box(bm_hero, wx, wy, pdz + 7.5, sx * 0.98, sy * 0.98, 12.0, M_SANDSTONE)
            _bm_box(bm_hero, wx, wy, pdz + 19.5, sx, sy, 1.5, M_MARBLE)

        # 4. Ponte di Rialto (exact bank-to-bank channel span (-97, 220.4) -> (-148, 236.9), open canal clearance)
        p_r0 = Vector((-96.0, 220.0))
        p_r1 = Vector((-149.0, 237.2))
        ang_r = math.atan2(p_r1.y - p_r0.y, p_r1.x - p_r0.x)
        # Twin abutments on banks
        for p_ab in (p_r0, p_r1):
            _add_oriented_box(bm_hero, p_ab.x, p_ab.y, water_z - 1.5, water_z + 4.5, ang_r, 5.5, 9.5, M_MARBLE)
        # Stepped camber marble deck + open underside arch curve across canal
        for ks in range(8):
            u0, u1 = ks / 8.0, (ks + 1) / 8.0
            um = 0.5 * (u0 + u1)
            pm_r = p_r0.lerp(p_r1, um)
            arch_z = water_z + 2.2 + 5.6 * math.sin(math.pi * um)
            _add_oriented_box(bm_hero, pm_r.x, pm_r.y, arch_z, arch_z + 2.4, ang_r, 4.0, 9.5, M_MARBLE)
            if 2 <= ks <= 5:
                _add_oriented_box(bm_hero, pm_r.x, pm_r.y, arch_z + 2.4, arch_z + 6.8, ang_r, 3.6, 2.2, M_PLASTER)
        rm_r = p_r0.lerp(p_r1, 0.5)
        _add_oriented_box(bm_hero, rm_r.x, rm_r.y, water_z + 13.8, water_z + 16.5, ang_r, 10.5, 9.2, M_MARBLE)
        _add_oriented_box(bm_hero, rm_r.x, rm_r.y, water_z + 16.5, water_z + 18.2, ang_r, 11.0, 9.6, M_KAWARA)
        _add_oriented_box(bm_hero, rm_r.x, rm_r.y, water_z + 8.5, water_z + 12.2, ang_r, 6.5, 8.8, M_AMBER)

        # 5. Basilica di Santa Maria della Salute (way 138801509, (-216.4, -607.3))
        sl = by_id.get(138801509, {}).get("ctr", (-216.4, -607.3))
        slz = safe_z(*sl)
        _add_prism(bm_hero, uv_hero, sl[0], sl[1], slz - 1.5, 8, 28.0, 27.0, 14.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, sl[0], sl[1], slz + 12.5, 16, 20.5, 20.0, 12.5, mat_i=M_PLASTER)
        _add_dome(bm_hero, uv_hero, sl[0], sl[1], slz + 25.0, 20.5, 18.0, n_sides=16, mat_i=M_STEEL)
        for off_s in (-18.0, 18.0):
            _add_prism(bm_hero, uv_hero, sl[0] + off_s, sl[1] - 20.0, slz + 12.0, 4, 3.8, 3.4, 16.0, mat_i=M_MARBLE)
            _add_dome(bm_hero, uv_hero, sl[0] + off_s, sl[1] - 20.0, slz + 28.0, 4.0, 5.5, n_sides=10, mat_i=M_STEEL, lantern=False)

        # 6. San Giorgio Maggiore Basilica & Campanile (node 7599930588, (493.1, -725.6))
        sg = by_id.get(7599930588, {}).get("ctr", (493.1, -725.6))
        sgz = max(water_z + 0.5, safe_z(*sg))
        _add_prism(bm_hero, uv_hero, sg[0], sg[1], sgz - 1.0, 4, 6.8, 5.8, 34.0, mat_i=M_BRICK, rot=math.pi * 0.25)
        _add_prism(bm_hero, uv_hero, sg[0], sg[1], sgz + 33.0, 4, 6.2, 5.6, 8.0, mat_i=M_MARBLE, rot=math.pi * 0.25)
        _add_prism(bm_hero, uv_hero, sg[0], sg[1], sgz + 41.0, 4, 6.0, 0.3, 18.0, mat_i=M_MARBLE, rot=math.pi * 0.25)
        _bm_box(bm_hero, sg[0] + 24.0, sg[1] - 8.0, sgz - 1.0, 34.0, 44.0, 15.0, M_MARBLE)
        _add_dome(bm_hero, uv_hero, sg[0] + 24.0, sg[1] - 8.0, sgz + 14.0, 11.0, 10.5, n_sides=12, mat_i=M_STEEL)

        # Grand Canal Gondolas
        for gx, gy, gyaw in ((-45, -420, 0.6), (60, -490, 0.2), (-250, -340, 0.9), (-165, 110, 1.2), (-65, 290, 0.5), (140, -380, -0.4)):
            _add_oriented_box(bm_hero, gx, gy, water_z - 0.3, water_z + 1.1, gyaw, 6.2, 1.1, M_KAWARA)
            _add_oriented_box(bm_hero, gx, gy, water_z + 1.1, water_z + 1.6, gyaw, 2.2, 0.9, M_GOLD)

    elif key == "eu-prague-charles":
        # 1. Karlův most (Charles Bridge, ways 4053134 + 132415117) — continuous multi-arch sandstone stone span + Gothic towers
        pts_a = by_id[132415117]["pts"] if 132415117 in by_id else [(-311.0, -36.0), (-196.0, -73.0)]
        pts_b = by_id[4053134]["pts"] if 4053134 in by_id else [(-164.0, -83.0), (145.0, -146.0)]
        p_start = Vector(pts_a[0])
        p_end = Vector(pts_b[-1])
        ang_c = math.atan2(p_end.y - p_start.y, p_end.x - p_start.x)
        span_c = (p_end - p_start).length
        perp_c = Vector((-math.sin(ang_c), math.cos(ang_c)))
        mid_c = p_start.lerp(p_end, 0.5)
        deck_z = (sample_bridge_z(mid_c.x, mid_c.y) if sample_bridge_z else None) or (water_z + 9.2)
        # Continuous sandstone deck slab + side parapets spanning bank to bank
        _add_oriented_box(bm_hero, mid_c.x, mid_c.y, deck_z - 1.6, deck_z + 0.4, ang_c, span_c * 0.5, 5.4, M_SANDSTONE)
        for sg in (-1.0, 1.0):
            p_par = mid_c + perp_c * (sg * 5.1)
            _add_oriented_box(bm_hero, p_par.x, p_par.y, deck_z + 0.4, deck_z + 1.6, ang_c, span_c * 0.5, 0.55, M_GRANITE)
        for k in range(15):
            u = k / 14.0
            pm = p_start.lerp(p_end, u)
            _add_oriented_box(bm_hero, pm.x, pm.y, water_z - 2.5, deck_z - 1.4, ang_c, 6.2, 6.2, M_STONE)
            if 1 <= k <= 13:
                for sg in (-1.0, 1.0):
                    sp = pm + perp_c * (sg * 4.7)
                    _bm_box(bm_hero, sp.x, sp.y, deck_z + 1.4, 1.3, 1.3, 3.8, M_KAWARA)
        # Old Town Bridge Tower (East end) & Lesser Town Bridge Tower (West end)
        for tx, ty, tw_h in ((p_end.x - 8.0, p_end.y + 1.5, 42.0), (p_start.x + 65.0, p_start.y - 20.0, 36.0)):
            _bm_box(bm_hero, tx, ty, water_z - 2.0, 13.0, 13.0, tw_h - 14.0 + (deck_z - water_z), M_SANDSTONE)
            _add_prism(bm_hero, uv_hero, tx, ty, deck_z + tw_h - 16.0, 4, 9.5, 1.0, 16.0, mat_i=M_KAWARA, rot=math.pi * 0.25)

        # 2. Old Town Square Astronomical Clock Tower (4748580936) & Twin-Spire Týn Church (379512802)
        oc = by_id.get(4748580936, {}).get("ctr", (658.1, -57.9))
        ocz = safe_z(*oc)
        _bm_box(bm_hero, oc[0], oc[1], ocz - 1.5, 13.5, 13.5, 46.0, M_SANDSTONE)
        _bm_box(bm_hero, oc[0], oc[1], ocz + 22.0, 14.0, 4.0, 5.5, M_GOLD)
        _bm_box(bm_hero, oc[0], oc[1], ocz + 29.0, 14.0, 4.0, 4.5, M_CYAN)
        _add_prism(bm_hero, uv_hero, oc[0], oc[1], ocz + 44.5, 4, 9.8, 0.4, 22.0, mat_i=M_KAWARA, rot=math.pi * 0.25)

        tyn = by_id.get(379512802, {}).get("ctr", (796.4, 21.6))
        tynz = safe_z(*tyn)
        _bm_box(bm_hero, tyn[0] + 12.0, tyn[1], tynz - 1.5, 44.0, 32.0, 26.0, M_SANDSTONE)
        for dy_sp in (-11.0, 11.0):
            sx, sy = tyn[0] - 12.0, tyn[1] + dy_sp
            _bm_box(bm_hero, sx, sy, tynz - 1.5, 10.5, 10.5, 44.0, M_SANDSTONE)
            _add_prism(bm_hero, uv_hero, sx, sy, tynz + 42.5, 4, 7.6, 0.3, 34.0, mat_i=M_KAWARA, rot=math.pi * 0.25)
            _add_prism(bm_hero, uv_hero, sx, sy, tynz + 75.5, 8, 1.4, 0.2, 4.0, mat_i=M_GOLD)

        # 3. Prague Castle (1568419131) & St. Vitus Cathedral (1568419039)
        pc = by_id.get(1568419131, {}).get("ctr", (-694.3, 390.4))
        pcz = safe_z(*pc)
        _add_oriented_box(bm_hero, pc[0] + 10.0, pc[1] - 42.0, pcz - 2.0, pcz + 18.0, 0.16, 130.0, 14.0, M_PLASTER)
        _add_oriented_box(bm_hero, pc[0] + 10.0, pc[1] - 42.0, pcz + 18.0, pcz + 24.0, 0.16, 131.0, 14.5, M_BRICK)

        sv = by_id.get(1568419039, {}).get("ctr", (-782.2, 372.6))
        svz = safe_z(*sv)
        _add_oriented_box(bm_hero, sv[0], sv[1], svz - 2.0, svz + 32.0, 0.14, 52.0, 18.0, M_SANDSTONE)
        _bm_box(bm_hero, sv[0] - 8.0, sv[1] - 10.0, svz + 30.0, 14.0, 14.0, 26.0, M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, sv[0] - 8.0, sv[1] - 10.0, svz + 56.0, 8, 7.2, 0.3, 42.0, mat_i=M_COPPER)
        _add_prism(bm_hero, uv_hero, sv[0] - 46.0, sv[1] - 8.0, svz + 30.0, 4, 6.2, 0.3, 28.0, mat_i=M_KAWARA, rot=math.pi * 0.25)
        _add_prism(bm_hero, uv_hero, sv[0] - 46.0, sv[1] + 10.0, svz + 30.0, 4, 6.2, 0.3, 28.0, mat_i=M_KAWARA, rot=math.pi * 0.25)

        # 4. Petřín Lookout Tower (way 7645353, (-1168.4, -441.9))
        pt = by_id.get(7645353, {}).get("ctr", (-1168.4, -441.9))
        ptz = safe_z(*pt)
        _add_prism(bm_hero, uv_hero, pt[0], pt[1], ptz - 2.0, 8, 12.0, 4.2, 46.0, mat_i=M_STEEL)
        _add_prism(bm_hero, uv_hero, pt[0], pt[1], ptz + 44.0, 8, 5.2, 4.8, 5.5, mat_i=M_AMBER)
        _add_prism(bm_hero, uv_hero, pt[0], pt[1], ptz + 49.5, 8, 2.2, 0.3, 18.0, mat_i=M_RED_GLOW)

    elif key == "eu-istanbul-bosphorus":
        # 1. Hagia Sophia (way 109862851, (113.2, -768.4)) — Terracotta Cube + Huge Lead Dome + 4 Minarets
        hs = by_id.get(109862851, {}).get("ctr", (113.2, -768.4))
        hsz = safe_z(*hs)
        _bm_box(bm_hero, hs[0], hs[1], hsz - 2.0, 68.0, 66.0, 26.0, M_BRICK)
        _add_dome(bm_hero, uv_hero, hs[0], hs[1], hsz + 24.0, 21.0, 17.0, n_sides=18, mat_i=M_STEEL)
        for dx_h in (-23.0, 23.0):
            _add_dome(bm_hero, uv_hero, hs[0] + dx_h, hs[1], hsz + 18.0, 13.0, 10.0, n_sides=12, mat_i=M_STEEL, lantern=False)
        for dx_m, dy_m in ((-37, -36), (37, -36), (-37, 36), (37, 36)):
            _add_prism(bm_hero, uv_hero, hs[0] + dx_m, hs[1] + dy_m, hsz - 1.5, 10, 3.2, 2.1, 56.0, mat_i=M_MARBLE)
            _add_prism(bm_hero, uv_hero, hs[0] + dx_m, hs[1] + dy_m, hsz + 38.0, 10, 3.6, 3.6, 2.0, mat_i=M_AMBER)
            _add_prism(bm_hero, uv_hero, hs[0] + dx_m, hs[1] + dy_m, hsz + 54.5, 10, 2.2, 0.25, 11.5, mat_i=M_STEEL)

        # 2. Blue Mosque / Sultanahmet Camii
        bm_s = _find_by_name(by_id, ["sultan", "camii"]) or _find_by_name(by_id, ["sultanahmet", "camii"])
        sm = bm_s["ctr"] if bm_s else (-165.0, -1065.0)
        smz = safe_z(*sm)
        _bm_box(bm_hero, sm[0], sm[1], smz - 2.0, 62.0, 62.0, 20.0, M_MARBLE)
        _add_dome(bm_hero, uv_hero, sm[0], sm[1], smz + 18.0, 16.5, 15.0, n_sides=16, mat_i=M_STEEL)
        for dx_m, dy_m in ((-34, -34), (34, -34), (-34, 34), (34, 34), (-36, 0), (36, 0)):
            _add_prism(bm_hero, uv_hero, sm[0] + dx_m, sm[1] + dy_m, smz - 1.5, 10, 2.8, 1.9, 54.0, mat_i=M_MARBLE)
            _add_prism(bm_hero, uv_hero, sm[0] + dx_m, sm[1] + dy_m, smz + 36.0, 10, 3.2, 3.2, 1.8, mat_i=M_AMBER)
            _add_prism(bm_hero, uv_hero, sm[0] + dx_m, sm[1] + dy_m, smz + 52.5, 10, 2.0, 0.25, 11.0, mat_i=M_STEEL)

        # 3. Topkapı Palace (way 335415778, (433.2, -342.0))
        tp = by_id.get(335415778, {}).get("ctr", (433.2, -342.0))
        tpz = safe_z(*tp)
        _bm_box(bm_hero, tp[0], tp[1], tpz - 2.0, 66.0, 48.0, 12.0, M_PLASTER)
        _add_prism(bm_hero, uv_hero, tp[0] - 24.0, tp[1] - 18.0, tpz + 8.0, 8, 5.2, 4.4, 24.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, tp[0] - 24.0, tp[1] - 18.0, tpz + 32.0, 8, 4.8, 0.3, 14.0, mat_i=M_STEEL)

        # 4. Galata Tower (way 23236783, (-360.5, 1128.1)) — Cylindrical Genoese Keep + Conical Slate Cap
        gt = by_id.get(23236783, {}).get("ctr", (-360.5, 1128.1))
        gtz = safe_z(*gt)
        _add_prism(bm_hero, uv_hero, gt[0], gt[1], gtz - 2.5, 16, 9.2, 8.4, 42.0, mat_i=M_STONE)
        _add_prism(bm_hero, uv_hero, gt[0], gt[1], gtz + 37.5, 16, 9.4, 9.4, 4.2, mat_i=M_AMBER)
        _add_prism(bm_hero, uv_hero, gt[0], gt[1], gtz + 41.7, 16, 9.0, 0.4, 21.0, mat_i=M_KAWARA)
        _add_prism(bm_hero, uv_hero, gt[0], gt[1], gtz + 62.0, 8, 1.0, 0.2, 4.5, mat_i=M_GOLD)

        # 5. Galata Bridge (ways 5169873 + 4885624) + Bosphorus Ferries
        p0_g = Vector((-556.0, 303.5))
        p1_g = Vector((-336.0, 707.5))
        ang_g = math.atan2(p1_g.y - p0_g.y, p1_g.x - p0_g.x)
        for k in range(11):
            gm = p0_g.lerp(p1_g, (k + 0.5) / 11.0)
            gz = (sample_bridge_z(gm.x, gm.y) if sample_bridge_z else None) or (water_z + 6.5)
            _add_oriented_box(bm_hero, gm.x, gm.y, water_z + 1.5, gz - 0.5, ang_g, 16.0, 12.5, M_AMBER if k % 2 == 0 else M_CYAN)
        for fx, fy, fyaw in ((-160, 420, 0.3), (-70, 560, -0.5), (420, 320, 1.1)):
            _add_oriented_box(bm_hero, fx, fy, water_z - 0.4, water_z + 3.2, fyaw, 18.0, 4.2, M_MARBLE)
            _add_oriented_box(bm_hero, fx, fy, water_z + 3.2, water_z + 5.6, fyaw, 12.0, 3.4, M_AMBER)

    elif key == "eu-athens-acropolis":
        # Acropolis Limestone Plateau & Citadel Crown around Parthenon (-48, -204) -> (-323, -229)
        ac_z = safe_z(-48.0, -204.0)
        p_ang = math.radians(-16.0)
        # Stepped natural bedrock terrace rather than sheer oversized square slab
        _add_oriented_box(bm_hero, -85.0, -195.0, ac_z - 12.0, ac_z + 0.8, p_ang, 125.0, 48.0, M_STONE)

        # 1. Parthenon (centered near node 9783999272 (-30.4, -214.0), extending west)
        px_p, py_p = -62.0, -204.0
        pz = ac_z + 0.8
        _add_oriented_box(bm_hero, px_p, py_p, pz, pz + 2.5, p_ang, 36.0, 16.5, M_MARBLE)
        cos_p, sin_p = math.cos(p_ang), math.sin(p_ang)
        for ix in range(-6, 7):
            for iy in (-13.5, 13.5):
                cx_c = px_p + (ix * 5.2) * cos_p - iy * sin_p
                cy_c = py_p + (ix * 5.2) * sin_p + iy * cos_p
                _add_prism(bm_hero, uv_hero, cx_c, cy_c, pz + 2.5, 10, 1.15, 0.92, 11.2, mat_i=M_SANDSTONE)
        for iy_k in range(-4, 5):
            for ix_end in (-31.2, 31.2):
                cx_c = px_p + ix_end * cos_p - (iy_k * 3.1) * sin_p
                cy_c = py_p + ix_end * sin_p + (iy_k * 3.1) * cos_p
                _add_prism(bm_hero, uv_hero, cx_c, cy_c, pz + 2.5, 10, 1.15, 0.92, 11.2, mat_i=M_SANDSTONE)
        _add_oriented_box(bm_hero, px_p, py_p, pz + 2.5, pz + 13.2, p_ang, 24.0, 10.0, M_SANDSTONE)
        _add_oriented_box(bm_hero, px_p, py_p, pz + 13.6, pz + 16.8, p_ang, 34.0, 15.5, M_MARBLE)
        _add_oriented_box(bm_hero, px_p, py_p, pz + 16.8, pz + 19.6, p_ang, 33.0, 7.5, M_SANDSTONE)
        _bm_box(bm_hero, px_p, py_p, pz + 5.0, 10.0, 10.0, 3.0, M_AMBER)

        # 2. Erechtheion (node 9783999275 (-68.8, -148.2))
        er = by_id.get(9783999275, {}).get("ctr", (-68.8, -148.2))
        _add_oriented_box(bm_hero, er[0], er[1], pz, pz + 8.5, p_ang, 12.0, 7.0, M_MARBLE)

        # 3. Propylaea Ceremonial Colonnade Gate (way 303307993 (-323.5, -229.5)) — 6 fluted marble columns + pediment
        pr = by_id.get(303307993, {}).get("ctr", (-323.5, -229.5))
        prz = max(ac_z - 12.0, safe_z(*pr))
        _add_oriented_box(bm_hero, pr[0], pr[1], prz - 6.0, prz + 1.5, p_ang, 14.0, 18.0, M_STONE)
        for dy_pr in (-11.0, -5.5, 0.0, 5.5, 11.0):
            cx_pr = pr[0] - dy_pr * sin_p
            cy_pr = pr[1] + dy_pr * cos_p
            _add_prism(bm_hero, uv_hero, cx_pr, cy_pr, prz + 1.5, 10, 1.0, 0.8, 9.0, mat_i=M_MARBLE)
        _add_oriented_box(bm_hero, pr[0], pr[1], prz + 10.5, prz + 13.0, p_ang, 9.0, 15.0, M_SANDSTONE)

        # 4. Odeon of Herodes Atticus South Slope Amphitheater (-235.7, -257.2)
        od_z = safe_z(-235.7, -285.0)
        for ring_i in range(4):
            _add_prism(bm_hero, uv_hero, -235.7, -278.0, od_z - 2.0 + ring_i * 3.0, 16, 36.0 - ring_i * 6.0, 33.0 - ring_i * 6.0, 3.2, mat_i=M_MARBLE)
        _bm_box(bm_hero, -235.7, -308.0, od_z - 2.0, 56.0, 8.0, 16.0, M_SANDSTONE)

        # 5. Acropolis Museum (way 983921252, (70.2, -544.7))
        am_c = by_id.get(983921252, {}).get("ctr", (70.2, -544.7))
        amz = safe_z(*am_c)
        _bm_box(bm_hero, am_c[0], am_c[1], amz - 1.5, 86.0, 62.0, 14.0, M_MARBLE)
        _add_oriented_box(bm_hero, am_c[0], am_c[1], amz + 12.5, amz + 21.5, p_ang, 36.0, 18.0, M_GLASS)

        # 6. Temple of Olympian Zeus (way 63765671, (499.2, -461.8))
        oz = by_id.get(63765671, {}).get("ctr", (499.2, -461.8))
        ozz = safe_z(*oz)
        _bm_box(bm_hero, oz[0], oz[1], ozz - 1.5, 68.0, 34.0, 2.5, M_MARBLE)
        for kx in (-26, -15, -4, 7, 18, 28):
            for ky in (-12, 12):
                _add_prism(bm_hero, uv_hero, oz[0] + kx, oz[1] + ky, ozz + 1.0, 10, 1.3, 1.05, 16.5, mat_i=M_SANDSTONE)

    elif key == "eu-berlin-brandenburg":
        # 1. Brandenburg Gate + Sculpted Bronze Quadriga (way 518071791, (-1137.7, -191.9))
        bg = by_id.get(518071791, {}).get("ctr", (-1137.7, -191.9))
        bgz = safe_z(*bg)
        for dy_col in (-22.0, -13.2, -4.4, 4.4, 13.2, 22.0):
            for dx_col in (-5.5, 5.5):
                _add_prism(bm_hero, uv_hero, bg[0] + dx_col, bg[1] + dy_col, bgz - 0.5, 10, 1.65, 1.35, 16.5, mat_i=M_SANDSTONE)
        _bm_box(bm_hero, bg[0], bg[1], bgz + 16.0, 16.5, 56.0, 4.5, M_SANDSTONE)
        _bm_box(bm_hero, bg[0], bg[1], bgz + 20.5, 12.0, 22.0, 2.5, M_SANDSTONE)
        # Quadriga: 4 verdigris bronze horses advancing (+x east toward Pariser Platz) + wheeled chariot + Victoria gold wing crest
        for hy in (-5.4, -1.8, 1.8, 5.4):
            _bm_box(bm_hero, bg[0] + 2.5, bg[1] + hy, bgz + 23.0, 5.2, 1.2, 3.0, M_COPPER)
            _add_strut(bm_hero, (bg[0] + 4.4, bg[1] + hy, bgz + 25.5), (bg[0] + 6.2, bg[1] + hy, bgz + 27.6), 0.45, M_COPPER)
        _bm_box(bm_hero, bg[0] - 2.8, bg[1], bgz + 23.2, 4.2, 5.5, 3.4, M_COPPER)
        _add_prism(bm_hero, uv_hero, bg[0] - 2.5, bg[1], bgz + 26.6, 6, 1.1, 0.3, 4.2, mat_i=M_GOLD)
        _bm_box(bm_hero, bg[0], bg[1], bgz + 15.0, 5.0, 18.0, 1.2, M_AMBER)

        # 2. Reichstag Building & Open-Ribbed Illuminated Foster Glass Dome (-1246.0, 66.0)
        rt = (-1246.0, 66.0)
        rtz = safe_z(*rt)
        _bm_box(bm_hero, rt[0], rt[1], rtz - 1.5, 86.0, 126.0, 26.0, M_SANDSTONE)
        # Classical West Portico colonnade + pediment + vertical facade ribs & recessed lit windows on all flanks
        for ky_p in range(-18, 19, 6):
            _add_prism(bm_hero, uv_hero, rt[0] - 45.5, rt[1] + ky_p, rtz - 1.0, 10, 1.2, 1.0, 21.0, mat_i=M_MARBLE)
        _bm_box(bm_hero, rt[0] - 45.5, rt[1], rtz + 20.0, 7.5, 42.0, 4.0, M_SANDSTONE)
        _bm_box(bm_hero, rt[0] - 45.5, rt[1], rtz + 24.0, 6.5, 22.0, 3.0, M_MARBLE)
        for ry_r in range(-48, 49, 12):
            _bm_box(bm_hero, rt[0], rt[1] + ry_r, rtz + 4.0, 88.0, 3.5, 16.0, M_GLASS)
        for dx_t, dy_t in ((-38, -57), (38, -57), (-38, 57), (38, 57)):
            _bm_box(bm_hero, rt[0] + dx_t, rt[1] + dy_t, rtz + 24.5, 14.0, 14.0, 7.0, M_SANDSTONE)
            _add_prism(bm_hero, uv_hero, rt[0] + dx_t, rt[1] + dy_t, rtz + 31.5, 4, 10.2, 0.4, 9.0, mat_i=M_COPPER, rot=math.pi * 0.25)
        # Illuminated helical ramp rings inside open 16-rib curved glass dome cage
        dz_d = rtz + 24.5
        for kr_s in range(4):
            rad_s = 12.0 - kr_s * 1.9
            _add_prism(bm_hero, uv_hero, rt[0], rt[1], dz_d + 1.0 + kr_s * 4.5, 16, rad_s, rad_s * 0.92, 2.2, mat_i=M_AMBER)
        _add_prism(bm_hero, uv_hero, rt[0], rt[1], dz_d + 19.5, 16, 4.5, 6.5, 3.5, mat_i=M_AMBER)
        for k_rib in range(16):
            a_rib = 2.0 * math.pi * k_rib / 16.0
            ca, sa = math.cos(a_rib), math.sin(a_rib)
            pts_rib = []
            for kr_p in range(6):
                th_r = (kr_p / 5.0) * (math.pi * 0.46)
                rr = 20.5 * math.cos(th_r)
                zz = dz_d + 24.5 * math.sin(th_r)
                pts_rib.append((rt[0] + rr * ca, rt[1] + rr * sa, zz))
            for kr_p in range(5):
                _add_strut(bm_hero, pts_rib[kr_p], pts_rib[kr_p + 1], 0.42, M_STEEL, segs=5)
        _add_prism(bm_hero, uv_hero, rt[0], rt[1], dz_d + 23.0, 16, 20.5, 19.5, 1.4, mat_i=M_CYAN)

        # 3. Berlin Cathedral (Berliner Dom, way 313670734, (438.0, 120.4))
        bd = by_id.get(313670734, {}).get("ctr", (438.0, 120.4))
        bdz = safe_z(*bd)
        _bm_box(bm_hero, bd[0], bd[1], bdz - 1.5, 82.0, 66.0, 28.0, M_SANDSTONE)
        _add_prism(bm_hero, uv_hero, bd[0], bd[1], bdz + 26.5, 16, 22.0, 21.0, 14.0, mat_i=M_SANDSTONE)
        _add_dome(bm_hero, uv_hero, bd[0], bd[1], bdz + 40.5, 21.0, 26.0, n_sides=16, mat_i=M_COPPER)
        for dx_d, dy_d in ((-28, -24), (28, -24), (-28, 24), (28, 24)):
            _add_dome(bm_hero, uv_hero, bd[0] + dx_d, bd[1] + dy_d, bdz + 26.5, 7.5, 11.0, n_sides=10, mat_i=M_COPPER)

        # 4. Berliner Fernsehturm 368m (way 556435241, (1010.9, 314.4))
        ft = by_id.get(556435241, {}).get("ctr", (1010.9, 314.4))
        ftz = safe_z(*ft)
        _add_prism(bm_hero, uv_hero, ft[0], ft[1], ftz - 1.5, 6, 18.0, 15.0, 8.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, ft[0], ft[1], ftz + 6.5, 16, 10.5, 4.6, 198.0, mat_i=M_MARBLE)
        # Observation Sphere
        _add_prism(bm_hero, uv_hero, ft[0], ft[1], ftz + 204.5, 16, 5.2, 16.5, 14.0, mat_i=M_STEEL)
        _add_prism(bm_hero, uv_hero, ft[0], ft[1], ftz + 215.5, 16, 16.5, 16.2, 5.0, mat_i=M_AMBER)
        _add_prism(bm_hero, uv_hero, ft[0], ft[1], ftz + 220.5, 16, 16.2, 4.0, 13.5, mat_i=M_STEEL)
        # Red-and-White Antenna Mast to 368m
        for k_a in range(6):
            z_b = ftz + 234.0 + k_a * 22.0
            _add_prism(bm_hero, uv_hero, ft[0], ft[1], z_b, 8, max(0.35, 3.2 - k_a * 0.48), max(0.25, 2.7 - k_a * 0.44), 22.0, mat_i=M_VERMILION if k_a % 2 == 0 else M_MARBLE)

    elif key == "eu-amsterdam-canals":
        # 1. Royal Palace on Dam Square (-182, -96) + National Monument + Nieuwe Kerk (-153.6, -14.2)
        rpx, rpy = -182.0, -96.0
        rpz = safe_z(rpx, rpy)
        _bm_box(bm_hero, rpx, rpy, rpz - 1.5, 58.0, 74.0, 21.0, M_SANDSTONE)
        # Classical east pediment portico + window bays + octagonal cupola
        _bm_box(bm_hero, rpx + 29.0, rpy, rpz - 1.0, 6.0, 32.0, 22.0, M_MARBLE)
        _bm_box(bm_hero, rpx + 29.0, rpy, rpz + 21.0, 6.0, 20.0, 4.0, M_SANDSTONE)
        for ky_d in range(-28, 29, 14):
            _bm_box(bm_hero, rpx + 29.2, rpy + ky_d, rpz + 3.0, 1.8, 5.0, 14.0, M_GLASS)
        _add_prism(bm_hero, uv_hero, rpx + 8.0, rpy, rpz + 19.5, 8, 7.5, 5.5, 14.0, mat_i=M_MARBLE)
        _add_dome(bm_hero, uv_hero, rpx + 8.0, rpy, rpz + 33.5, 6.0, 9.0, n_sides=10, mat_i=M_COPPER)

        nm = by_id.get(168680619, {}).get("ctr", (-20.9, -131.5))
        nmz = safe_z(*nm)
        _add_prism(bm_hero, uv_hero, nm[0], nm[1], nmz - 1.0, 8, 6.5, 5.5, 2.5, mat_i=M_GRANITE)
        _add_prism(bm_hero, uv_hero, nm[0], nm[1], nmz + 1.5, 8, 2.6, 1.4, 22.0, mat_i=M_MARBLE)

        # Nieuwe Kerk (way 220749328, (-153.6, -14.2)) — Cruciform Gothic Slate Roof + Crossing Needle Spire
        nk = by_id.get(220749328, {}).get("ctr", (-153.6, -14.2))
        nkz = safe_z(*nk)
        _bm_box(bm_hero, nk[0], nk[1], nkz - 1.5, 52.0, 32.0, 16.0, M_STONE)
        _bm_box(bm_hero, nk[0], nk[1], nkz - 1.5, 28.0, 56.0, 16.0, M_STONE)
        _bm_box(bm_hero, nk[0], nk[1], nkz + 14.5, 50.0, 26.0, 7.0, M_KAWARA)
        _add_prism(bm_hero, uv_hero, nk[0], nk[1], nkz + 21.5, 8, 4.2, 0.3, 28.0, mat_i=M_KAWARA)

        # 2. Westerkerk & 85m Crowned Tower (way 99205257, (-678.1, 53.8))
        wk = by_id.get(99205257, {}).get("ctr", (-678.1, 53.8))
        wkz = safe_z(*wk)
        _bm_box(bm_hero, wk[0] + 12.0, wk[1], wkz - 1.5, 48.0, 28.0, 18.0, M_BRICK)
        _bm_box(bm_hero, wk[0] + 12.0, wk[1], wkz + 16.5, 44.0, 22.0, 6.5, M_KAWARA)
        _bm_box(bm_hero, wk[0] - 16.0, wk[1], wkz - 1.5, 11.5, 11.5, 38.0, M_BRICK)
        _add_prism(bm_hero, uv_hero, wk[0] - 16.0, wk[1], wkz + 36.5, 8, 6.0, 4.8, 24.0, mat_i=M_MARBLE)
        _add_prism(bm_hero, uv_hero, wk[0] - 16.0, wk[1], wkz + 60.5, 8, 4.5, 0.4, 15.0, mat_i=M_KAWARA)
        _add_prism(bm_hero, uv_hero, wk[0] - 16.0, wk[1], wkz + 75.5, 8, 3.2, 2.5, 4.0, mat_i=M_CYAN)
        _add_prism(bm_hero, uv_hero, wk[0] - 16.0, wk[1], wkz + 79.5, 8, 2.2, 0.3, 3.5, mat_i=M_GOLD)

        # 3. Centraal Station Neo-Renaissance Hall (way 57856845, (440.2, 496.5)) — Twin Clock Towers + Arched Glass Train Shed
        cs = by_id.get(57856845, {}).get("ctr", (440.2, 496.5))
        csz = safe_z(*cs)
        ang_cs = math.radians(-22.0)
        ca_c, sa_c = math.cos(ang_cs), math.sin(ang_cs)
        _add_oriented_box(bm_hero, cs[0], cs[1], csz - 1.5, csz + 18.0, ang_cs, 125.0, 15.0, M_BRICK)
        _add_oriented_box(bm_hero, cs[0], cs[1], csz + 18.0, csz + 22.0, ang_cs, 126.0, 13.0, M_KAWARA)
        # Central triumphal gable pavilion
        _add_oriented_box(bm_hero, cs[0], cs[1] - 4.0, csz - 1.0, csz + 26.0, ang_cs, 18.0, 17.0, M_SANDSTONE)
        # Open vaulted glass-rib train shed (arched M_STEEL ribs + glazed roof)
        for xs_rib in range(-96, 97, 24):
            rx_c = cs[0] + xs_rib * ca_c - 32.0 * sa_c
            ry_c = cs[1] + xs_rib * sa_c + 32.0 * ca_c
            for kr_a in range(6):
                a0_r = math.pi * (kr_a / 6.0)
                a1_r = math.pi * ((kr_a + 1) / 6.0)
                _add_strut(
                    bm_hero,
                    (rx_c - math.cos(a0_r) * 20.0 * sa_c, ry_c + math.cos(a0_r) * 20.0 * ca_c, csz + 6.0 + math.sin(a0_r) * 14.0),
                    (rx_c - math.cos(a1_r) * 20.0 * sa_c, ry_c + math.cos(a1_r) * 20.0 * ca_c, csz + 6.0 + math.sin(a1_r) * 14.0),
                    0.55, M_STEEL, segs=6,
                )
        _add_oriented_box(bm_hero, cs[0] - 32.0 * sa_c, cs[1] + 32.0 * ca_c, csz + 18.5, csz + 20.2, ang_cs, 102.0, 11.0, M_GLASS)
        for off_cs in (-26.0, 26.0):
            tx_c = cs[0] + ca_c * off_cs
            ty_c = cs[1] + sa_c * off_cs
            _bm_box(bm_hero, tx_c, ty_c, csz + 16.5, 9.0, 9.0, 16.0, M_BRICK)
            _add_prism(bm_hero, uv_hero, tx_c, ty_c, csz + 32.5, 8, 5.2, 0.3, 14.0, mat_i=M_KAWARA)

        # 4. Magere Brug (Skinny Bridge, way 601096321, (568.4, -1159.9)) — Slender Open Dutch Double Drawbridge + String Lights
        mb = by_id.get(601096321, {}).get("ctr", (568.4, -1159.9))
        mbz = (sample_bridge_z(*mb) if sample_bridge_z else None) or (water_z + 3.2)
        ang_mb = math.radians(12.0)
        cm_b, sm_b = math.cos(ang_mb), math.sin(ang_mb)
        _add_oriented_box(bm_hero, mb[0], mb[1], mbz - 0.5, mbz + 0.6, ang_mb, 36.0, 2.8, M_MARBLE)
        for s_m in (-8.5, 8.5):
            px_m = mb[0] + cm_b * s_m
            py_m = mb[1] + sm_b * s_m
            for side_w in (-2.8, 2.8):
                vx = px_m - sm_b * side_w
                vy = py_m + cm_b * side_w
                _add_strut(bm_hero, (vx, vy, water_z - 1.5), (vx, vy, mbz + 10.5), 0.35, M_MARBLE, segs=6)
                # Angled overhead timber balance arm + chains
                top_bal = (px_m + cm_b * (s_m * 0.65) - sm_b * side_w, py_m + sm_b * (s_m * 0.65) + cm_b * side_w, mbz + 12.2)
                _add_strut(bm_hero, (vx, vy, mbz + 10.2), top_bal, 0.32, M_MARBLE, segs=6)
                _add_strut(bm_hero, (vx - cm_b * (s_m * 0.55), vy - sm_b * (s_m * 0.55), mbz + 0.6), top_bal, 0.16, M_AMBER, segs=4)
            _add_strut(bm_hero, (px_m - sm_b * 3.0, py_m + cm_b * 3.0, mbz + 10.0), (px_m + sm_b * 3.0, py_m - cm_b * 3.0, mbz + 10.0), 0.38, M_AMBER, segs=6)

        # 5. NEMO Science Museum Smooth Sloped Copper Ship Prow (node 2741083161, (1230.9, -16.3))
        nm_c = by_id.get(2741083161, {}).get("ctr", (1230.9, -16.3))
        nm_cz = max(water_z, safe_z(*nm_c))
        for k_n in range(14):
            u_n = k_n / 13.0
            _add_oriented_box(bm_hero, nm_c[0] + (-18.0 + u_n * 42.0), nm_c[1] + u_n * 4.0, water_z - 1.5, nm_cz + 5.0 + u_n * 24.0, -0.35, 3.8, 13.5, M_COPPER)
        _add_oriented_box(bm_hero, nm_c[0] + 6.0, nm_c[1] + 2.0, nm_cz + 24.0, nm_cz + 29.0, -0.35, 16.0, 9.0, M_AMBER)
