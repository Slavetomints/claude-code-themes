#!/usr/bin/env python3
"""Builds plugins/space-window/hooks/land.ts: which 1-degree squares of the Earth are land.

Input is Natural Earth's 1:110m land polygons (public domain, naturalearthdata.com):

    curl -LO https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson
    python3 tools/build-land-mask.py ne_110m_land.geojson

Each square is land when its centre falls inside a land polygon. The result is 360 x 180
bits, row by row from 90N and from 180W, packed and base64'd.
"""

import base64
import json
import sys
from pathlib import Path


def inside(lon, lat, ring):
    """Ray casting: is (lon, lat) inside the polygon ring?"""
    hit = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
            hit = not hit
        j = i
    return hit


def main():
    with open(sys.argv[1]) as geojson:
        features = json.load(geojson)["features"]
    polygons = []
    for f in features:
        g = f["geometry"]
        parts = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        for rings in parts:
            outer, holes = rings[0], rings[1:]
            xs = [p[0] for p in outer]
            ys = [p[1] for p in outer]
            polygons.append((outer, holes, (min(xs), max(xs), min(ys), max(ys))))

    bits = bytearray(360 * 180 // 8)
    for row in range(180):
        lat = 89.5 - row
        for col in range(360):
            lon = -179.5 + col
            land = False
            for outer, holes, (x0, x1, y0, y1) in polygons:
                if lon < x0 or lon > x1 or lat < y0 or lat > y1:
                    continue
                if inside(lon, lat, outer) and not any(inside(lon, lat, h) for h in holes):
                    land = True
                    break
            if land:
                k = row * 360 + col
                bits[k >> 3] |= 1 << (k & 7)

    encoded = base64.b64encode(bytes(bits)).decode()
    lines = [encoded[i : i + 100] for i in range(0, len(encoded), 100)]
    out = Path(__file__).resolve().parent.parent / "plugins/space-window/hooks/land.ts"
    out.write_text(
        "// Which 1-degree squares of the Earth are land: 360 x 180 bits, rows from 90N, columns\n"
        "// from 180W. Built by tools/build-land-mask.py from Natural Earth's 1:110m land polygons\n"
        "// (public domain, naturalearthdata.com). Don't edit by hand.\n\n"
        "const LAND =\n" + "\n".join(f"  '{line}' +" for line in lines)[:-2] + "\n\n"
        "let bits: Uint8Array | undefined\n\n"
        "/** Whether the point at (lat, lon) in degrees is land. */\n"
        "export const isLand = (lat: number, lon: number) => {\n"
        "  bits ??= Uint8Array.from(atob(LAND), c => c.charCodeAt(0))\n"
        "  const row = Math.min(179, Math.max(0, Math.floor(90 - lat)))\n"
        "  const col = ((Math.floor(lon + 180) % 360) + 360) % 360\n"
        "  const k = row * 360 + col\n"
        "  return ((bits[k >> 3]! >> (k & 7)) & 1) === 1\n"
        "}\n"
    )
    land = sum(b.bit_count() for b in bits)
    print(f"wrote {out}: {land} of {360 * 180} squares are land ({100 * land / (360 * 180):.1f}%)")


if __name__ == "__main__":
    main()
