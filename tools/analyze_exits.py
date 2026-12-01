"""Classify each KG-originated prefix by which KG AS hands it to a foreign AS.
Usage: python3 -I analyze.py <dir> <prefix-of-files e.g. bsas_ or old_> <out.json>
"""
import json, re, sys, glob, ipaddress, collections

d, pre, out = sys.argv[1], sys.argv[2], sys.argv[3]
kg = json.load(open(f"{d}/kg.json"))["data"]["countries"][0]
KG = set(map(int, re.findall(r"\d+", kg["routed"] + kg["non_routed"])))
ELCAT = 8449

def dedupe(p):
    o = []
    for x in p:
        if isinstance(x, list):  # AS_SET
            continue
        if not o or o[-1] != x:
            o.append(x)
    return o

per_prefix = {}
for f in glob.glob(f"{d}/{pre}*.json"):
    try:
        st = json.load(open(f))["data"]["bgp_state"]
    except Exception:
        continue
    for r in st:
        path = dedupe(r["path"])
        if len(path) < 2:
            continue
        origin = path[-1]
        # walk from origin outward until first foreign AS
        exit_as = None; foreign = None; chain = []
        for asn in reversed(path):
            if asn in KG:
                chain.append(asn); exit_as = asn
            else:
                foreign = asn; break
        pf = r["target_prefix"]
        e = per_prefix.setdefault(pf, {"origin": origin, "paths": 0, "exit": collections.Counter(),
                                       "handoff": collections.Counter(), "via_elcat": 0})
        e["paths"] += 1
        if foreign is None:
            e["exit"]["(collector inside KG)"] += 1
            continue
        e["exit"][exit_as] += 1
        e["handoff"][f"{exit_as}->{foreign}"] += 1
        if ELCAT in chain:
            e["via_elcat"] += 1

# address weighting: assign each v4 /24 to its most-specific covering announced prefix
nets = sorted([ipaddress.ip_network(p) for p in per_prefix if ":" not in p], key=lambda n: -n.prefixlen)
assigned = {}
for n in nets:
    subs = [n] if n.prefixlen >= 24 else n.subnets(new_prefix=24)
    for s in subs:
        assigned.setdefault(str(s), str(n))
cls = collections.Counter(); cls_by_origin = collections.defaultdict(collections.Counter)
for s24, pf in assigned.items():
    e = per_prefix[pf]
    tot = sum(v for k, v in e["exit"].items() if k != "(collector inside KG)")
    if tot == 0:
        c = "unknown"
    elif e["via_elcat"] == tot:
        c = "elcat_only"
    elif e["via_elcat"] == 0:
        c = "no_elcat"
    else:
        c = "mixed"
    cls[c] += 1; cls_by_origin[e["origin"]][c] += 1

res = {"slash24_total": len(assigned), "slash24_by_class": cls,
       "by_origin": {str(k): dict(v) for k, v in cls_by_origin.items()},
       "prefixes": {p: {"origin": e["origin"], "paths": e["paths"], "via_elcat_share": round(e["via_elcat"] / max(1, e["paths"]), 3),
                        "exit_as": {str(k): v for k, v in e["exit"].most_common()},
                        "handoffs": dict(e["handoff"].most_common(6))} for p, e in per_prefix.items()}}
json.dump(res, open(out, "w"), indent=1, default=dict)
print("total /24:", len(assigned), dict(cls))
hand = collections.Counter()
for e in per_prefix.values():
    hand.update(e["handoff"])
print("top handoffs (KG exit -> foreign), path counts:", hand.most_common(25))
for o, v in sorted(cls_by_origin.items(), key=lambda x: -sum(x[1].values()))[:30]:
    print(o, dict(v))
