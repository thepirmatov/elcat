# Routing methodology (step 1)

**Question:** how much of Kyrgyzstan's international connectivity depends on ElCat (AS8449), and is there any path around it?

## Data
| Source | What | When |
|---|---|---|
| [RIPEstat country-asns](https://stat.ripe.net/data/country-asns/data.json?resource=KG&lod=1) | 71 KG-registered ASNs, 61 routed | 29 Nov 2026 |
| [RIPEstat asn-neighbours](https://stat.ripe.net/docs/data-api/api-endpoints/asn-neighbours) | Upstream ("left") neighbours of 23 key ASNs | 13 dates, Jan 2025 – Nov 2026 |
| [RIPEstat bgp-state](https://stat.ripe.net/docs/data-api/api-endpoints/bgp-state) | Every AS path seen by RIS collectors (~300–380 peers) for every prefix of all 61 routed ASNs | 1 Jun 2025 (baseline) and 29 Nov 2026 |
| [RIPE Atlas](https://atlas.ripe.net/measurements/5001/) built-in traceroutes 5001/5004/5005 | Outbound path from 21 connected probes in KG | 1 Dec 2026, 13:35–14:19 UTC |
| [PeeringDB](https://www.peeringdb.com/ix/2145) | IXP membership in Bishkek | 1 Dec 2026 |

## Classification
For each collector path we drop prepends, then walk from the origin outward while the AS is KG-registered. The last KG AS before the first foreign AS is the **exit AS**. Each IPv4 /24 is assigned to its most-specific announced prefix and labelled:
- `elcat_only`: every path crosses AS8449.
- `mixed`: some paths do, some don't.
- `no_elcat`: none do.

AS50053 and AS219438 are excluded: they are KG-registered, but their prefixes are routed abroad (geolocated in NL/elsewhere, with only foreign neighbours).

To reproduce: `tools/fetch_ripestat.sh <dir> [timestamp]`, then `python3 -I tools/analyze_exits.py <dir> bsas_ out.json`.

## Limits (read before quoting numbers)
1. **Control plane, not traffic.** BGP shows who announces and carries routes. It does not show traffic volume, contracts or billing. A link can exist in BGP while carrying little traffic, and a contract can be "transferred to ElCat" while the physical session stays.
2. **Inbound bias.** Collector paths describe how the world reaches KG prefixes. Outbound can differ. Atlas covers outbound only for networks that host probes: there are none on Sky Mobile, and none on mobile access for MEGA or O!.
3. **Collector visibility.** Private or backup links that are not announced to RIS peers are invisible.
4. **Shares are path-weighted**, not traffic-weighted.
5. **Not checked:** bgp.he.net (no API; RIPEstat covers the same RIS/RouteViews view), CAIDA AS-relationship files (lag by months), IODA (no outage was being investigated).
