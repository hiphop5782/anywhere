"""Shared Japan road, sidewalk, alley-pruning, and road-aligned building processor.

Enforces all four Japan road-reorganization principles across every Japanese city GLB:
  1. Roads & sidewalks take strict priority; overlapping buildings clip/align cleanly
     along road/sidewalk boundaries instead of encroaching on streets.
  2. Streets that carry sidewalks (explicit OSM sidewalk tags, parallel footway=sidewalk,
     or arterial/collector avenues) get real raised concrete sidewalks + curbs (`RoadSidewalks`),
     automatically trimmed cleanly at cross-street intersections.
  3. Unnecessary OSM clutter (`footway=crossing`, `footway=sidewalk` duplicate dirt strips,
     `corridor`, `parking_aisle`, `driveway`, short urban subway `steps`, parallel minor lanes,
     isolated dead-end `service=alley`/`living_street` stubs) is pruned via street graph topology.
  4. Buildings trapped inside intersections, alleys, or left too thin/small after road clipping
     are cleanly removed rather than squeezed awkwardly into alleys.
"""

from __future__ import annotations

import inspect
import math
from collections import defaultdict

from seoul_arch_lib import (
    _pt_in_poly,
    clip_polyline_to_rect,
    drape_osm_highways,
    make_mat,
    resample_polyline_2d,
)

# Realistic Japanese carriageway half-widths (meters from centerline to outer asphalt curb)
JP_ROAD_HALF_WIDTHS = {
    "motorway": 7.6,
    "motorway_link": 4.4,
    "trunk": 7.2,
    "trunk_link": 4.2,
    "primary": 6.0,
    "primary_link": 3.8,
    "secondary": 4.6,
    "secondary_link": 3.4,
    "tertiary": 3.5,
    "tertiary_link": 2.8,
    "unclassified": 2.35,
    "residential": 2.25,
    "living_street": 2.0,
    "service": 1.9,
    "road": 2.4,
}

# Arterial/collector defaults that physically include sidewalks in Japanese cities unless sidewalk=no
JP_ARTERIAL_SIDEWALK_W = {
    "trunk": 2.6,
    "trunk_link": 2.0,
    "primary": 2.4,
    "primary_link": 1.9,
    "secondary": 2.0,
    "secondary_link": 1.7,
    "tertiary": 1.8,
}

JUNK_HIGHWAYS = {
    "corridor", "bridleway", "raceway", "construction", "proposed",
    "abandoned", "razed", "elevator", "platform", "bus_guideway", "via_ferrata",
}
JUNK_FOOTWAYS = {"crossing", "traffic_island", "access_aisle", "link", "indoor"}
JUNK_SERVICES = {
    "parking_aisle", "driveway", "drive-through", "emergency_access",
    "siding", "busstop", "busservice", "taxiservice", "slipway",
}


def is_unwanted_park_kiosk(tags, cx, cy, pts_base, h, park_polys):
    """Filter out minor park restrooms, subway stair covers, and kiosks from city parks.

    Preserves authentic large civic halls, museums, castles, and historic temples/shrines.
    """
    if not park_polys:
        return False
    in_pk = False
    for poly in park_polys:
        if len(poly) >= 3 and _pt_in_poly(cx, cy, poly):
            in_pk = True
            break
    if not in_pk:
        return False
    btag = tags.get("building", "")
    atag = tags.get("amenity", "")
    if btag in ("toilets", "roof", "kiosk", "shed", "garage", "pavilion", "train_station", "subway_entrance", "service"):
        return True
    if atag in ("toilets", "shelter", "bicycle_parking", "waste_disposal"):
        return True
    if tags.get("historic") or tags.get("tourism") in ("museum", "attraction", "gallery") or btag in (
        "shrine", "temple", "cathedral", "church", "castle", "gatehouse", "public", "civic", "museum", "sports_hall", "stadium",
    ):
        return False
    area = abs(_poly_signed_area(pts_base))
    return area < 185.0 and h < 14.0


def clamp_sliver_building_height(pts_base, h):
    """Prevent tiny narrow corner buildings or street-fork remnants from extruding into tall needle slivers."""
    n = len(pts_base)
    if n < 3:
        return h
    area = abs(_poly_signed_area(pts_base))
    perim = 0.0
    for i in range(n):
        j = (i + 1) % n
        perim += math.hypot(pts_base[j][0] - pts_base[i][0], pts_base[j][1] - pts_base[i][1])
    thick = (2.0 * area / perim) if perim > 1e-4 else 0.0
    if thick < 3.6:
        return min(h, max(5.5, thick * 5.8))
    return h


def create_japan_sidewalk_materials():
    """Materials for raised paved sidewalks (`RoadSidewalk`) and dark granite curbs (`RoadCurb`)."""
    mat_walk = make_mat("RoadSidewalk", (0.27, 0.26, 0.24), 0.01, 0.92)
    mat_curb = make_mat("RoadCurb", (0.14, 0.145, 0.16), 0.03, 0.88)
    return [mat_walk, mat_curb]


def _parse_float_tag(val):
    if val is None:
        return None
    s = str(val).strip().lower()
    for sep in ("m", ";", " "):
        if sep in s:
            s = s.split(sep)[0].strip()
    try:
        v = float(s)
        return v if math.isfinite(v) and v > 0 else None
    except ValueError:
        return None


def _compute_road_half_width(tags):
    hw = tags.get("highway", "road")
    base = JP_ROAD_HALF_WIDTHS.get(hw, 2.5)
    lanes = _parse_float_tag(tags.get("lanes"))
    w_tag = _parse_float_tag(tags.get("width"))

    half_w = base
    if lanes is not None and lanes >= 1:
        lane_w = 1.55 if hw in ("motorway", "trunk", "primary") else 1.42
        est = max(2.1, min(11.5, lanes * lane_w))
        if hw in ("motorway", "trunk", "primary", "secondary"):
            half_w = max(base * 0.88, min(11.5, est))
        elif hw in ("tertiary", "residential", "unclassified") and lanes >= 2:
            half_w = max(base, min(5.4, est))
    if w_tag is not None:
        clamped_hw = max(1.8, min(12.5, w_tag * 0.5))
        if hw in ("residential", "unclassified", "living_street", "service"):
            half_w = min(half_w, clamped_hw) if clamped_hw < base else min(5.0, clamped_hw)
        elif lanes is None:
            half_w = max(base * 0.85, clamped_hw)
    if hw in ("residential", "unclassified") and tags.get("oneway") == "yes" and (lanes is None or lanes <= 1):
        half_w = min(half_w, 2.2)
    return half_w


def _poly_len(pts):
    return sum(math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) for i in range(len(pts) - 1))


def _dist_pt_to_seg(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    l2 = dx * dx + dy * dy
    if l2 < 1e-8:
        return math.hypot(px - ax, py - ay), 0.0
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / l2))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy)), t


def _poly_signed_area(poly):
    n = len(poly)
    if n < 3:
        return 0.0
    s = 0.0
    for i in range(n):
        x0, y0 = poly[i]
        x1, y1 = poly[(i + 1) % n]
        s += x0 * y1 - x1 * y0
    return 0.5 * s


def _poly_centroid(poly):
    n = len(poly)
    if n < 3:
        return (0.0, 0.0)
    a2 = 0.0
    cx = 0.0
    cy = 0.0
    for i in range(n):
        x0, y0 = poly[i]
        x1, y1 = poly[(i + 1) % n]
        cross = x0 * y1 - x1 * y0
        a2 += cross
        cx += (x0 + x1) * cross
        cy += (y0 + y1) * cross
    if abs(a2) < 1e-6:
        return sum(p[0] for p in poly) / n, sum(p[1] for p in poly) / n
    return cx / (3.0 * a2), cy / (3.0 * a2)


def _clean_poly_ring(poly, min_edge=0.30):
    if len(poly) < 3:
        return []
    out = []
    for p in poly:
        if not out or math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) >= min_edge:
            out.append((float(p[0]), float(p[1])))
    if len(out) >= 2 and math.hypot(out[0][0] - out[-1][0], out[0][1] - out[-1][1]) < min_edge:
        out.pop()
    return out


def _oriented_min_width(poly):
    n = len(poly)
    if n < 3:
        return 0.0
    min_w = float("inf")
    for i in range(n):
        ax, ay = poly[i]
        bx, by = poly[(i + 1) % n]
        dx, dy = bx - ax, by - ay
        ln = math.hypot(dx, dy)
        if ln < 1e-6:
            continue
        nx, ny = -dy / ln, dx / ln
        projs = [p[0] * nx + p[1] * ny for p in poly]
        span = max(projs) - min(projs)
        if span < min_w:
            min_w = span
    return 0.0 if min_w == float("inf") else min_w


def _clip_poly_half_plane(poly, px0, py0, nx, ny):
    """Sutherland-Hodgman clip keeping half-plane ((p - p0) . n >= 0)."""
    if len(poly) < 3:
        return []
    out = []
    n_pts = len(poly)
    for i in range(n_pts):
        a = poly[i]
        b = poly[(i + 1) % n_pts]
        da = (a[0] - px0) * nx + (a[1] - py0) * ny
        db = (b[0] - px0) * nx + (b[1] - py0) * ny
        in_a = da >= -1e-6
        in_b = db >= -1e-6
        if in_a and in_b:
            out.append(b)
        elif in_a and not in_b:
            t = da / ((da - db) or 1e-9)
            t = max(0.0, min(1.0, t))
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        elif not in_a and in_b:
            t = da / ((da - db) or 1e-9)
            t = max(0.0, min(1.0, t))
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
            out.append(b)
    return out


def _pick_safe_interior_point(poly):
    cx, cy = _poly_centroid(poly)
    if _pt_in_poly(cx, cy, poly):
        return cx, cy
    # Fallback for concave L/C shapes: try midpoints between non-adjacent vertices
    n = len(poly)
    for i in range(n):
        for j in range(i + 2, n):
            mx = 0.5 * (poly[i][0] + poly[j][0])
            my = 0.5 * (poly[i][1] + poly[j][1])
            if _pt_in_poly(mx, my, poly):
                return mx, my
    return sum(p[0] for p in poly) / n, sum(p[1] for p in poly) / n


def _is_simple_poly(poly):
    """Verify non-self-intersecting polygon edges so bmesh extrusion never creates twisted faces."""
    n = len(poly)
    if n < 3:
        return False
    for i in range(n):
        a0 = poly[i]
        a1 = poly[(i + 1) % n]
        ax0, ax1 = min(a0[0], a1[0]), max(a0[0], a1[0])
        ay0, ay1 = min(a0[1], a1[1]), max(a0[1], a1[1])
        for j in range(i + 2, n):
            if i == 0 and j == n - 1:
                continue
            b0 = poly[j]
            b1 = poly[(j + 1) % n]
            if max(b0[0], b1[0]) < ax0 or min(b0[0], b1[0]) > ax1:
                continue
            if max(b0[1], b1[1]) < ay0 or min(b0[1], b1[1]) > ay1:
                continue
            dax, day = a1[0] - a0[0], a1[1] - a0[1]
            dbx, dby = b1[0] - b0[0], b1[1] - b0[1]
            denom = dax * dby - day * dbx
            if abs(denom) < 1e-8:
                continue
            t = ((b0[0] - a0[0]) * dby - (b0[1] - a0[1]) * dbx) / denom
            u = ((b0[0] - a0[0]) * day - (b0[1] - a0[1]) * dax) / denom
            if 1e-4 < t < 1.0 - 1e-4 and 1e-4 < u < 1.0 - 1e-4:
                return False
    return True


class CorridorIndex:
    """Spatial index of road, sidewalk, pedestrian trail, and surface rail clearance corridors."""

    def __init__(self, cell=20.0):
        self.cell = cell
        self.segs = []  # (ax, ay, bx, by, ux, uy, length, nx, ny, cL, cR)
        self.grid = defaultdict(list)

    def add_polyline(self, pts, cL, cR):
        for i in range(len(pts) - 1):
            ax, ay = pts[i]
            bx, by = pts[i + 1]
            dx, dy = bx - ax, by - ay
            ln = math.hypot(dx, dy)
            if ln < 0.25:
                continue
            ux, uy = dx / ln, dy / ln
            nx, ny = -uy, ux
            s_idx = len(self.segs)
            self.segs.append((ax, ay, bx, by, ux, uy, ln, nx, ny, cL, cR))
            pad = max(cL, cR) + 1.0
            i0 = int(math.floor((min(ax, bx) - pad) / self.cell))
            i1 = int(math.floor((max(ax, bx) + pad) / self.cell))
            j0 = int(math.floor((min(ay, by) - pad) / self.cell))
            j1 = int(math.floor((max(ay, by) + pad) / self.cell))
            for gx in range(i0, i1 + 1):
                for gy in range(j0, j1 + 1):
                    self.grid[(gx, gy)].append(s_idx)

    def _query_bbox(self, x0, x1, y0, y1):
        i0 = int(math.floor(x0 / self.cell))
        i1 = int(math.floor(x1 / self.cell))
        j0 = int(math.floor(y0 / self.cell))
        j1 = int(math.floor(y1 / self.cell))
        seen = set()
        for gx in range(i0, i1 + 1):
            for gy in range(j0, j1 + 1):
                for s_idx in self.grid.get((gx, gy), ()):
                    if s_idx not in seen:
                        seen.add(s_idx)
                        yield s_idx

    def point_clear(self, x, y, extra=0.0):
        gx, gy = int(math.floor(x / self.cell)), int(math.floor(y / self.cell))
        for ix in range(gx - 1, gx + 2):
            for iy in range(gy - 1, gy + 2):
                for s_idx in self.grid.get((ix, iy), ()):
                    ax, ay, bx, by, ux, uy, ln, nx, ny, cL, cR = self.segs[s_idx]
                    dx, dy = bx - ax, by - ay
                    t = max(0.0, min(1.0, ((x - ax) * dx + (y - ay) * dy) / (ln * ln)))
                    px, py = ax + t * dx, ay + t * dy
                    d = math.hypot(x - px, y - py)
                    signed = (x - ax) * nx + (y - ay) * ny
                    req = (cL if signed >= 0.0 else cR) + extra
                    if d < req:
                        return False
        return True

    def align_or_prune_building(self, pts_base, stats=None):
        """Align a building polygon cleanly outside road/sidewalk/alley corridors.

        Returns `(aligned_pts, cx, cy)` or `None` if the building cannot cleanly fit
        without invading a road/sidewalk or becoming a narrow unbuildable alley sliver.
        """
        pts = _clean_poly_ring(pts_base, min_edge=0.25)
        if len(pts) < 3:
            if stats is not None:
                stats["removed"] += 1
            return None
        orig_area = abs(_poly_signed_area(pts))
        if orig_area < 12.0:
            if stats is not None:
                stats["removed"] += 1
            return None

        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        cand_ids = list(self._query_bbox(min(xs) - 2.0, max(xs) + 2.0, min(ys) - 2.0, max(ys) + 2.0))
        if not cand_ids:
            cx, cy = _pick_safe_interior_point(pts)
            if stats is not None:
                stats["untouched"] += 1
            return pts, cx, cy

        # Sample polygon perimeter (~2m spacing) + centroid to accurately detect ANY overlap
        def _sample_pts(poly):
            out = [_poly_centroid(poly)]
            n = len(poly)
            for k in range(n):
                a = poly[k]
                b = poly[(k + 1) % n]
                out.append(a)
                eln = math.hypot(b[0] - a[0], b[1] - a[1])
                if eln > 2.2:
                    steps = min(14, int(math.ceil(eln / 2.0)))
                    for s in range(1, steps):
                        f = s / steps
                        out.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
            return out

        samples = _sample_pts(pts)

        def _violates(sample_list, tol=0.0):
            for s_idx in cand_ids:
                ax, ay, bx, by, ux, uy, ln, nx, ny, cL, cR = self.segs[s_idx]
                for sx, sy in sample_list:
                    vx, vy = sx - ax, sy - ay
                    along = vx * ux + vy * uy
                    if along < -max(cL, cR) or along > ln + max(cL, cR):
                        continue
                    t_clamped = max(0.0, min(ln, along))
                    cx_s, cy_s = ax + ux * t_clamped, ay + uy * t_clamped
                    dist = math.hypot(sx - cx_s, sy - cy_s)
                    signed = vx * nx + vy * ny
                    req = (cL if signed >= 0.0 else cR) - tol
                    if dist < req:
                        return True
            return False

        if not _violates(samples, tol=0.0):
            cx, cy = _pick_safe_interior_point(pts)
            if stats is not None:
                stats["untouched"] += 1
            return pts, cx, cy

        # Collect finite-capsule clipping planes for every road/sidewalk corridor touched by this building
        clip_planes = []
        cent = _poly_centroid(pts)
        for s_idx in cand_ids:
            ax, ay, bx, by, ux, uy, ln, nx, ny, cL, cR = self.segs[s_idx]
            d_cent = (cent[0] - ax) * nx + (cent[1] - ay) * ny
            side = 1.0 if d_cent >= 0.0 else -1.0
            req = cL if side > 0.0 else cR
            out_nx, out_ny = nx * side, ny * side

            touch_span = False
            cap_hits = []
            for sx, sy in samples:
                vx, vy = sx - ax, sy - ay
                along = vx * ux + vy * uy
                t_clamped = max(0.0, min(ln, along))
                px_c, py_c = ax + ux * t_clamped, ay + uy * t_clamped
                dist = math.hypot(sx - px_c, sy - py_c)
                if dist >= req:
                    continue
                if -0.35 <= along <= ln + 0.35:
                    if vx * out_nx + vy * out_ny < req:
                        touch_span = True
                elif along < -0.35:
                    cap_hits.append((ax, ay, sx, sy, dist))
                else:
                    cap_hits.append((bx, by, sx, sy, dist))

            if touch_span:
                clip_planes.append((ax + out_nx * req, ay + out_ny * req, out_nx, out_ny))
            elif cap_hits:
                # Corner bevel plane tangent to road endcap pointing back toward building centroid
                cap_x, cap_y = cap_hits[0][0], cap_hits[0][1]
                rx, ry = cent[0] - cap_x, cent[1] - cap_y
                rln = math.hypot(rx, ry)
                if rln > 1e-4:
                    rx /= rln
                    ry /= rln
                    clip_planes.append((cap_x + rx * req, cap_y + ry * req, rx, ry))

        if not clip_planes:
            cx, cy = _pick_safe_interior_point(pts)
            if stats is not None:
                stats["untouched"] += 1
            return pts, cx, cy

        cur = list(pts)
        for px0, py0, cnx, cny in clip_planes:
            cur = _clip_poly_half_plane(cur, px0, py0, cnx, cny)
            if len(cur) < 3:
                if stats is not None:
                    stats["removed"] += 1
                return None

        cur = _clean_poly_ring(cur, min_edge=0.35)
        if len(cur) < 3:
            if stats is not None:
                stats["removed"] += 1
            return None

        new_area = abs(_poly_signed_area(cur))
        perim = sum(
            math.hypot(cur[(i + 1) % len(cur)][0] - cur[i][0], cur[(i + 1) % len(cur)][1] - cur[i][1])
            for i in range(len(cur))
        )
        # Principle 4: reject slivers, squeezed alley boxes, or tiny clipped fragments
        if (
            new_area < 16.0
            or (new_area / orig_area) < 0.32
            or (4.0 * new_area / max(perim, 1e-6)) < 3.0
            or _oriented_min_width(cur) < 3.4
            or not _is_simple_poly(cur)
        ):
            if stats is not None:
                stats["removed"] += 1
            return None

        # Zero-tolerance post-clip verification: must have ZERO penetration into any corridor
        if _violates(_sample_pts(cur), tol=0.14):
            if stats is not None:
                stats["removed"] += 1
            return None

        cx, cy = _pick_safe_interior_point(cur)
        if not _pt_in_poly(cx, cy, cur):
            if stats is not None:
                stats["removed"] += 1
            return None

        if stats is not None:
            stats["clipped"] += 1
        return cur, cx, cy


def _build_road_occupancy_grid(road_entries, x_min, x_max, y_min, y_max, cell=0.8):
    """Rasterizes asphalt road areas on a 0.8m grid so sidewalks cleanly stop at intersections."""
    w = int(math.ceil((x_max - x_min) / cell)) + 2
    h = int(math.ceil((y_max - y_min) / cell)) + 2
    occ = bytearray(w * h)
    for ent in road_entries:
        if ent["is_br"]:
            continue
        pts = ent["pts"]
        hw = ent["half_w"] - 0.30  # Inset 30cm so own sidewalk points outside curb never trigger self-clip
        if hw <= 0.3:
            continue
        hw2 = hw * hw
        for k in range(len(pts) - 1):
            ax, ay = pts[k]
            bx, by = pts[k + 1]
            dx, dy = bx - ax, by - ay
            l2 = dx * dx + dy * dy
            if l2 < 1e-6:
                continue
            i0 = max(0, int(math.floor((min(ax, bx) - hw - x_min) / cell)))
            i1 = min(w - 1, int(math.floor((max(ax, bx) + hw - x_min) / cell)))
            j0 = max(0, int(math.floor((min(ay, by) - hw - y_min) / cell)))
            j1 = min(h - 1, int(math.floor((max(ay, by) + hw - y_min) / cell)))
            for j in range(j0, j1 + 1):
                py = y_min + (j + 0.5) * cell
                row_off = j * w
                for i in range(i0, i1 + 1):
                    px = x_min + (i + 0.5) * cell
                    t = ((px - ax) * dx + (py - ay) * dy) / l2
                    if t < 0.0:
                        t = 0.0
                    elif t > 1.0:
                        t = 1.0
                    dd2 = (px - (ax + t * dx)) ** 2 + (py - (ay + t * dy)) ** 2
                    if dd2 <= hw2:
                        occ[row_off + i] = 1

    def on_road(x, y):
        i = int(math.floor((x - x_min) / cell))
        j = int(math.floor((y - y_min) / cell))
        return 0 <= i < w and 0 <= j < h and occ[j * w + i] == 1

    return on_road


def _emit_sidewalk_ribbon(bm_sw, pts_xyz, road_hw, sw_w, side_sign, safe_z_fn, on_road_fn, z_bias=0.0, is_water_fn=None):
    """Emit raised concrete sidewalk slab + vertical inner curb & grounded outer slope skirt.

    `side_sign = +1.0` uses left normal (-dy, dx); `-1.0` uses right normal.
    Automatically skips individual spans inside cross-street asphalt (`on_road_fn`).
    Material indices: `0 = RoadSidewalk`, `1 = RoadCurb`.
    """
    if sw_w <= 0.4 or len(pts_xyz) < 2:
        return
    in_off = (road_hw - 0.04) * side_sign
    out_off = (road_hw + sw_w) * side_sign
    pts_in = []
    pts_out = []
    for idx, (x, y, z_road) in enumerate(pts_xyz):
        dx = (pts_xyz[idx + 1][0] - x) if idx < len(pts_xyz) - 1 else (x - pts_xyz[idx - 1][0])
        dy = (pts_xyz[idx + 1][1] - y) if idx < len(pts_xyz) - 1 else (y - pts_xyz[idx - 1][1])
        ln = math.hypot(dx, dy)
        if ln < 1e-4:
            continue
        nx, ny = -dy / ln, dx / ln
        ix, iy = x + nx * in_off, y + ny * in_off
        ox, oy = x + nx * out_off, y + ny * out_off
        z_top = max(z_road + 0.16, safe_z_fn(ox, oy) + 0.46) + z_bias
        z_bot = max(z_road - 0.85, min(z_road - 0.18, safe_z_fn(ox, oy) - 0.45))
        pts_in.append((ix, iy, z_top, z_road - 0.16, x + nx * (road_hw + 0.42) * side_sign, y + ny * (road_hw + 0.42) * side_sign))
        pts_out.append((ox, oy, z_top, z_bot))

    if len(pts_in) < 2:
        return

    for k in range(len(pts_in) - 1):
        ax_i, ay_i, az_it, az_ib, ax_probe, ay_probe = pts_in[k]
        bx_i, by_i, bz_it, bz_ib, bx_probe, by_probe = pts_in[k + 1]
        ax_o, ay_o, az_ot, az_ob = pts_out[k]
        bx_o, by_o, bz_ot, bz_ob = pts_out[k + 1]

        # Probe cross-street asphalt strictly inside sidewalk body (never against own road)
        mx_c = 0.25 * (ax_i + bx_i + ax_o + bx_o)
        my_c = 0.25 * (ay_i + by_i + ay_o + by_o)
        mx_in = 0.5 * (ax_probe + bx_probe)
        my_in = 0.5 * (ay_probe + by_probe)
        mx_q0 = 0.75 * ax_probe + 0.25 * bx_o
        my_q0 = 0.75 * ay_probe + 0.25 * by_o
        if on_road_fn(mx_c, my_c) or on_road_fn(mx_in, my_in) or on_road_fn(mx_q0, my_q0):
            continue
        if is_water_fn is not None and (
            is_water_fn(mx_c, my_c)
            or is_water_fn(0.5 * (ax_o + bx_o), 0.5 * (ay_o + by_o))
            or is_water_fn(ax_o, ay_o)
            or is_water_fn(bx_o, by_o)
        ):
            continue

        # Create clean watertight segment vertices: top slab + inner curb + outer curb skirt
        v_ait = bm_sw.verts.new((ax_i, ay_i, az_it))
        v_bit = bm_sw.verts.new((bx_i, by_i, bz_it))
        v_bot = bm_sw.verts.new((bx_o, by_o, bz_ot))
        v_aot = bm_sw.verts.new((ax_o, ay_o, az_ot))
        v_aib = bm_sw.verts.new((ax_i, ay_i, az_ib))
        v_bib = bm_sw.verts.new((bx_i, by_i, bz_ib))
        v_bob = bm_sw.verts.new((bx_o, by_o, bz_ob))
        v_aob = bm_sw.verts.new((ax_o, ay_o, az_ob))

        faces = (
            ((v_ait, v_bit, v_bot, v_aot) if side_sign > 0 else (v_aot, v_bot, v_bit, v_ait), 0),
            ((v_aib, v_bib, v_bit, v_ait) if side_sign > 0 else (v_ait, v_bit, v_bib, v_aib), 1),
            ((v_aot, v_bot, v_bob, v_aob) if side_sign > 0 else (v_aob, v_bob, v_bot, v_aot), 1),
        )
        for verts_f, mat_i in faces:
            try:
                f = bm_sw.faces.new(verts_f)
                f.material_index = mat_i
            except ValueError:
                pass


def build_japan_road_network(
    osm_elements,
    latlon_to_xy,
    x_min,
    x_max,
    y_min,
    y_max,
    park_polys,
    safe_z_fn,
    sample_elev_fn,
    water_z,
    add_ribbon_fn,
    bm_roads,
    bm_sidewalks,
    bm_trails,
    bm_bridges,
    bm_rails,
    add_railway_fn,
    local_water_z_fn=None,
    abutment_z_fn=None,
    approach_pts=None,
    is_water_fn=None,
    famous_street_zones=None,
    famous_street_names=None,
):
    """Process all Japan OSM roads/sidewalks/alleys/trails/rails in priority order.

    Returns `(corridors: CorridorIndex, road_stats: dict)`.
    """
    park_bboxes = [
        (min(p[0] for p in poly), max(p[0] for p in poly), min(p[1] for p in poly), max(p[1] for p in poly), poly)
        for poly in park_polys if len(poly) >= 3
    ]

    def _in_park(x, y):
        for xmin_p, xmax_p, ymin_p, ymax_p, poly in park_bboxes:
            if xmin_p <= x <= xmax_p and ymin_p <= y <= ymax_p and _pt_in_poly(x, y, poly):
                return True
        return False

    sw_ev_grid = defaultdict(list)  # 20m cell -> (ax, ay, bx, by, ux, uy)
    raw_roads = []
    raw_trails = []
    raw_rails = []
    dropped_counts = defaultdict(int)

    for el in osm_elements:
        if el.get("type") != "way" or not el.get("geometry"):
            continue
        t = el.get("tags", {}) or {}
        pts2d = [latlon_to_xy(g["lat"], g["lon"]) for g in el["geometry"]]
        if len(pts2d) < 2:
            continue

        if "highway" in t:
            if t.get("tunnel") == "yes" or str(t.get("layer", "0")).startswith("-") or t.get("indoor") == "yes":
                dropped_counts["underground_or_indoor"] += 1
                continue
            hw = t["highway"]
            if hw in JUNK_HIGHWAYS:
                dropped_counts["junk_hw"] += 1
                continue
            fw_sub = t.get("footway", "")
            svc_sub = t.get("service", "")

            if hw == "footway":
                if fw_sub == "sidewalk":
                    # Consume mapped footway=sidewalk into evidence grid rather than drawing overlapping dirt trails
                    for seg in clip_polyline_to_rect(pts2d, x_min, x_max, y_min, y_max):
                        for i in range(len(seg) - 1):
                            ax, ay = seg[i]
                            bx, by = seg[i + 1]
                            ln = math.hypot(bx - ax, by - ay)
                            if ln < 1.0:
                                continue
                            ux, uy = (bx - ax) / ln, (by - ay) / ln
                            mx, my = 0.5 * (ax + bx), 0.5 * (ay + by)
                            sw_ev_grid[(int(mx // 20), int(my // 20))].append((ax, ay, bx, by, ux, uy))
                    dropped_counts["sidewalk_merged"] += 1
                    continue
                if fw_sub in JUNK_FOOTWAYS:
                    dropped_counts["crossing_or_aisle"] += 1
                    continue
                # Only keep genuine park / temple / plaza walkways (drop backyard / urban block shortcuts)
                segs = clip_polyline_to_rect(pts2d, x_min, x_max, y_min, y_max)
                for seg in segs:
                    if len(seg) < 2:
                        continue
                    slen = _poly_len(seg)
                    mid = seg[len(seg) // 2]
                    in_pk = _in_park(seg[0][0], seg[0][1]) or _in_park(mid[0], mid[1]) or _in_park(seg[-1][0], seg[-1][1])
                    if in_pk and slen >= 18.0:
                        raw_trails.append((t, seg))
                    else:
                        dropped_counts["urban_footway"] += 1
                continue

            if hw == "steps":
                segs = clip_polyline_to_rect(pts2d, x_min, x_max, y_min, y_max)
                for seg in segs:
                    if len(seg) < 2:
                        continue
                    slen = _poly_len(seg)
                    mid = seg[len(seg) // 2]
                    if slen >= 22.0 and _in_park(mid[0], mid[1]):
                        raw_trails.append((t, seg))
                    else:
                        dropped_counts["urban_steps"] += 1
                continue

            if hw in ("path", "track", "cycleway", "pedestrian"):
                segs = clip_polyline_to_rect(pts2d, x_min, x_max, y_min, y_max)
                for seg in segs:
                    if len(seg) < 2:
                        continue
                    slen = _poly_len(seg)
                    mid = seg[len(seg) // 2]
                    if hw == "pedestrian":
                        if slen >= 18.0:
                            raw_trails.append((t, seg))
                        else:
                            dropped_counts["short_pedestrian"] += 1
                    else:
                        if _in_park(mid[0], mid[1]) and slen >= 22.0:
                            raw_trails.append((t, seg))
                        else:
                            dropped_counts["nonpark_path"] += 1
                continue

            if hw == "service":
                if svc_sub in JUNK_SERVICES or svc_sub == "alley" or t.get("access") == "private":
                    dropped_counts["service_alley_or_junk"] += 1
                    continue
                if not t.get("name") and _poly_len(pts2d) < 70.0:
                    dropped_counts["short_service"] += 1
                    continue

            if hw not in JP_ROAD_HALF_WIDTHS:
                dropped_counts["other_hw"] += 1
                continue

            is_br = t.get("bridge") in ("yes", "movable", "viaduct")
            half_w = _compute_road_half_width(t)
            for seg in clip_polyline_to_rect(pts2d, x_min, x_max, y_min, y_max):
                if len(seg) < 2:
                    continue
                slen = _poly_len(seg)
                if slen < 4.0:
                    continue
                is_famous = False
                if famous_street_zones or famous_street_names:
                    nm_r = t.get("name", "")
                    if famous_street_names and nm_r and any(fn in nm_r for fn in famous_street_names):
                        is_famous = True
                    elif famous_street_zones and seg:
                        mp = seg[len(seg) // 2]
                        if any((mp[0] - zx) ** 2 + (mp[1] - zy) ** 2 <= zr * zr for zx, zy, zr in famous_street_zones):
                            is_famous = True
                is_tier1 = (
                    is_famous
                    or hw in ("motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link",
                              "secondary", "secondary_link", "tertiary", "tertiary_link")
                    or is_br
                    or t.get("sidewalk") in ("both", "left", "right", "yes")
                    or (_parse_float_tag(t.get("lanes")) or 0) >= 2
                )
                raw_roads.append({
                    "tags": t,
                    "hw": hw,
                    "pts": seg,
                    "len": slen,
                    "half_w": half_w,
                    "is_br": is_br,
                    "tier": 1 if is_tier1 else 2,
                    "keep": True,
                })

        if t.get("railway") in ("rail", "light_rail", "monorail", "tram") and t.get("tunnel") != "yes":
            if str(t.get("layer", "0")).startswith("-"):
                continue
            for seg in clip_polyline_to_rect(pts2d, x_min, x_max, y_min, y_max):
                if len(seg) >= 2:
                    raw_rails.append((t, seg))

    # --- Principle 3: Graph-based realistic alley pruning ---
    # Index Tier-1 arterial corridors first to prune redundant close frontage lanes
    t1_grid = defaultdict(list)
    for idx_r, ent in enumerate(raw_roads):
        if ent["tier"] != 1 or ent["is_br"]:
            continue
        pts = ent["pts"]
        for i in range(len(pts) - 1):
            ax, ay = pts[i]
            bx, by = pts[i + 1]
            for gx in range(int(min(ax, bx) // 20) - 1, int(max(ax, bx) // 20) + 2):
                for gy in range(int(min(ay, by) // 20) - 1, int(max(ay, by) // 20) + 2):
                    t1_grid[(gx, gy)].append((ax, ay, bx, by, ent["half_w"]))

    for ent in raw_roads:
        if ent["tier"] == 1:
            continue
        hw = ent["hw"]
        # Drop tiny disconnected alley stubs unconditionally
        if hw == "service" and not ent["tags"].get("name") and ent["len"] < 28.0:
            ent["keep"] = False
            dropped_counts["short_service_alley"] += 1
            continue
        # Suppress narrow parallel frontage/shadow alleys running inside an arterial's shoulder
        if hw in ("service", "living_street") or (hw in ("residential", "unclassified") and not ent["tags"].get("name")):
            pts = ent["pts"]
            parallel_hits = 0
            for px, py in pts:
                gx, gy = int(px // 20), int(py // 20)
                for ax, ay, bx, by, a_hw in t1_grid.get((gx, gy), ()):
                    d, _ = _dist_pt_to_seg(px, py, ax, ay, bx, by)
                    if d < a_hw + 5.2:
                        parallel_hits += 1
                        break
            if len(pts) > 0 and (parallel_hits / len(pts)) >= 0.70 and ent["len"] < 90.0:
                ent["keep"] = False
                dropped_counts["parallel_frontage_alley"] += 1
                continue

    # Iterative dead-end (k-core) whisker pruning on Tier-2 minor roads & alleys (6 passes)
    def _node_key(pt):
        return (int(round(pt[0] / 3.0)), int(round(pt[1] / 3.0)))

    for _pass in range(6):
        deg = defaultdict(int)
        for ent in raw_roads:
            if not ent["keep"]:
                continue
            pts = ent["pts"]
            deg[_node_key(pts[0])] += 1
            deg[_node_key(pts[-1])] += 1
            # Intermediate vertices within long multi-way polylines also count as junction anchors if shared
            for mpt in pts[1:-1]:
                deg[_node_key(mpt)] += 2

        changed = False
        for ent in raw_roads:
            if not ent["keep"] or ent["tier"] == 1:
                continue
            d0 = deg[_node_key(ent["pts"][0])]
            d1 = deg[_node_key(ent["pts"][-1])]
            if d0 <= 1 or d1 <= 1:
                # Prune isolated dead-end stubs & dangling service/living_street alleys
                if d0 <= 1 and d1 <= 1 and ent["len"] < 85.0:
                    ent["keep"] = False
                    dropped_counts["dead_end_island"] += 1
                    changed = True
                elif ent["hw"] in ("service", "living_street") and ent["len"] < 110.0:
                    ent["keep"] = False
                    dropped_counts["dead_end_alley"] += 1
                    changed = True
                elif ent["len"] < 62.0 and not ent["tags"].get("name"):
                    ent["keep"] = False
                    dropped_counts["dead_end_minor"] += 1
                    changed = True
        if not changed:
            break

    # Suppress redundant ultra-short unnamed minor block-splitter lanes (< 34m without name/sidewalk)
    for ent in raw_roads:
        if ent["keep"] and ent["tier"] == 2 and not ent["tags"].get("name") and ent["len"] < 32.0:
            ent["keep"] = False
            dropped_counts["micro_splitter_alley"] += 1

    kept_roads = [r for r in raw_roads if r["keep"]]

    # --- Principle 2: Determine explicit Sidewalk (left, right) per kept street ---
    def _sidewalk_widths(ent):
        t = ent["tags"]
        hw = ent["hw"]
        if hw in ("motorway", "motorway_link"):
            return 0.0, 0.0
        sw_tag = (t.get("sidewalk") or "").lower()
        if sw_tag in ("no", "none"):
            return 0.0, 0.0
        if ent["is_br"]:
            if sw_tag in ("both", "yes") or hw in ("trunk", "primary", "secondary", "tertiary"):
                w_b = JP_ARTERIAL_SIDEWALK_W.get(hw, 1.8)
                return w_b, w_b
            return 0.0, 0.0

        def_sw = JP_ARTERIAL_SIDEWALK_W.get(hw, 1.8 if ent["half_w"] >= 3.2 else 0.0)
        if sw_tag in ("both", "yes"):
            w = max(def_sw, 1.8)
            return w, w
        if sw_tag == "left":
            return max(def_sw, 1.8), 0.0
        if sw_tag == "right":
            return 0.0, max(def_sw, 1.8)

        # Infer left/right sidewalks from parallel OSM `footway=sidewalk` ways or urban street class
        pts = ent["pts"]
        left_hits = 0
        right_hits = 0
        reach = ent["half_w"] + 11.0
        for i in range(len(pts) - 1):
            ax, ay = pts[i]
            bx, by = pts[i + 1]
            ln = math.hypot(bx - ax, by - ay)
            if ln < 1.0:
                continue
            ux, uy = (bx - ax) / ln, (by - ay) / ln
            nx, ny = -uy, ux
            mx, my = 0.5 * (ax + bx), 0.5 * (ay + by)
            gx, gy = int(mx // 20), int(my // 20)
            for ix in range(gx - 1, gx + 2):
                for iy in range(gy - 1, gy + 2):
                    for sax, say, sbx, sby, sux, suy in sw_ev_grid.get((ix, iy), ()):
                        if abs(ux * sux + uy * suy) < 0.72:
                            continue
                        smx, smy = 0.5 * (sax + sbx), 0.5 * (say + sby)
                        sd = (smx - ax) * nx + (smy - ay) * ny
                        if ent["half_w"] - 1.5 <= abs(sd) <= reach:
                            if sd > 0:
                                left_hits += 1
                            else:
                                right_hits += 1
        if left_hits > 0 or right_hits > 0:
            w = max(def_sw, 1.85)
            return (w if left_hits > 0 or def_sw > 0 else 0.0), (w if right_hits > 0 or def_sw > 0 else 0.0)
        if def_sw > 0.0:
            return def_sw, def_sw
        return 0.0, 0.0

    # First pass: drape bridges + surface roads (collecting XYZ polylines for sidewalk generation)
    draped_surface = []
    for ent in kept_roads:
        swL, swR = _sidewalk_widths(ent)
        ent["swL"] = swL
        ent["swR"] = swR
        # Use existing high-quality drape helper for consistent bridge abutment blending & wheel clearance
        tmp_pts_list = []

        def _capture_or_add(bm, pts_xyz, hw_arg):
            add_ribbon_fn(bm, pts_xyz, hw_arg)
            if bm is bm_roads:
                tmp_pts_list.append(pts_xyz)

        span_len = math.hypot(ent["pts"][-1][0] - ent["pts"][0][0], ent["pts"][-1][1] - ent["pts"][0][1])
        is_major_hw = ent["hw"] in ("motorway", "trunk", "motorway_link", "trunk_link")
        br_clear = 6.2 if (is_major_hw or span_len >= 120.0) else min(3.2, 1.4 + span_len * 0.025)
        br_max_arch = 8.5 if (is_major_hw or span_len >= 120.0) else min(2.4, max(0.8, span_len * 0.035))
        drape_osm_highways(
            ent["tags"], ent["pts"], x_min, x_max, y_min, y_max,
            safe_z_fn, sample_elev_fn, water_z, _capture_or_add,
            bm_roads, bm_trails, bm_bridges, bridge_min_clearance=br_clear,
            abutment_z_fn=abutment_z_fn, approach_pts=approach_pts,
            road_half_w=ent["half_w"], bridge_max_arch=br_max_arch,
        )
        for xyz in tmp_pts_list:
            draped_surface.append((ent, xyz))

    # Build 0.8m asphalt raster so sidewalks cleanly terminate at cross-street intersections
    on_road_fn = _build_road_occupancy_grid(kept_roads, x_min, x_max, y_min, y_max, cell=0.8)

    corridors = CorridorIndex(cell=20.0)
    sidewalked_count = 0
    for r_idx, (ent, pts_xyz) in enumerate(draped_surface):
        swL, swR = ent["swL"], ent["swR"]
        z_bias = (r_idx % 6) * 0.004
        if swL > 0.0 or swR > 0.0:
            sidewalked_count += 1
        if swL > 0.0:
            _emit_sidewalk_ribbon(bm_sidewalks, pts_xyz, ent["half_w"], swL, +1.0, safe_z_fn, on_road_fn, z_bias=z_bias, is_water_fn=is_water_fn)
        if swR > 0.0:
            _emit_sidewalk_ribbon(bm_sidewalks, pts_xyz, ent["half_w"], swR, -1.0, safe_z_fn, on_road_fn, z_bias=z_bias, is_water_fn=is_water_fn)
        setback = 0.70 if (swL > 0.0 or swR > 0.0) else (0.55 if ent["hw"] in ("residential", "unclassified") else 0.45)
        # Register exact centerline + total clear half-width (road + sidewalk + building setback)
        pts2 = [(p[0], p[1]) for p in pts_xyz]
        corridors.add_polyline(pts2, ent["half_w"] + swL + setback, ent["half_w"] + swR + setback)

    # Also protect pedestrian trails / arcades cleanly outside road asphalt AND water
    kept_trails = 0
    for t_tags, seg in raw_trails:
        seg_r = resample_polyline_2d(seg, 8.0)
        # Split trail at asphalt or water crossings so brown footpaths never cut across ponds or roadways
        cur_run = []
        trail_hw = 1.8 if t_tags.get("highway") == "pedestrian" else 1.35
        for p in seg_r:
            in_w = is_water_fn is not None and (
                is_water_fn(p[0], p[1])
                or (cur_run and is_water_fn(0.5 * (cur_run[-1][0] + p[0]), 0.5 * (cur_run[-1][1] + p[1])))
            )
            if not on_road_fn(p[0], p[1]) and not in_w:
                cur_run.append(p)
            else:
                if len(cur_run) >= 2 and _poly_len(cur_run) >= 8.0:
                    pts_t = [(q[0], q[1], safe_z_fn(q[0], q[1]) + 0.28) for q in cur_run]
                    add_ribbon_fn(bm_trails, pts_t, trail_hw)
                    corridors.add_polyline(cur_run, trail_hw + 0.45, trail_hw + 0.45)
                    kept_trails += 1
                cur_run = []
        if len(cur_run) >= 2 and _poly_len(cur_run) >= 8.0:
            pts_t = [(q[0], q[1], safe_z_fn(q[0], q[1]) + 0.28) for q in cur_run]
            add_ribbon_fn(bm_trails, pts_t, trail_hw)
            corridors.add_polyline(cur_run, trail_hw + 0.45, trail_hw + 0.45)
            kept_trails += 1

    # Surface railways also act as building exclusions + tracks
    _rail_accepts_kind = "rail_kind" in inspect.signature(add_railway_fn).parameters
    for r_tags, seg in raw_rails:
        is_rbr = r_tags.get("bridge") == "yes"
        rk = r_tags.get("railway", "rail")
        lwz = local_water_z_fn or (lambda _x, _y: water_z)
        r_pts = [
            (x, y, (max(lwz(x, y) + 7.5, sample_elev_fn(x, y)) if is_rbr else safe_z_fn(x, y)) + 0.22)
            for x, y in resample_polyline_2d(seg, 14.0)
        ]
        if _rail_accepts_kind:
            add_railway_fn(bm_rails, r_pts, include_ballast=not is_rbr, add_catenary=not r_tags.get("service"), rail_kind=rk)
        else:
            add_railway_fn(bm_rails, r_pts, include_ballast=not is_rbr, add_catenary=not r_tags.get("service"))
        if not is_rbr:
            corridors.add_polyline(seg, 3.2, 3.2)

    stats = {
        "roads_kept": len(kept_roads),
        "roads_dropped": sum(dropped_counts.values()),
        "sidewalked": sidewalked_count,
        "trails_kept": kept_trails,
        "dropped_detail": dict(dropped_counts),
        "untouched": 0,
        "clipped": 0,
        "removed": 0,
    }
    return corridors, stats
