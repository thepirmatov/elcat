#!/usr/bin/env python3
"""Bundle data/ and content/ into assets/data.js so the site works offline,
including when opened straight from disk (file://), with no server.

Run after editing anything in data/ or content/:
    python3 tools/build_site.py
"""
import json, os, re, glob, statistics
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda *p: json.load(open(os.path.join(ROOT, *p), encoding="utf-8"))

asn = J("data", "asn-map.json")
legal = J("data", "legal-timeline.json")
prec = J("data", "precedents.json")
impact = J("data", "impact.json")
hist = J("data", "routing", "upstream-history.json")
snap = J("data", "routing", "neighbours-snapshots.json")
atlas_out = J("data", "routing", "atlas-outbound-2026-12-01.json")
ookla = J("data", "measurements", "ookla-kg-quarterly-2024Q1-2026Q3.json")
peak = J("data", "measurements", "atlas-ping-peak-vs-night.json")
config = J("data", "config.json")
region = J("data", "region.json")
ookla_region = J("data", "measurements", "ookla-postsoviet-2025Q2-2026Q3.json")
content = {os.path.basename(p)[:-5]: json.load(open(p, encoding="utf-8")) for p in glob.glob(os.path.join(ROOT, "content", "*.json"))}

# ---- names of networks used in charts -------------------------------------
NAMES = {
    8449: "ElCat", 61010: "IPNET", 12764: "Aknet", 50223: "MEGA (Alfa Telecom)", 41750: "Mega-Line",
    12997: "Kyrgyztelecom", 41329: "Beeline (Sky Mobile)", 47237: "O! (NurTelecom)", 50251: "O! (AS2)",
    29061: "Saima", 8511: "AsiaInfo (.kg)", 25035: "Transfer", 207192: "Optinetworks", 42581: "Neotelecom",
    207369: "Skynet", 42837: "Extraline", 39659: "Infocom (gov)", 197119: "KRENA", 206718: "RFE/RL",
    61399: "KG-IX", 39819: "Optima Telecom", 48271: "City Telecom", 213173: "NSP", 216007: "Ahead",
    35168: "TNS-Plus (KZ)", 28910: "Uzbektelecom (UZ)", 41798: "Transtelecom (KZ)", 9198: "Kazakhtelecom (KZ)",
    9002: "RETN", 3216: "Vimpelcom (RU)", 12389: "Rostelecom (RU)", 209141: "China Mobile Intl (RU)",
    205103: "Telegraph42 (DE)", 25091: "IP-Max (CH)", 6939: "Hurricane Electric (US)", 12297: "Telecom Armenia (AM)",
    31500: "GNM", 57304: "RETN-RU", 41327: "Fiber Telecom (IT)", 47864: "V-NET (NL)", 206446: "Cloud Lease",
    215174: "ProNow", 40676: "Psychz (US)", 43727: "Kvant-Telecom (RU)", 14593: "Starlink",
}
CAT = {8449: "elcat", 61010: "ipnet", 35168: "tns", 41798: "kz", 9198: "kz", 28910: "uz",
       12389: "ru", 3216: "ru", 209141: "ru", 57304: "ru", 43727: "ru", 47237: "kgother", 29061: "kgother",
       12764: "kgother", 50223: "kgother", 207192: "kgother"}
cat = lambda a: CAT.get(a, "intl")

# ---- upstream history swimlane --------------------------------------------
lanes = []
for a in ["12764", "50223", "41750", "12997", "41329", "47237", "61010", "8449"]:
    row = {"asn": int(a), "name": NAMES[int(a)], "cells": []}
    for t in hist["dates"]:
        ups = hist["asns"].get(a, {}).get(t, [])
        tot = sum(u["power"] for u in ups) or 1
        row["cells"].append({"date": t, "ups": [{"asn": u["asn"], "name": NAMES.get(u["asn"], "AS%d" % u["asn"]),
                                                  "cat": cat(u["asn"]), "share": round(u["power"] / tot, 3)} for u in ups]})
    lanes.append(row)

# ---- network map graph -----------------------------------------------------
ACCESS = [12764, 50223, 41750, 12997, 41329, 29061, 8511, 25035, 61399, 207192, 42581, 207369]
TRANSIT = [8449, 61010, 47237]
def graph(t):
    s = snap["snapshots"][t]
    edges, foreign = [], set()
    for a in TRANSIT + ACCESS:
        for u in s.get(str(a), {}).get("up", []):
            ua = u["asn"]
            if ua in TRANSIT or ua in ACCESS or ua not in NAMES and ua not in CAT:
                pass
            if ua not in TRANSIT and ua not in ACCESS:
                foreign.add(ua)
            edges.append({"from": ua, "to": a, "power": u["power"]})
    # keep the foreign carriers that matter (power >= 40 or upstream of a gateway)
    keep = {e["from"] for e in edges if e["from"] in foreign and e["power"] >= 150}
    edges = [e for e in edges if e["from"] not in foreign or e["from"] in keep]
    return {"foreign": sorted(keep, key=lambda x: -sum(e["power"] for e in edges if e["from"] == x)), "edges": edges}
netgraph = {"before": graph("2025-06-01"), "after": graph("2026-11-29")}
ops = {o["asn"]: o for o in asn["operators"]}
nodes = {}
for a in set(TRANSIT + ACCESS) | set(netgraph["before"]["foreign"]) | set(netgraph["after"]["foreign"]):
    o = ops.get(a, {})
    nodes[a] = {"asn": a, "name": NAMES.get(a, "AS%d" % a), "cat": cat(a),
                "layer": "transit" if a in TRANSIT else "access" if a in ACCESS else "foreign",
                "role": o.get("role"), "brand": o.get("brand"), "dependency": o.get("elcat_dependency_2026_11"),
                "kg_ix": o.get("kg_ix"),
                "ripestat": "https://stat.ripe.net/app/launchpad/AS%d" % a,
                "neighbours_api": "https://stat.ripe.net/data/asn-neighbours/data.json?resource=AS%d" % a}
for f in asn["foreign_upstreams"]:
    if f["asn"] in nodes:
        nodes[f["asn"]]["country"] = f.get("country"); nodes[f["asn"]]["note"] = f.get("note")

# ---- atlas probes ------------------------------------------------------------
probe_rows = []
for pid, v in peak["probes"].items():
    a = v["asn"]
    path = "IPNET" if a in (61399, 50251, 29061, 206718, 47237) else "ElCat"
    r = {"probe": int(pid), "asn": a, "name": NAMES.get(a, "AS%s" % a), "path": path,
         "url": "https://atlas.ripe.net/probes/%s/" % pid}
    for w in ("pre", "mid", "post"):
        x = v.get(w + "_1005")
        if x:
            r[w] = {"loss": x["loss_pct"], "rtt": x["off_ms"], "evening": x["evening_inflation_ms"]}
    probe_rows.append(r)
probe_rows.sort(key=lambda r: (r["path"], r["name"], r["probe"]))

# ---- IODA daily index (KZ vs KG, Jan 2022) ------------------------------------
def ioda_daily(fn):
    d = J("data", "measurements", fn)
    for series in d["data"]:
        for s in series:
            if s["datasource"] == "gtr":
                per = 86400 // s["step"]; out = []
                for k in range(0, len(s["values"]), per):
                    ch = [x for x in s["values"][k:k + per] if isinstance(x, (int, float))]
                    out.append(sum(ch) / len(ch) if ch else None)
                base = statistics.mean(out[:2])
                return [round(x / base, 3) if x else None for x in out]
kz = ioda_daily("ioda-KZ-2022-01-03_11.json"); kgx = ioda_daily("ioda-KG-2022-01-03_11.json")
ioda = {"dates": ["2022-01-%02d" % d for d in range(3, 3 + len(kz))], "KZ": kz, "KG": kgx,
        "source": "https://api.ioda.inetintel.cc.gatech.edu/v2/signals/raw/country/KZ?from=1641168000&until=1641945600"}

# ---- sources registry --------------------------------------------------------
PUBLISHERS = {"cbd.minjust.gov.kg": {"ru": "Минюст КР — база НПА", "en": "Ministry of Justice KR — legal database"},
              "record.minjust.gov.kg": {"ru": "Минюст КР — реестр юрлиц", "en": "Ministry of Justice KR — company register"}, "stat.ripe.net": "RIPEstat (RIPE NCC)",
              "atlas.ripe.net": "RIPE Atlas", "peeringdb.com": "PeeringDB", "www.peeringdb.com": "PeeringDB",
              "netblocks.org": "NetBlocks", "freedomhouse.org": "Freedom House", "www.accessnow.org": "Access Now",
              "kaktus.media": "Kaktus.media", "24.kg": "24.kg", "economist.kg": "Economist.kg", "knews.kg": "K-News",
              "www.akchabar.kg": "Akchabar", "akchabar.kg": "Akchabar", "www.azattyqasia.org": "Azattyq Asia (RFE/RL)",
              "www.hrw.org": "Human Rights Watch", "cpj.org": "CPJ", "president.kg": {"ru": "Президент КР", "en": "President of KR"},
              "media.kg": "Media Policy Institute", "www.interfax.ru": "Interfax", "rg.ru": "Rossiyskaya Gazeta",
              "ipnet.kg": "IPNET", "www.elcat.kg": "ElCat", "beeline.kg": "Beeline KG", "www.o.kg": "O!",
              "ru.themoscowtimes.com": "The Moscow Times", "github.com": "GitHub (Ookla Open Data)",
              "api.ioda.inetintel.cc.gatech.edu": "IODA (Georgia Tech)", "samenacouncil.org": "SAMENA Council",
              "pulse.internetsociety.org": "Internet Society Pulse", "meduza.io": "Meduza", "ifex.org": "IFEX",
              "www.rferl.org": "RFE/RL", "csometer.info": "CSO Meter", "www.article19.org": "ARTICLE 19",
              "the-tech.media": "The Tech", "apps.db.ripe.net": "RIPE Database", "zakon.kg": "Zakon.kg",
              "oc-media.org": "OC Media", "en.orda.kz": "Orda.kz", "hetq.am": "Hetq", "timesca.com": "The Times of Central Asia",
              "www.intellinews.com": "bne IntelliNews", "old.asiaplustj.info": "Asia-Plus", "kun.uz": "Kun.uz", "opennet.net": "OpenNet Initiative",
              "oecd.org": "OECD", "www.internetsociety.org": "Internet Society", "en.zona.media": "Mediazona",
              "bestbroadbanddeals.co.uk": "BestBroadbandDeals (ex-Cable.co.uk)"}
WHAT = {s["url"]: s["what"] for s in asn["sources"]}
urls = {}
def walk(x, ctx):
    if isinstance(x, dict):
        for k, v in x.items():
            walk(v, ctx)
    elif isinstance(x, list):
        for v in x:
            walk(v, ctx)
    elif isinstance(x, str):
        for u in re.findall(r"https?://[^\s\"'<>)]+", x):
            urls.setdefault(u.rstrip(".,;"), set()).add(ctx)
        if re.fullmatch(r"data/[\w./-]+\.json", x):
            urls.setdefault(x, set()).add(ctx)
for name, obj in (("network", asn), ("legal", legal), ("precedents", prec), ("impact", impact), ("compare", region)):
    walk(obj, name)
for lang, c in content.items():
    walk(c.get("summary", {}), "summary")
sources = []
for u in sorted(urls, key=lambda u: (urlparse(u).netloc or "~local", u)):
    host = urlparse(u).netloc
    sources.append({"url": u, "host": host or "local data", "publisher": PUBLISHERS.get(host, host or {"ru": "Данные проекта", "en": "Project data"}),
                    "what": WHAT.get(u, ""), "used_in": sorted(urls[u])})

bundle = {
    "config": config, "content": content,
    "asn": {"meta": asn["meta"], "headline": asn["headline_metrics"], "findings": asn["findings"],
            "operators": asn["operators"], "ixps": asn["ixps"], "hosting": asn["domestic_hosting_check_2026_12_01"],
            "ipnet": asn["ipnet_profile"], "open_questions": asn["open_questions"]},
    "legal": legal, "precedents": prec, "impact": impact,
    "lanes": {"dates": hist["dates"], "rows": lanes, "source": hist["source"]},
    "net": {"nodes": nodes, "graph": netgraph, "source": snap["source"]},
    "atlas_out": atlas_out, "ookla": ookla, "probes": probe_rows, "ioda": ioda,
    "sources": sources,
    "region": region, "ookla_region": ookla_region,
}
cp = os.path.join(ROOT, "data", "crowd-results.json")
if os.path.exists(cp):
    bundle["crowd"] = json.load(open(cp, encoding="utf-8"))
out = os.path.join(ROOT, "assets", "data.js")
with open(out, "w", encoding="utf-8") as fh:
    fh.write("/* generated by tools/build_site.py, do not edit */\nwindow.SITE_DATA=")
    json.dump(bundle, fh, ensure_ascii=False, separators=(",", ":"))
    fh.write(";\n")
print("wrote", out, os.path.getsize(out), "bytes;", len(sources), "sources")

# ---- cache busting: stamp each asset link with a short hash of its contents ----
import hashlib
for page in ("index.html", "dossier.html"):
    hp = os.path.join(ROOT, page)
    html = open(hp, encoding="utf-8").read()
    def stamp(m):
        f = os.path.join(ROOT, m.group(2))
        if not os.path.exists(f):
            return m.group(0)
        v = hashlib.sha1(open(f, "rb").read()).hexdigest()[:8]
        return m.group(1) + m.group(2) + "?v=" + v + m.group(3)
    new = re.sub(r'((?:href|src)=")(assets/[\w./-]+\.(?:css|js))(?:\?v=\w+)?(")', stamp, html)
    if new != html:
        open(hp, "w", encoding="utf-8").write(new)
        print("stamped asset versions in", page)
