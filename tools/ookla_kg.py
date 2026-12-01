"""Aggregate Ookla Open Data (Speedtest by Ookla Global Fixed and Mobile Network
Performance Maps, CC BY-NC-SA 4.0) for Kyrgyzstan per quarter.

Usage: python ookla_kg.py <KGZ.geo.json> <out.json>
Needs: duckdb (pip install duckdb). Reads only the needed columns over HTTP.
Tiles are zoom-16 (~610 m); we keep tiles whose centroid falls inside the KG
polygon. Means are weighted by number of tests.
"""
import json, sys
import duckdb

poly_path, out_path = sys.argv[1], sys.argv[2]
ring = json.load(open(poly_path))["features"][0]["geometry"]["coordinates"][0]
xs = [p[0] for p in ring]; ys = [p[1] for p in ring]
BBOX = (min(xs), min(ys), max(xs), max(ys))
CITIES = {"Bishkek": (74.45, 42.78, 74.75, 42.95), "Osh": (72.70, 40.47, 72.88, 40.58)}

def inside(x, y):
    c = False
    for i in range(len(ring) - 1):
        x1, y1 = ring[i]; x2, y2 = ring[i + 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c

con = duckdb.connect(); con.execute("INSTALL httpfs; LOAD httpfs;")
quarters = [(y, q) for y in (2024, 2025, 2026) for q in (1, 2, 3, 4) if not (y == 2026 and q == 4)]
res = []
for typ in ("fixed", "mobile"):
    for y, q in quarters:
        m = (q - 1) * 3 + 1
        url = (f"https://ookla-open-data.s3.amazonaws.com/parquet/performance/type={typ}/year={y}/"
               f"quarter={q}/{y}-{m:02d}-01_performance_{typ}_tiles.parquet")
        rows = con.execute(
            f"SELECT tile_x, tile_y, avg_d_kbps, avg_u_kbps, avg_lat_ms, tests, devices FROM '{url}' "
            f"WHERE tile_x BETWEEN {BBOX[0]} AND {BBOX[2]} AND tile_y BETWEEN {BBOX[1]} AND {BBOX[3]}").fetchall()
        def agg(sel):
            t = sum(r[5] for r in sel)
            if not t:
                return None
            return {"tests": t, "devices": sum(r[6] for r in sel), "tiles": len(sel),
                    "down_mbps": round(sum(r[2] * r[5] for r in sel) / t / 1000, 2),
                    "up_mbps": round(sum(r[3] * r[5] for r in sel) / t / 1000, 2),
                    "latency_ms": round(sum(r[4] * r[5] for r in sel) / t, 1)}
        kg = [r for r in rows if inside(r[0], r[1])]
        entry = {"type": typ, "period": f"{y}-Q{q}", "kyrgyzstan": agg(kg)}
        for name, (a, b, c, d) in CITIES.items():
            entry[name] = agg([r for r in kg if a <= r[0] <= c and b <= r[1] <= d])
        res.append(entry); print(entry, flush=True)

json.dump({"source": "Ookla Open Data, https://github.com/teamookla/ookla-open-data (CC BY-NC-SA 4.0)",
           "method": "Zoom-16 tiles with centroid inside a simplified KG polygon (johan/world.geo.json); test-weighted means. Quarter = tests taken in that quarter.",
           "caveat": "Self-selected Speedtest users; no operator breakdown in open data; simplified border may include or exclude edge tiles.",
           "data": res}, open(out_path, "w"), indent=1)
