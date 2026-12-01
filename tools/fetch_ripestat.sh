#!/bin/sh
# Re-fetch the RIPEstat data behind data/asn-map.json.
# Usage: tools/fetch_ripestat.sh <outdir> [timestamp e.g. 2025-06-01T00:00:00]
set -e
OUT=${1:?outdir}; TS=$2; mkdir -p "$OUT"
curl -s "https://stat.ripe.net/data/country-asns/data.json?resource=KG&lod=1" > "$OUT/kg.json"
python3 -c 'import json,re,sys;d=json.load(open(sys.argv[1]))["data"]["countries"][0];print("\n".join(re.findall(r"\d+",d["routed"])))' "$OUT/kg.json" |
while read a; do
  q="resource=AS$a"; [ -n "$TS" ] && q="$q&timestamp=$TS"
  curl -s -m 180 "https://stat.ripe.net/data/bgp-state/data.json?$q" > "$OUT/bsas_$a.json"
done
# then: python3 -I tools/analyze_exits.py "$OUT" bsas_ result.json
