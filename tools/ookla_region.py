"""Aggregate Ookla Open Data (Speedtest by Ookla Global Fixed and Mobile Network
Performance Maps, CC BY-NC-SA 4.0) for the 15 post-Soviet countries, per quarter.
Same method as tools/ookla_kg.py: zoom-16 tiles whose centroid falls inside a
simplified country polygon (johan/world.geo.json), test-weighted means.

Usage: python ookla_region.py <dir with XXX.geo.json> <out.json> [2025-2 2026-3 ...]
Needs: duckdb, shapely (pip install duckdb shapely).
"""
import json, os, sys
import duckdb
import numpy as np
from shapely.geometry import shape
from shapely import contains_xy

ISO = ["KGZ", "KAZ", "UZB", "TJK", "TKM", "RUS", "BLR", "UKR", "MDA", "ARM", "AZE", "GEO", "EST", "LVA", "LTU"]
geo_dir, out_path = sys.argv[1], sys.argv[2]
periods = [tuple(map(int, p.split("-"))) for p in (sys.argv[3:] or ["2025-2", "2026-3"])]
polys = {c: shape(json.load(open(os.path.join(geo_dir, c + ".geo.json")))["features"][0]["geometry"]) for c in ISO}

con = duckdb.connect(); con.execute("INSTALL httpfs; LOAD httpfs;")
res = []
for typ in ("fixed", "mobile"):
    for y, q in periods:
        m = (q - 1) * 3 + 1
        url = (f"https://ookla-open-data.s3.amazonaws.com/parquet/performance/type={typ}/year={y}/"
               f"quarter={q}/{y}-{m:02d}-01_performance_{typ}_tiles.parquet")
        a = con.execute(
            f"SELECT tile_x, tile_y, avg_d_kbps, avg_u_kbps, avg_lat_ms, tests, devices FROM '{url}' "
            f"WHERE tile_x BETWEEN 19 AND 180 AND tile_y BETWEEN 35 AND 82").fetchnumpy()
        x, yy = a["tile_x"], a["tile_y"]
        entry = {"type": typ, "period": f"{y}-Q{q}", "countries": {}}
        for c, p in polys.items():
            b = p.bounds
            pre = (x >= b[0]) & (x <= b[2]) & (yy >= b[1]) & (yy <= b[3])
            idx = np.nonzero(pre)[0]
            sel = idx[contains_xy(p, x[idx], yy[idx])]
            t = a["tests"][sel].astype(float); tt = t.sum()
            if not tt:
                entry["countries"][c] = None; continue
            entry["countries"][c] = {
                "tests": int(tt), "devices": int(a["devices"][sel].sum()), "tiles": int(len(sel)),
                "down_mbps": round(float((a["avg_d_kbps"][sel] * t).sum() / tt / 1000), 2),
                "up_mbps": round(float((a["avg_u_kbps"][sel] * t).sum() / tt / 1000), 2),
                "latency_ms": round(float((a["avg_lat_ms"][sel] * t).sum() / tt), 1)}
        res.append(entry); print(typ, y, q, {c: (v or {}).get("down_mbps") for c, v in entry["countries"].items()}, flush=True)

json.dump({"source": "Ookla Open Data, https://github.com/teamookla/ookla-open-data (CC BY-NC-SA 4.0)",
           "method": "Zoom-16 tiles with centroid inside a simplified country polygon (johan/world.geo.json); test-weighted means of tile averages. Same method as the Kyrgyzstan series.",
           "caveat": "Self-selected Speedtest users. Means, not medians, so they differ from Ookla's Speedtest Global Index. Where Speedtest is blocked or little used (Turkmenistan), samples are small and VPN users may be placed in the wrong country.",
           "data": res}, open(out_path, "w"), indent=1)
