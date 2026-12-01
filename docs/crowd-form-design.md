# Crowdsourced speed-test form: design note

Goal: let readers add their own speed results, with operator and area, so results can be compared operator by operator. That is the gap public data can't fill: Ookla open data has no operator field, and M-Lab needs BigQuery.

## Constraints
- Static site, works offline, easy to mirror. No trackers.
- Readers may be at risk. Collect as little as possible, and nothing that identifies a person.

## Fields (all optional except operator and download)
| Field | Type | Notes |
|---|---|---|
| operator | select | MEGA, O!, Beeline, Aknet, ElCat, Mega-Line, Kyrgyztelecom, Saima, Skynet, Other |
| connection | select | mobile 4G/5G, home fiber/cable, other |
| region | select | 7 oblasts + Bishkek + Osh city |
| city / district | select or free text | district level at most; no street, no coordinates |
| date, hour | date + hour | rounded to the hour |
| download / upload Mbit/s, ping ms | number | from the user's own test |
| test tool | select | Speedtest, M-Lab (speed.measurementlab.net), fast.com, other |
| test server | text | e.g. "Bishkek / ElCat" or "Almaty". This separates domestic from international tests. |
| screenshot | not collected | screenshots often contain IPs and phone status bars |

Not collected: name, phone number, email, IP address, precise location, device ID.

## Submission options (the site supports all three; pick in `data/config.json`)
1. **Download/copy (default, works offline):** the form builds a JSON/CSV record that the user downloads or copies and sends through a channel you publish (e.g. a Telegram bot or an email address).
2. **POST to your own endpoint:** set `submit_url` in `data/config.json`. The endpoint should not log client IPs, should rate-limit, and should store only the fields above. Results are published as `data/crowd-results.json`, which the site renders.
3. **None:** hide the form on mirrors that cannot accept data.

## Validation and publication
- Client-side range checks (0–2000 Mbit/s, 1–2000 ms).
- Publish only aggregates per operator × region × month with **n ≥ 5**, so a single person's result can't be picked out.
- Label it clearly as self-reported and not a representative sample.

## Embedding a test in the page
The open-source M-Lab ndt7 JavaScript client could run a test inside the page. M-Lab publishes raw results **including the tester's IP address**, so it should only be an opt-in link with that warning, not embedded by default.
