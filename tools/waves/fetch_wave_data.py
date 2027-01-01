#!/usr/bin/env python3
"""Fetch real Terrarium DEM elevations + OSM geometries for expansion wave cities.

Usage:
  python tools/waves/fetch_wave_data.py --wave kr1
  python tools/waves/fetch_wave_data.py --only kr-tongyeong-gangguan,kr-sokcho-cheongcho
"""

from __future__ import annotations

import argparse
import json
import math
import sys
import time
import urllib.parse
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
TOOLS_SEOUL = REPO_ROOT / "tools" / "seoul"
TOOLS_JAPAN = REPO_ROOT / "tools" / "japan"
TOOLS_WORLD = REPO_ROOT / "tools" / "world"
TOOLS_WAVES = REPO_ROOT / "tools" / "waves"
for p in (str(TOOLS_SEOUL), str(TOOLS_JAPAN), str(TOOLS_WORLD), str(TOOLS_WAVES)):
    if p not in sys.path:
        sys.path.insert(0, p)

from city_catalog import WAVE_CITIES  # noqa: E402
from fetch_japan_data import decode_png_rgb_256, http_req  # noqa: E402
from fetch_overseas_data import OVERPASS_ENDPOINTS, fetch_osm_api_tiled  # noqa: E402

SCRATCH = Path(r"C:\Users\PC\.gemini\antigravity\brain\a5a376d1-2ff8-409f-91a1-22400ccad6d5\scratch")
_TERRARIUM_CACHE: dict[tuple[int, int, int], list[tuple[int, int, int]] | None] = {}


def fetch_elev_rect(stem: str, lat0: float, lon0: float, half_x: float, half_y: float, n_grid: int = 36):
    out_path = SCRATCH / f"elev_{stem}.json"
    if out_path.exists() and out_path.stat().st_size > 1200:
        print(f"CACHED ELEV {stem}", flush=True)
        return

    cos_lat = math.cos(math.radians(lat0))
    gx0, gx1 = -half_x - 100.0, half_x + 100.0
    gy0, gy1 = -half_y - 100.0, half_y + 100.0
    z = 13

    def latlon_to_tile_px(lat: float, lon: float):
        n = 2**z
        lat_r = math.radians(max(-85.0, min(85.0, lat)))
        tx_f = (lon + 180.0) / 360.0 * n
        ty_f = (1.0 - math.asinh(math.tan(lat_r)) / math.pi) / 2.0 * n
        tx, ty = int(tx_f), int(ty_f)
        px = min(255, max(0, int((tx_f - tx) * 256)))
        py = min(255, max(0, int((ty_f - ty) * 256)))
        return tx, ty, px, py

    elevs = []
    for j in range(n_grid):
        y = gy1 - (gy1 - gy0) * (j / (n_grid - 1))
        lat = lat0 + y / 111320.0
        for i in range(n_grid):
            x = gx0 + (gx1 - gx0) * (i / (n_grid - 1))
            lon = lon0 + x / (111320.0 * cos_lat)
            tx, ty, px, py = latlon_to_tile_px(lat, lon)
            ck = (z, tx, ty)
            if ck not in _TERRARIUM_CACHE:
                url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{tx}/{ty}.png"
                try:
                    raw = http_req(url, retries=2, timeout=30)
                    _TERRARIUM_CACHE[ck] = decode_png_rgb_256(raw)
                except Exception:
                    _TERRARIUM_CACHE[ck] = None
            pixels = _TERRARIUM_CACHE[ck]
            if pixels:
                r, g, b = pixels[py * 256 + px]
                h = (r * 256.0 + g + b / 256.0) - 32768.0
                if h < -120.0 or h > 8900.0:
                    h = 0.0
            else:
                h = 0.0
            elevs.append(round(h, 2))

    payload = {
        "lat0": lat0,
        "lon0": lon0,
        "x_min": gx0,
        "x_max": gx1,
        "y_min": gy0,
        "y_max": gy1,
        "nx": n_grid,
        "nz": n_grid,
        "elevations": elevs,
        "source": f"AWS Terrarium DEM z={z}",
    }
    out_path.write_text(json.dumps(payload), encoding="utf-8")
    c_val = elevs[(n_grid // 2) * n_grid + n_grid // 2]
    print(f"SAVED ELEV {stem}: min={min(elevs):.1f}m max={max(elevs):.1f}m center={c_val:.1f}m", flush=True)


def fetch_osm_rect(stem: str, lat0: float, lon0: float, half_x: float, half_y: float):
    out_path = SCRATCH / f"osm_{stem}.json"
    if out_path.exists() and out_path.stat().st_size > 20000:
        print(f"CACHED OSM {stem}: {out_path.stat().st_size // 1024} KB", flush=True)
        return

    cos_lat = math.cos(math.radians(lat0))
    pad = 260.0
    lon_min = lon0 - (half_x + pad) / (111320.0 * cos_lat)
    lon_max = lon0 + (half_x + pad) / (111320.0 * cos_lat)
    lat_min = lat0 - (half_y + pad) / 111320.0
    lat_max = lat0 + (half_y + pad) / 111320.0
    bbox = f"{lat_min:.6f},{lon_min:.6f},{lat_max:.6f},{lon_max:.6f}"

    query = (
        f"[out:json][timeout:110][bbox:{bbox}];("
        'way["building"];'
        'way["building:part"];'
        'way["highway"];'
        'way["aerialway"];'
        'way["railway"~"rail|light_rail|monorail|tram|subway|station"];'
        'way["natural"~"water|coastline|wood|sand|beach|scrub|cliff|rock"];'
        'way["waterway"];'
        'way["water"];'
        'way["leisure"~"park|garden|pitch|recreation_ground"];'
        'way["landuse"~"grass|forest|meadow|recreation_ground|port|harbour|harbor"];'
        'way["man_made"~"bridge|pier|breakwater|lighthouse|tower|quay"];'
        'way["historic"];'
        'way["tourism"];'
        'way["bridge"];'
        'way["amenity"="parking"];'
        'node["historic"];'
        'node["tourism"];'
        'node["aerialway"];'
        'node["man_made"~"tower|lighthouse|bridge"];'
        'relation["natural"="water"];'
        'relation["waterway"="riverbank"];'
        'relation["water"];'
        'relation["building"];'
        'relation["leisure"~"park|garden"];'
        ");out geom;"
    )
    body = urllib.parse.urlencode({"data": query}).encode("utf-8")

    elements = None
    for ep in OVERPASS_ENDPOINTS:
        try:
            print(f"Fetching Overpass {stem} via {ep.split('/')[2]} ...", flush=True)
            raw = http_req(ep, data=body, retries=2, timeout=115)
            txt = raw.decode("utf-8", errors="ignore").strip()
            if not txt.startswith("{"):
                raise RuntimeError(f"Non-JSON: {txt[:120]}")
            data = json.loads(txt)
            if "elements" in data and len(data["elements"]) > 0:
                elements = data["elements"]
                break
        except Exception as exc:
            print(f"  Endpoint {ep.split('/')[2]} failed: {exc}", flush=True)
            time.sleep(2.5)

    if elements is None:
        print(f"Falling back to 4x4 OSM API /map for {stem} ...", flush=True)
        elements = fetch_osm_api_tiled(stem, lon_min, lat_min, lon_max, lat_max, grid_n=4)

    if elements is None:
        raise RuntimeError(f"Failed all OSM sources for {stem}")

    out_path.write_text(json.dumps({"elements": elements, "pois": []}, ensure_ascii=False), encoding="utf-8")
    print(f"SAVED OSM {stem}: {len(elements)} elements ({out_path.stat().st_size // 1024} KB)", flush=True)
    time.sleep(1.2)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--wave", help="Comma-separated wave tags: kr1,kr2,eu,asia,am,mea")
    ap.add_argument("--only", help="Comma-separated city IDs")
    args = ap.parse_args()

    waves = set(args.wave.split(",")) if args.wave else None
    only = set(args.only.split(",")) if args.only else None

    for c in WAVE_CITIES:
        if waves and c["wave"] not in waves:
            continue
        if only and c["id"] not in only and c["stem"] not in only:
            continue
        print(f"\n=== FETCHING {c['id']} ({c['name']}) ===", flush=True)
        fetch_elev_rect(c["stem"], c["lat"], c["lon"], c["half_x"], c["half_y"])
        fetch_osm_rect(c["stem"], c["lat"], c["lon"], c["half_x"], c["half_y"])


if __name__ == "__main__":
    main()
