# Progress log

Newest first. What was done, what's next, blockers.

## 2026-12-17 — Humidity interpolation check: H1's size depends on it

A contrail researcher advised checking how specific humidity is read between ERA5 levels. Descriptive; the logged H1
(6.44 [4.92, 12.1], not supported) is unchanged.

- `stratum/evaluate/humidity_check.py` (+ tests, checked against pycontrails' own `log-q-log-p` and `cubic-spline`),
  CLI `stratum humidity-check`, Colab `13a_humidity_check` (exact version on Drive data; **not run yet**).
- `scripts/humidity_check_public.py`: the same check from release v1.0.0 and public ERA5, run locally on all 12 days
  (`reports/humidity_check/public_release.json`; 309,771 labelled segments, 1,460 positives). Ratio: pre-registered
  linear in ln p **6.0** [4.7, 10.7] (6.58 with exact positions), linear in p **5.4** [4.4, 9.3], cubic spline **3.6**
  [2.8, 5.1], ln q–ln p **3.0** [2.0, 3.9]. The whole interval stays above 1 for every method.
- Wording changed from "about six times" to "about three to six times" where it is a headline; /results §3 has the table.
- **Model levels:** one hour fetched in ~40 s per time step on a laptop, so ~3–4 h for 12 days; in a one-hour sample (1 Feb
  2026, 19 UTC) model levels flagged 127 segments vs 178 (our rule) and 112–129 (the two finer methods). Full run: after 7 Jan.

## 2026-12-17 — Example flights page, quick menu, no-WebGL fallback

- **/examples** (open item 26): THA901 (1 Feb 2026, FL410; physics stretch 19:27–20:34 UTC; detector v3 matched a line in
  4 of 4 images, 1.2–1.7 px) and UAE353 (1 Sep 2025, FL400; 91 flagged minutes, ERA5 high cloud 0.98; absent from the labelled
  release, so "unknown"). Numbers from the web build, `explain/` and release v1.0.0.
- **Home:** quick menu in the hero (Problem, Method, Results, Limits, Roadmap, Team).
- **Audit of 27 pages at 390 px** (names, labels, alt text, duplicate ids, headings, overflow) and of 8 pages without WebGL: /map and
  /now crashed without WebGL2 (the map page rendered four times); now `components/NoWebGL.tsx` says why and links to the text pages.

## 2026-12-09 — Corrections after an independent review; day-ahead report card score

Requested by Shrugal ("fix everything which we have left"), working from an outside audit (7 Dec) and four
AI review lists (5 Dec). The logged results (H1–H4, the logged decision layer) are unchanged.

- **Recounted from the v1.0.0 release** (`segments_predictions_labels.parquet`, `decisions/*.csv`): 312,276 rows,
  309,771 labelled, 1,460 matched positives (344 flights), B1 9,607; 321 alerts / 388 stretches, 249 on 1 Feb,
  533 t summed medians; 91 % of logged alerts' alternative levels use less fuel in OpenAP (fuel total −12 t in the
  full run). Shown next to the full-run numbers on /results ("§2b · Check it yourself").
- **Fairer H2 comparison** (descriptive, public data): mean season BSS vs B3 0.860, vs calibrated B3 −0.036,
  vs RATE −0.179, vs LOGIT +0.049; RHi-only logistic AUROC ≥ STRATUM in 3 of 4 folds. On /results.
- **Wording fixed site-wide:** "physics and satellite agree" (1.05 is an assumption-dependent check; v3 gives 1.48);
  "82.5 % of contrails" → of the *pixels* all three experts marked (object recall 0.39); "confirmed" contrails →
  matched (~14 % chance); "close to expert level" removed; EU rule = non-CO₂ MRV mandatory for all flights to and
  from the EEA from 1 Jan 2027 (European Commission page, checked 9 Dec); competitors add Sankar et al. 2026
  (AA/Flightkeys RCT), Google–Cathay (Sep 2026) and SATAVIA–Etihad; "first" removed. Teoh 2024's "2 % of
  flights → 80 % of EF (2019)" checked against the abstract (the audit's "2.7 %" was wrong; kept 2 %).
- **/airlines** calculator: per advised change from D-006 (79 kg fuel, ~13 t modelled CO₂e), no yearly
  extrapolation, no per-airline allocation, no "× cheaper than the EU carbon price".
- **/now**: renamed experimental outlook; shows forecast run age, position age and coverage; **advice pauses** when
  positions are > 20 min old, the forecast run is > 36 h old, or the sky is a recording.
- **Home**: Problem / Product / Customer / Ask panel, limits line, DOI link. **About the data §4**: AI
  acknowledgment in the form Conrad asked for (tools, how, extent, how we checked).
- **Report card**: the same-day forecast is usually published during the day it covers (issued 09–22 UTC), so
  `scripts/report_day_ahead.py` re-scores the stored lines against the previous day's build, kept only if issued
  before the day began; the `report` Action now publishes `day_ahead.json` daily; `forecast_issued` is recorded.
- Innovation Brief v2 (STRATUM folder `Documents/STRATUM_Innovation_Brief_v2.md/.pdf`, 2,123 / 3,000 words).

## 2026-12-03 — The film is on Home

- The Innovation Video plays inside Home, hosted on this site: the film's own opening screen, then click or Space
  to pause, arrows to skip, F for full screen, R to restart; nothing is downloaded before play. A link below goes
  to YouTube (id KpcwmnZ-3jY). `FilmPlayer.tsx`, `site.film`.
- Workers assets are limited to 25 MB a file, so each version (1920 px, 133 MB; phones 854 px, 36 MB) is kept as
  2 MB parts in `web/public/film/` and joined with byte ranges by `web/worker/film.js` (tests/film.test.ts).
- Film v11: a live-advice scene (recorded 3 Dec 2026), new flight cameras, seven screens under spotlights. On computers with a
  graphics chip, "Play the film" runs the film itself (`web/public/film/live/`, about 29 MB, fetched only after the click);
  phones and weak computers get the video (v2, the same cut); if the film stutters the page moves to the video at the same moment.
- Tab icon: browsers kept the old one, so the icons have new file names (`icon-v2.svg`, `icon-48-v2.png`,
  `icon-512-v2.png`), `favicon.ico` exists, and the service worker cache is v4.

## 2026-12-02 — New logo

- New mark (thin globe, layers of sky, a plane lifting out of them) and a one-line wordmark: site header,
  favicon, app icon, `logo.svg`/`logo.png`, link-preview image. No copy, data or results changed.

## 2026-11-13 — Website ready for the Conrad judges (checklist of 37 items)

**Done**
- New pages: `/innovation` (what's new, a sourced comparison with existing tools, IP and the DLR
  CC BY-NC limit), `/next` (dated roadmap, why Meteosat-9 rather than INSAT-3D, what STRATUM can't
  do yet), `/business` (customers with who pays / who uses, how we reach them, cited market size,
  proposed price ₹50,000 per aircraft a year, running costs, funding need ≈ US$1,400 a year),
  `/glossary`, `/references` (same list as the Innovation Brief). All copy in `web/src/content/judges.ts`.
- Home: plain opening line, "Start here" path, the four results in one sentence each, the
  can't-do-yet box, "Few checks over India" instead of "The India gap", H3 worded as a model
  result, status updated with links to Results and What's next, video slot (`site.videoUrl`).
- Team: our story, mission, vision and values, roles in sentences; team photo slot (`teamPhoto`).
- H2 now names the pycontrails latitude correction (B3); H4 states its night definition.
- /airlines: leads with the cautious estimate, caveats the 12-day scale-up, one night definition
  (IST, with a note on H4's local solar time), "top 10 %" tile removed (also on /routes), a
  shadow-trial call to action. /now: H1 caveat and the snapshot's age next to the numbers.
  /report and /advisory: "once a day" instead of "every morning".
- Data & code: plain AI-use statement matching this log, privacy (callsigns on live pages,
  ICAO24 never shown or stored, hashed ids in research data), one rule for satellite images
  (pictures with © EUMETSAT, never numerical data), all-versions DOI. Data table, README:
  `/advisory`, `/live`, `/game` replaced by the pages in the menu; Bengaluru; all-versions DOI.
- Protocol PDF: a cover note (Monte Carlo 20 → 100, the January dates, repository now public).
- Progress entries explain 421 contrails vs 1,564 segments and 680,387 vs 334,211 segments;
  coverage-audit result added (D-007); deviations D-006 and D-007 shown on Methods.
- New night-theme logo (`public/logo.svg`, `logo.png`), favicon, app icon, link-preview image
  (`og-image.png`, Open Graph + Twitter tags). Reduce-motion switch in the footer; the
  /flight chart reads as one sentence to screen readers; two low-contrast text colours raised.
- e2e: the five new pages render and fit a phone.

**Next**
- Team photo and individual photos (Team page); the Innovation Video URL (Home).
- Team to confirm: the proposed price, the funding sources, the origin sentence of the story.
- Ask the researchers who replied for permission before quoting them.
- Freeze a judging version before submitting (`docs/judging_freeze.md`).

## 2026-10-29 — "Be the controller" and the narrated story

**Done**
- /3d "🎮 Be the controller": 1 Feb 2026, 18:30–19:30 IST. Twelve real airliners heading into
  lasting-contrail air, chosen where a wrong call is costly and mixing the right answers
  (descend / climb / leave it). The visitor picks ▲ 2,000 ft, ▼ 2,000 ft or – for each, flies the
  hour (planes change level, contrails form or not), then You vs STRATUM: warming avoided net of
  the extra fuel's CO₂ and the fuel, scored with Live advice's sums (lib/advice levelChoice);
  STRATUM picks from the same three moves. "Watch STRATUM's choices" replays its hour.
  Check: all ▼ 115 t for 999 kg vs STRATUM 126 t for 585 kg; all ▲ −3.9 t; all – 0.
- The story is narrated (browser speech, English or Hindi with the site's language; 🔊 switch).

## 2026-10-29 — "Your flight, in 3D"

**Done**
- /3d "✈ Fly your own flight" (and "Fly it in 3D" on /flight): pick two airports, a departure
  in the forecast window, the aircraft and the level; the 3D sky rides along from the runway:
  take-off and climb (per-point altitude in the engine), cruise on the forecast with Live
  advice's maths (spans, ceilings, cautious alert), STRATUM's advice applied ("If they had
  listened" on by default), descent and landing, then a postcard: minutes in lasting-contrail
  air, the advice, warming avoided (p50, cautious) and extra fuel, a car-km comparison at
  ~0.14 kg CO₂/km (stated as approximate), "no real flight was changed". The flights expected
  around it (yesterday's records) fly too. Shareable link /3d?fly=CCU-DEL&dep=…&type=…&fl=….
- Test 29 Oct, CCU→DEL 20:30 IST, A20N FL380: 28 min in lasting air, descend to FL360,
  17.0 t CO₂e avoided (cautious 4.6 t) for 43 kg fuel. BLR→DEL at FL360: no lasting air.

## 2026-10-29 — The 3D sky, live ("● Live now")

**Done**
- /3d?date=live: the airliners in the air over India right now (the live feed, with routes and
  types; the recorded sky if OpenSky is down, labelled) on their paths ahead, over today's
  ECMWF forecast humid air (outlook B1, every level), in real time by default. Each plane's
  lasting contrails are drawn where its path crosses lasting-contrail air (as on Live advice,
  lifetime the CoCiP median 3.8 h), and "If they had listened" applies Live advice's alerts:
  the planes change level around each stretch and those contrails do not form. Ride-along works
  live. The satellite view stays for past days. web/src/lib/liveSky.ts + tests.
- First run (29 Oct, 17:40 IST): 233 airliners, 3 alerts, 21 t CO₂e of warming avoided if
  followed.

## 2026-10-28 — 3D sky: "What the satellite saw" (proof from space)

**Done**
- A third view on /3d: Meteosat-9 in the sky (south-west, drawn large and labelled "36,000 km
  up · not to scale"), its scan sweeping India south to north every 15 minutes as a curtain of
  light (shown only when the clock runs slowly enough to read it), and the contrails our
  learned detector (v3) found in that day's real Meteosat-9 images and matched to the flight,
  as cyan lines at each image time, where the satellite saw them (drifted by the wind), with a
  flash as they appear. Derived lines only, never the images; EUMETSAT credited on the page.
- Counter: contrails confirmed so far / the day's total (1 Feb 2026: 183), with the H1 line
  ("physics flags about 6× more lasting contrails than the satellite sees").
- Ride-along in this view joins the next plane whose contrail the satellite confirms while it is
  still flying, 12 minutes before: "Meteosat-9 will image this stretch at 16:15 UTC…" →
  "✓ Confirmed by Meteosat-9 at 16:15 UTC"; the camera swings out to show the cyan line and
  the plane together.
- The story (/3d?tour=1, now ~1½ min) adds the satellite beat between the contrails and the
  advice: "Is it real?…", the confirmation, then the H1 line. Fixed: the story's ride saw the
  view a render late; a plane leaving mid-story no longer speeds the clock past midnight.

## 2026-10-27 — 3D sky: "If they had listened", and the one-minute story

**Done**
- /3d switch "As flown | If they had listened": each D-006 alert of the day (56 on 1 Feb) makes
  its plane change level 5 minutes before its stretch and return 5 minutes after (eased, nose
  pitched, teal strobe); the CoCiP contrails inside an advised stretch of that flight fade and
  do not form. Live counter of warming avoided so far (p50, cautious p05), extra fuel and planes
  moved; the day's total equals the published one (1 Feb: 2,644 t CO₂e, 11 t fuel), as on
  /replay. Ride-along picks the next alerted plane and narrates the move (advice ahead →
  descending → below the layer: no lasting contrail → back → what it saved).
- The story (/3d?tour=1, or "Watch the story (1 min)"): seven captions over ~68 s, from late
  afternoon into the night of 1 Feb 2026: the airliners, the humid layer, the contrails, the
  switch, a ride-along dodge, the day's total, "Move the plane. Lose the cloud." Any touch,
  drag, wheel or key hands control back. Booth mode now plays it. 3D sky is the first featured
  tile on Home.
- Fixed: ride-along camera (it stopped at once because the clock jump reached the scene a
  frame late); proper airliner model with navigation lights; haze clears around the camera.
- tests/sky.test.ts: level easing, sun position (noon, sunset, midnight), height scale.

## 2026-10-27 — The sky in 3D, rebuilt (/3d, now in the menu)

**Done**
- web/src/three/sky.ts + pages/Sky3D.tsx: one real day over India, minute by minute.
  Physically based sky (three.js Sky) with the sun where it was over India (NOAA solar
  position), day → dusk → night with stars and city lights (cities.geojson by population plus a
  scatter of towns); ground drawn from Natural Earth outlines. Humid air (B1 / B3 / STRATUM,
  every flight level) as soft shimmering particle sheets, blended hour to hour. All ~2,100
  tracked airliners of the day fly their real tracks (level: the one CoCiP flagged, else
  FL350), with strobes, orange while making a lasting contrail. The 300 CoCiP lasting
  contrails (segments_B1) are drawn as the aircraft passes, then spread and fade over their
  CoCiP lifetime. "Ride along": a chase camera behind the next contrail-maker (or any plane
  clicked). Cinematic opening, bloom on desktop, heights ×40. 60 fps on a laptop GPU.
- Honest labels on the page: real flights and ERA5 weather; contrails do not drift with the
  wind here; heights stretched 40×.

## 2026-10-27 — Site trimmed for the Conrad prototype

**Done**
- Menu down from 20 to 14 pages, in three groups (things you can do / to learn / research and
  the rest). Left out of the menu and Home but still open by link (nothing already shared
  breaks): Progress (now a link at the end of Methods), Beat STRATUM, Live sky (its "planes
  above me" is now the Near picker on Live advice: a city or the visitor's location, kept in the
  browser; the board filters to 200 km and each card says where to look in the sky), Advisories
  (Next 12 hours on Live advice covers it), Routes & airlines (its tiles, hour chart and airline
  bars are now §4 of For airlines, with a link to the full breakdown), Contact (now part of Team;
  footer link → /team#contact).
- Live advice warns when the aircraft feed is thin. 27 Oct ~13 UTC: OpenSky degraded worldwide
  (599 aircraft on the planet, 0 over India); adsb.lol answers again but allows only 500
  requests a day, too few to replace it.
- Fallback for presentations: the `live` Action keeps the last snapshot with ≥ 150 airliners as
  india-good.json; a real snapshot (27 Oct 05:33 UTC, 261 airliners) ships with the site as
  data/live-fallback.json. When OpenSky shows < 80 airliners over India, Live advice
  (?fallback=allow) gets the recorded sky, shown as if now with a banner saying so;
  /now?demo=1 forces it. Other pages never get the recorded sky.

## 2026-10-27 — Live advice (/now): which planes should move, right now

**Done**
- /now (menu: right under Map): every airliner over India now and the flights expected in the
  next 12 hours, each checked minute by minute against today's ECMWF open-data forecast (B1,
  physics only). Advice = a level ±2,000 / ±4,000 ft within the type's ceiling (A320 family
  FL390), held only over each stretch in lasting-contrail air (±5 min; stretches < 10 min apart
  joined), given only when even the cautious estimate (EF p25 per lasting minute) beats the
  extra fuel's CO₂; numbers as on /flight (OpenAP, CoCiP EF per minute, GWP-100, efficacy 0.42).
  Odd flight levels interpolated between the forecast's 2,000-ft levels; no advice above FL420,
  below FL280, for turboprops, climbing/descending (|vs| > 500 ft/min) or landing aircraft.
- MapLibre map like /map (same basemap): forecast shading for the hour, moving planes (dead
  reckoning; the next 12 hours replayed along their routes), pulsing rings on alerts, orange
  lasting stretches, teal dashed advised stretches, "As planned / If they listen". The chosen
  flight's advice and the full advice board sit directly under the map.
- Data: live snapshot now adds aircraft type (Mictronics via tar1090-db, looked up by address,
  address not written), route (adsb.lol route database; used only if the aircraft lies on the
  leg and heads for its next stop) and vertical rate. New `schedule.yml` + scripts/schedule.py:
  yesterday's OpenSky flight records to/from/within India (26 Oct: 1,028 airline flights,
  544 placed; ~1 in 5 of India's flights) → `schedule-data` branch → /data/schedule/ via the
  Worker (re-dispatched if a day is skipped). Departure time ±10 / ±20 min depending on what
  OpenSky placed. Planned level of an expected flight = what airliners on the same route fly now,
  else same direction and length, else FL350 E / FL360 W.
- Checked: today's forecast has lasting air over India only at FL380+ (none at FL340–360), so
  the alerts are mostly high international overflights and no expected domestic flight gets
  one today; this matches the forecast file directly.
- adsb.lol's live API now answers HTTP 400 without a key (keys only for feeders): /live runs on
  OpenSky alone.
- Tests: tests/advice.test.ts (12), worker scheduleStale, e2e with every feed mocked.
- Same day, later: clicking (or hovering) any plane shows its trip: cities, departure, landing,
  travel time (estimates; route required), level and speed, and until when its lasting contrails
  could stay in the sky (CoCiP lifetimes over India: 2.5–5.3 h, median 3.8 h, 3,284 pieces, same
  by day and night). Smoother map: planes drawn every frame, glide to each new report, shading
  cross-fades between hours. Menu reordered: things to do first, then to learn, then research,
  data and team.

## 2026-10-27 — "What if we'd listened?" (/replay)

**Done**
- /replay: one real day of flights over India played twice, side by side (canvas, the whole day
  in ~48 s, scrubbable, 12 days to pick). Left: as flown, the day's 60 strongest contrail
  stretches (second analysis D-006, descriptive) forming and spreading, each lasting as long as
  CoCiP says (contrail_age_h from segments_B1 for the same flight). Right: every alert followed
  (dashed teal at the advised level, no lasting contrail). Running totals: warming avoided (p50,
  cautious p05, GWP-100, net of extra fuel), extra fuel, alerts so far.
- Totals over the 12 days match the published D-006 numbers exactly (666 alerts, 8,639,790 kg
  p50 / 4,131,355 kg p05 CO₂e, 52,387 kg fuel). Caveats on the page: contrails drawn where they
  formed (real ones drift), ATC not modelled, no real flight changed.
- web/src/lib/replay.ts + tests/replay.test.ts; e2e test; Hindi; Home tile; menu entry.

## 2026-10-24 — For airlines (/airlines), physics sandbox (/sandbox), map switch, phone fixes

**Done**
- /airlines (#6 + #7): the EU ETS non-CO₂ MRV timeline (Directive (EU) 2023/958; monitoring from
  1 Jan 2025 intra-EEA; all flights in/out of the EEA, so India–Europe, mandatory from 1 Jan 2027;
  Commission report by end 2027), checked against the Commission's aviation page on 24 Oct 2026;
  its default method uses CoCiP with forecast weather. CORSIA (CO₂ only) for Indian airlines from
  2027. Calculator from the D-006 decisions (79 kg fuel and ~13 t CO₂e avoided per alert):
  ≈ ₹1,000 of fuel per tonne avoided vs ≈ ₹9,000/t EU carbon price (defaults editable: ATF
  ₹137/L Delhi 1 Oct, €85/t, ₹106.56/€ of 19 Oct).
- /sandbox (#8): Schmidt–Appleman in the browser (web/src/lib/sac.ts, ported from
  stratum/physics, matches the Python on 7 cases), sliders, example skies, live diagram.
- /map: "Proof | Forecast" switch; the past-data mode now says what it is.
- Phone fixes: the English header was 33 px too wide at 390 px since the language button
  (theme button shows only its square under 480 px); the map's timeline and "Map shows" menu no
  longer overflow; the "most contrail-prone trips" button wraps.

## 2026-10-24 — Daily forecast report card (/report), built

**Done**
- `stratum report-card` + `.github/workflows/report.yml` (02:40 UTC, backup 06:40): yesterday's
  24 hourly Meteosat-9 images (new `every_minutes` option of `ingest_day`), contrail lines from
  the learned detector v3 (CPU), scored against the outlook that covered the day
  (`stratum/export/report_card.py`): share of seen contrails in forecast lasting-contrail air
  (±1 cell) against the chance level (share of the checkable sky the forecast marked that hour),
  and advisories confirmed / not seen / not checkable. Only derived lines and scores published
  (branch `report-data`, served by the Worker at /data/report/). Descriptive, not pre-registered.
- Test on 23 Oct (2 images, line filter): 97 lines, 37 % in forecast air vs 16 % chance (×2.3);
  3/3 checkable notices confirmed.
- /flight keeps working when the forecast is out of date (shows its hours and says so).

**Waiting on the team:** GitHub secrets EUMETSAT_KEY / EUMETSAT_SECRET, and the `detector-v3`
release (meta.json + model_fold1–5.pt from Drive). Until both exist the job skips itself.

## 2026-10-23 — "Your flight's hidden footprint" (/flight), fixes

**Done**
- /flight: a trip (from, to, departure, aircraft, level) or an airliner flying now, checked
  minute by minute along its cruise against the forecast's lasting-contrail air (B1) at every
  level FL280–FL420. Fuel CO₂ from OpenAP at 0.80 × MTOW (A20N/A21N: A320/A321 × 0.85, because
  OpenAP's neo model is ~40 % below the A320); contrail warming = minutes in lasting air × EF per
  minute of the warming contrails in our CoCiP B1 runs over India (25th/50th/75th percentile
  0.60/2.15/5.76 × 10¹² J), converted with the decision layer's AGWP factors and efficacy 0.42.
  Suggests a level within ±4,000 ft only when it cuts lasting minutes and warming + fuel. A scan
  ranks the most contrail-prone trips between the 12 busiest airports. Shareable URL; Hindi.
- Forecast and live data refresh themselves again (Worker dispatch for outlook.yml, keep_vars,
  backup cron); new AI-use statement on About the data.

## 2026-10-23 — Website in Hindi

**Done**
- Every page can be read in Hindi: a हिंदी / English switch in the header (remembered in the
  browser; `?lang=hi` links straight to it). Devanagari fonts (Hind, Teko; OFL) load only for
  Hindi readers.
- Text is keyed by the English (`web/src/i18n/hi.ts`, `hi-content.ts` for `content/site.ts`), so
  anything untranslated or later changed shows in English instead of breaking. Numbers, codes
  (FL360, H1, B1) and names stay as they are; licence credits stay as the licences word them.
- The Hindi was translated with AI (Claude) and is disclosed on About the data §4; the English is
  the reference. **Next:** a Hindi-speaking team member reviews the wording.

## 2026-10-22 — Website: live sky, forecast advisories, 3D view, literature, side menu

**Done**
- Navigation moved into a sliding side panel (Menu button), on every screen size.
- Results §6: our numbers next to six published studies (Teoh et al. 2020/2022/2024, Stuber &
  Forster 2007, Martín Frías et al. 2024, Sonabend-W et al. 2024), each checked against its
  abstract; their concentration is a share of flights, ours of cruise distance.
- Live outlook: a GitHub Action (daily 09:20 UTC) turns the latest ECMWF open-data forecast
  (CC BY 4.0) into a small build (today + tomorrow, B1/B3/SAC) plus NOTAM-style advisories,
  published as one commit on the `outlook-data` branch. Physics only (the open data lack the
  cloud fields STRATUM needs); labelled experimental.
- Site Worker (first server code): /data/outlook/* and /api/live (adsb.lol, ODbL; commercial
  flights above FL200, 60 s cache, no ICAO24 kept).
- New pages: /live ("which plane made that contrail?": sky dome with live airliners judged against
  the forecast), /advisory (notices, map, plain-language reading), /3d (humid layers and flagged
  flights in three dimensions, three.js), /game ("Beat STRATUM", data pending).
- Code for Colab 12a: per-card TreeSHAP ("Why this prediction?"), the probability-weighted
  decision layer (D-006, descriptive) and the game rounds; the site shows them once exported.

- Colab 12a done (66 min): "Why this prediction?" for all 7,036 map cards, the weighted decision
  layer (D-006: 666 alerts in the 60 strongest stretches per day, 658 without fuel credit;
  night excess 0.27 [0.24, 0.34]) and 40 game rounds (STRATUM 26/40 right, physics 20/40).
- Live sky fixed: adsb.lol alone saw few aircraft over India; a 5-minute GitHub Action now
  publishes an OpenSky snapshot (~200 airliners), merged with adsb.lol near the visitor.

**Next**
- Coverage audit (2 and 5 Nov).

## 2026-10-22 — Contrail proof viewer live

**Done**
- Colab 11a exported every satellite-confirmed contrail from detector v3's labels: 241 events on
  7 days from 234 commercial flights (691 files, 12 MB). Checked: crops north-up / east-right
  (100 % / 98.9 % of 2,000+ detected lines consistent), predicted vs detected median 1.2 px
  apart (90 % within 2.1 px), hashed ids, commercial flights only.
- Map: "Satellite-confirmed contrails" layer (cyan rings; detected lines from zoom 5) and the
  proof panel: Meteosat ash crops with flight path, predicted drift and detected line, frame by
  frame. Button on flight cards. Short events (1–2 min) are weaker evidence; the panel shows the
  length.

**Next**
- Coverage audit (2 and 5 Nov); then the full month of flights.

## 2026-10-22 — Detector v3: near expert level at the pixel level

**Done**
- v3 (6 infrared channels, soft labels from the labellers' votes, 2× upsampling, all 20,088
  OpenContrails scenes, an ensemble of 5 models) checked on the 89 expert scenes as declared in
  D-005: pixel Dice 0.64 (v1 0.55; a single expert scores ≤ 0.72 against the experts' consensus),
  finds 82.5 % of the contrails all three experts agreed on (v1 72.6 %); object F1 0.49 (v1 0.48).
- The evaluation scenes have now been used twice; no further tuning against them.

- Colab 10c re-labelled the flight days with v3: 1,109 contrails seen, 14 % chance matches;
  H1 9.1 (logged 6.44), H2 0.92 (logged 0.86). Every detector version gives the same answers.

**Next**
- The zoom-in contrail viewer on v3's detections.

## 2026-10-22 — Second analysis with the learned detector (descriptive)

**Done**
- Colab 09c re-labelled the 12 flight days with the learned detector: 942 contrails seen (was
  1,564); chance matches in the wrong-day check 12 % (was 33 %).
- H1 recomputed: 10.7 [6.6, 54.6] (logged 6.44), the same conclusion with cleaner labels.
  H2 recomputed: 0.92 [0.90, 0.97] (logged 0.86), stronger. Logged results unchanged.

**Next**
- Detector v3 ("expert level"): 6 infrared channels, all OpenContrails data, soft labels from
  the experts' agreement, 2× upsampling, an ensemble; one more logged check on the 89 scenes.

## 2026-10-21 — Learned contrail detector (D-005): F1 0.22 → 0.48 on expert scenes

**Done**
- A small U-Net, pre-trained on 6,067 OpenContrails scenes (Google, GOES-16) and fine-tuned on
  the 51 DLR expert training scenes; its probabilities feed the existing object and matching
  steps. Checked once on the 89 DLR evaluation scenes: precision 0.64 (was 0.22), recall 0.38
  (was 0.23), F1 0.48 [0.44, 0.52] (was 0.22 [0.18, 0.26]).
- The logged H1–H4 results are unchanged; the new labels give a descriptive second analysis.

**Next**
- Colab 09c: re-label the 12 flight days with the new detector, chance check, H1/H2 recomputed.
- Then the zoom-in contrail viewer on the new detections.

## 2026-10-20 — Phase 8 complete: v1.0.0 released with a DOI

**Done**
- Release bundle 1.0.0 (Colab 08b); repository public after a history scan; README reproduce path
  tested by a team member in a fresh Colab (figures identical); `make rescore` on the release
  reproduces H1 and H2 (same verdicts).
- GitHub release v1.0.0 with the derived data; Zenodo DOI 10.5281/zenodo.23480202.
- Phase 8 gate report closed (`docs/phase_reports/phase8_gate_report.md`).

**Next**
- Demo video (team). After it: learned contrail detector as a disclosed sensitivity analysis.
- Before the Summit: backup laptop, USB sticks, hardware list (`docs/expo_checklist.md`).

## 2026-10-19 — Phase 8: web app v1 built on real data; release tooling ready

**Done**
- Web app v1: model switcher B1 / B3 / STRATUM, probability / uncertainty / satellite-coverage
  views, per-model ranked lists with filters and CSV, STRATUM cards with alternatives and the
  humidity profile, /results (H1–H4), Methods (SHAP, model card, threats, deviations, what didn't
  work), Data & code. Booth mode, service worker, offline expo build (`make expo`).
- Colab 08a: data export v1-d126083 (42 days: 12 held-out flight days + January 2026). It stopped
  on its own 4 MB per-day check (2026-02-01: 4.14 MB) after writing every day; finished with the
  new finish-only mode (results.json + manifest.json), budget now 5 MB.
- Colab 07f: evaluation report v2 regenerated with the wording/format fixes (no new numbers).
- Release tooling: `stratum release-bundle` (08b), `make reproduce-figures`, CITATION.cff,
  data card, README reproduce path. Licences and DOI approved by the team (decisions.md).

**Next**
- Switch the site to v1-d126083, deploy, Playwright + Lighthouse; Colab 08b release bundle.
- Team: photos for the Team page; booth-laptop test with Wi-Fi off; fresh-Colab README test;
  make the repo public + Zenodo at v1.0.0.

## 2026-10-19 — Phase 7 accepted: H2 supported (with a caveat), H3 supported, H4 not supported

**Done**
- Colab 07a–07e all exit 0. Final runs logged: H2 (20261018T140654Z_7559cda), H3/H4
  (20261019T034442Z_5f31ccd); repo `_locks/final_runs.jsonl` = Drive.
- H2: BSS vs B3 0.86 [0.82, 0.91] → supported; a constant-rate forecast scores the same; STRATUM
  ranks much better than physics (AUROC 0.65–0.83 vs 0.42–0.66). H3: 0.0044 % → supported (corrected
  physics too dry); context B1 0.48 %, B3 0.54 %. H4: 0.36 [−0.03, 0.45] → not supported; context
  B1 0.24, B3 0.27 (clear). Decisions: 333 alerts / 402 portions, 578 t CO₂e avoided at 100 yr.
- Evaluation report v2 on Drive; H2–H4 paper draft `docs/paper/h2_h4_result_draft.md`; gate report
  `docs/phase_reports/phase7_gate_report.md`; website updated with H2–H4 results.

**Next**
- Phase 8 (web app v1, expo build, release).

## 2026-10-18 — Phase 7: all code built; Colab runs 07a–07d next

**Done (tested, pushed, main ≥ bbd9d02, 255 Python tests)**
- Q5 settled (option A): AR5 AGWP CO₂ factors 2.497e-9 (20 yr) / 6.779e-10 (100 yr) kg CO₂ per J,
  efficacy 0.42 (MC 0.42–1.0). Lock verifies.
- Correction model (`stratum/model/`): 18 pre-registered features, monotone LightGBM, Optuna 50
  trials on leave-one-day-out Brier, isotonic calibration, RHi-only logistic; SHAP and
  monotonicity checks; frozen per-fold models with a hash. H2 on the Phase 6 harness.
- Option 2 (Team OK): the humidity correction fed back into CoCiP is fitted with detection
  efficiency; literal fit reported as sensitivity (`fit-correction`).
- Decision layer (`stratum/decide/`): warming contrails flagged by corrected CoCiP, ±2,000/±4,000 ft,
  OpenAP fuel at constant Mach, cropped paired 100-member Monte Carlo, alert rule, Table 3 lists,
  confidence note, `decide --estimate`. H3/H4 (`evaluate-h34`). Report v2 with model card and
  draft H2–H4 paragraphs (`report-v2`). Second final runs need `--rerun-reason`.
- Docs: `docs/methods/features.md`, `docs/methods/model_card.md`, Phase 7 gate report draft.
  Website Methods page: model inputs table (committed, not deployed).

**Next**
- Shrugal: 07a (running) → paste summary → 07b (H2 final) → 07c (correction + corrected CoCiP +
  H3/H4 final) → 07d (decisions + report v2).

## 2026-10-18 — Phase 6 accepted: H1 not supported

**Done**
- Colab 06a2: 12 climatology months; tolerance re-matches (1.5 / 3 px, 15° / 30°) for 12 days.
- Colab 06b: the one final run (20261018T113902Z_4a82cfa, commit 4a82cfa), logged in
  `_locks/final_runs.jsonl` (repo copy = Drive). **H1 not supported:** ratio 6.44
  (4.92–12.12) — physics predicts ~6× more persistent contrails than the satellite sees;
  efficiency-adjusted 1.05 (0.81–1.91). Robust to every sensitivity variant.
- Evaluation report v1 on Drive (`STRATUM/reports/20261018T113902Z_4a82cfa/`); H1 paragraph
  in `reports/20261018T113902Z_4a82cfa/` and `docs/paper/h1_result_draft.md`.
- Gate report: `docs/phase_reports/phase6_gate_report.md`.

**Next**
- Phase 6 accepted by Shrugal (18 Oct); website updated with the H1 result (Methods H1 card,
  ticker, diary).
- Phase 7: settle Q5 (climate-metric conversion, before step 7.6.4); build the correction model.

## 2026-10-18 — Phase 6 started: evaluation harness built

**Done (tested, pushed)**
- Baselines: B0 climatology (`stratum/baselines/climatology.py`, training months only), B1–B3
  (`stratum/baselines/physics.py`; B1 = stored persists_raw exactly), B4 documented skip.
- Harness (`stratum/evaluate/`): evaluation table, leakage-safe seasonal/spatial splits, metrics
  (vs scikit-learn and hand values), vectorised paired day bootstrap (CI coverage ≈ 95 % on
  synthetic data), H1 (primary + efficiency-adjusted + breakdowns + sensitivity), report v1
  (HTML + MD with the deviation log), final-run lock (`stratum evaluate --final`, append-only
  `_locks/final_runs.jsonl`, peek runs blocked). 231 Python tests.
- Colab notebooks 06a (climatology + domain CoCiP), 06a2 (tolerance re-matches) and 06b
  (final run). Sensitivity analyses: label rule, age window, tolerances, without Jan 2026.
  H1 paragraph drafted automatically. Phase 6 gate report drafted.

**Next**
- Shrugal: Colab 06a (running), then 06a2, then 06b (the one final run).

## 2026-10-17 — Phase 4 accepted; Phase 5 started

**Done**
- Phase 3 accepted (15 Oct). Phase 4 built and **accepted 17 Oct**: web app v0 + Innovation
  Website live at https://stratum.aerospaceonyx.workers.dev ("aeronautical chart" design, Chart/
  Night themes, flight replay with plane icons, lower detail bar with CoCiP contrail lifetime,
  team email). Lighthouse mobile / 94, /map 92 (a11y, best practices, SEO 100). Gate report:
  `docs/phase_reports/phase4_gate_report.md` (open items a–f carried forward to 18 Dec).
- Phase 5, step 1: `build-segments --scope domain` keeps every flight in the study domain and only
  flags the corridor (scoring is on the full domain). Local test, 1 Jan 2026: 8,573 flight pieces,
  347,947 segments in 27 s; corridor count 1,706 flights = Phase 2. Colab notebook
  `05a_segments_year` builds all 12 flight days.

- Settled (Team OK 17 Oct, before any sampling or labelling): Q16 seed 20261017, Q3 agreement
  (16-px grid κ + object F1, scene bootstrap), Q11 opaque cloud (majority-cloudy 15-px box).
  Labellers Aditya + Ishaan, Shrugal decides disagreements; pilot by 26 Oct, 200 scenes by 9 Nov.
- Built and tested: scene sampler (`sample-scenes`, once only), scene packages
  (`export-scene-packages`), agreement + disagreement gallery (`labelling-agreement`), labelling
  guide v0.1 (`docs/labelling_guide.md`), **labelling app** (`labeller/`, Vitest + Playwright,
  own CI job, hosted separately), Colab `05b_scenes`. 173 Python tests.

- Colab `05a_segments_year` PASSED (commit 798fe9b, 58 min, 12/12 days exit 0, all whole-domain):
  8,035–10,401 flights and 298k–385k segments per day; corridor flights 1,465–1,846 per day;
  1 Jan 2026 identical to the local test (8,573 flights, 347,947 segments, 1,706 corridor).
  Lasting-contrail conditions (raw ERA5) 0.7 % (1 Apr) to 9.5 % (1 Feb); highest in the
  monsoon/post-monsoon days and 1 Feb.

- Colab `05b_scenes` PASSED (commit b64e245, 23 min): scenes drawn once with seed 20261017 from
  43,992 candidates; 200 main (100 tuning / 100 held-out) + 20 pilot; all 144 strata filled
  (1 slot short filled elsewhere); 12–22 scenes per month; night 58 / day 50 / dusk 48 /
  dawn 44; density classes 64 / 64 / 72 (terciles, q1 = 0, q2 = 57 persistent segments);
  107 west / 93 east of 80°E; 17 scenes with mean VZA > 60°. pilot.zip 3.9 MB, main.zip 40.9 MB.

- Matching built and tested (`stratum/match/advect.py`, `matching.py`): RK2 advection with ERA5
  wind, 2 px / 20° match, observability (high cloud at and above < 0.5, majority-cloudy 15-px box,
  VZA < 60°), segment label rule (unobservable stays missing, never 0).
- D-002 (Team OK 17 Oct): detector tuned on the DLR expert MSG/SEVIRI dataset; all 200 India
  scenes held out; three labellers (Aditya, Ishaan, Abeer). Expert-line frame checked on the real
  files (south-up arrays flipped; 97 % of expert points on expert pixels). 191 Python tests.
- Colab `05c_label_sets` PASSED (commit 2d3e7a6, 2.5 min): test.zip 100 held-out India scenes
  (20.5 MB); calibration.zip 20 DLR evaluation scenes C001–C020 (1.3 MB, 126 expert lines),
  DLR ids = `calibration_scenes(20261017)` exactly. Expert answers kept private in
  `labels/calibration/`.

- Detector tuned on the DLR expert scenes (D-002, `stratum tune-detector`): evaluation (89
  scenes) precision 0.22 [0.17, 0.27], recall 0.23 [0.18, 0.29], F1 0.22 [0.18, 0.26] (Phase 3
  settings: F1 0.18). New settings in `configs/pipeline.yaml`; report `reports/detector_tuning/`.
- Full-year matching built and tested (`stratum match-year`, Colab `05d_match_year`): detection on
  every slot, advection + parallax + matching + observability per image, segment labels, label
  counts, ≥ 300 check (counted as contrail events), parallax before/after figure, wrong-day null
  (chance matches), Driver detectability flag and CoCiP advection comparison where CoCiP ran.
  Local test: 0.07 ms per segment; 206 Python tests.

- Colab `05d_match_year` PASSED (commit d1cc320): 680,387 SAC-forming candidates; y = 1 4,263,
  y = 0 332,647, missing 343,477 (known 49.5 %; monsoon days Jul–Sep only 3–5 % of images
  observable). ≥ 300 check passed: 1,222 contrail events (1,065 flights). **But** the wrong-day
  null gives a chance y = 1 rate of 0.77 % vs 1.27 % real: about 60 % of y = 1 labels are
  expected by coincidence. Parallax correction barely changes near-matches (0.73 % vs 0.69 %
  within 2 px), consistent with mostly chance matches. Escalated to the team before Phase 6.
- D-003 (Team OK): India labels = Claude drafts + one reviewer; drafts done (100 scenes: 4 sure
  lines in 3 scenes, 11 uncertain lines in 6 more, 91 with no contrails).

- Colab `05e_label_diagnostics`: chance share of y = 1 is 60 % with the 1-image rule, 33 % with
  ≥ 2 matched images, 24 % with ≥ 3. **D-004 (Team OK 18 Oct): y = 1 needs ≥ 2 matched observable
  images**; the 1-image rule stays as a sensitivity analysis. Aditya finished his review of
  Claude's India drafts.

- 05d re-run with D-004: y = 1 1,564 segments, **421 contrail events (≥ 300 passed)**, 369
  flights; chance share 0.33 (was 0.60). Sensitivity: 1 image 1,222 events, 3 images 207. A bug
  put 2,608 single-match segments into y = 0; fixed (see decisions 18 Oct).
- India review finished (36 lines in 16 scenes; 91 scenes scored).

- Colab 05f PASSED (commit 0a89831): final labels (y = 1 1,564; 421 events; y = 0 332,647);
  India check (91 scenes): detector precision 0.044 [0.020, 0.071], recall 0.33 [0.21, 0.51]
  (sure + uncertain). Phase 5 gate report written (docs/phase_reports/phase5_gate_report.md).

**Next**
- Phase 5 ACCEPTED 18 Oct (Shrugal). Phase 6 on hold until the team says go.
- Claude: coverage audit 2/5 Nov.
- Team: review Claude's drafts in the labelling app (Review tab).
- Shrugal: share pilot.zip, calibration.zip, test.zip (never scenes.csv or labels/calibration/)
  with Aditya, Ishaan, Abeer.
- Labellers: pilot (all three, 20 scenes) by 26 Oct → guide revision → calibration (all three)
  → test (pairs: Aditya 67, Ishaan 67, Abeer 66) by 9 Nov. Exports → Drive `labels/raw/<id>/`.
- Claude: Phase 4 open items a, b, d; coverage audit 2/5 Nov; detector precision/recall on the
  India held-out labels once they exist.

## 2026-10-15 (late) — Phase 2 accepted; Phase 3 built

**Done (tested, pushed)**
- Phase 2 accepted (p05 decision OK).
- Detector (`stratum/detect/`): line filters, ridge thinning, end trimming, coastline + cloud-edge checks, provisional confidence. Synthetic recall 100 % at SNR ≥ 2, 0 false objects on noise. On real 15 Jan slots it tracks two Arabian Sea contrails across 3 slots; ~1 s per slot.
- Parallax geometry (`stratum/match/geometry.py`), checked against independent satellite geometry.
- Overlay figures (two panels) + MP4/GIF time-lapse; `stratum detect`, `stratum phase3-overlays`; Colab `03_detector_overlays`.

**Next**
- Shrugal: run Colab `03_detector_overlays`, paste the summary.
- Team: pick the overlay figures for brief/video/website; decide on the optional CNN (§3.4).

## 2026-10-15 (night) — Phase 2 final run; gate report ready

**Done**
- Colab `02_physics_baseline`, final run (N = 100, FORCE, 79 min, all exit codes 0): 1,706 corridor flights, 131,661 segments, tropopause 0 % missing, CoCiP B1 77 / B2 101 / B3 71 contrail waypoints, no plausibility flags.
- N = 100 vs 200: p50 0.9 %, p95 5.6 % stable; p05 49.7 % (lower tail sits at the EF = 0 members; not fixable by more N). Proposed: keep N = 100 (decisions.md).
- Airline allowlist reviewed (191 prefixes: 160 airlines, 13 excluded, 18 unverified). Scoring scope settled: full domain. Paper v1.2 finalised (19 pp, no placeholders).
- `docs/phase_reports/phase2_gate_report.md` final.

**Next**
- Shrugal: OK the p05 decision and say "Phase 2 is accepted" → Phase 3.
- 2 and 5 Nov: coverage audit (ADS-B Exchange 2026-11-01 + adsb.lol comparison).

## 2026-10-15 (evening) — Phase 2 started

**Done (tested, pushed)**
- Q12 settled: N = 20 Monte Carlo members (convergence check N = 20 vs 40 runs in Colab).
- Trajectory steps 3–9: implausibility filter (≤ 3 passes), FL250 cut, 1-min great-circle resampling, gap fill ≤ 10 min / split > 10 min, position-jump split, segment geometry, aircraft type → OpenAP (logged synonyms/type map), mass 0.80 MTOW, fuel flow, η (clipped 0.20–0.45), commercial classification.
- ERA5 → segments (log-p interpolation, exact on analytic fields), WMO tropopause, features (RHi/RHw, gradient, shear, high cloud, tropopause distance, TAS, LST), SAC flags.
- CoCiP runner B1/B2/B3 with Monte Carlo EF p5/p50/p95; `build-segments`, `run-cocip`, `cocip-convergence`, `phase2-report`; Colab notebook `02_physics_baseline`.
- Software test on real 1 Jan 2026 flights (with 15 Jan ERA5 relabelled): 1,706 corridor flights, 132k segments, SAC forms 22 %, persists_raw 0.17 % (dry winter day), CoCiP contrails B1 155 / B2 291 / B3 125, none at the box edge.

**Next**
- Shrugal: run Colab `02_physics_baseline` and paste the summary.
- Team: review `configs/airlines.yaml` (307 flights had prefixes not in the draft list) and `configs/type_map.yaml`.
- Claude: verify the run, review the sanity report, Phase 2 gate report.

## 2026-10-15 — Phase 1 data complete

**Done**
- **ERA5 full year on Drive: 36/36** month-blocks (pl, sl, tropo_T × Mar 2025 – Feb 2026), verified by `_SUCCESS` markers via the Drive connector. Bulk via ARCO (01a2).
- **ADS-B Exchange: 12/12** first-of-month days on Drive (01b).
- **Meteosat-9 IODC: 14 days**, 1,451/1,456 slots (01c). 5 failed slots accepted (decisions.md).
- **Callsign-flicker fix** in flight reconstruction (decisions.md; flights on 2025-03-01 00–12 UTC 8,713 → 4,628).
- Phase 1 gate report finalised (`docs/phase_reports/phase1_gate_report.md`); only the November coverage audit remains.
- Reviewed the team's 15 Oct paper drafts; wrote a self-contained revision prompt (team folder, `PAPER_FIX_PROMPT_v2.md`). The 78-page technical edition conflicts with the lock (H1–H6 vs H1–H4, 3 annotators, 30 s / 5 min / 0–120 min) — flagged to Shrugal.

**Next**
- Shrugal: accept Phase 1 → start Phase 2. Decide Q12 (CoCiP Monte Carlo N) before the full-month run.
- Claude: 2 Nov / 5 Nov schedule lookups + coverage audit.

## 2026-10-14 — Phase 1 (data access, ingestion, coverage audit) — in progress

**Done (all tested, pushed)**
- Accounts: CDS ✔, EUMETSAT ✔ (second account; first account's API blocked by licence sync — helpdesk ticket sent), OpenSky historical access requested (pending), salt generated.
- **Physics (1.4)** ✔: Murphy & Koop thermo, vectorised SAC (all §4.3 known answers), ISA units; **paper Fig. 1 reproduced**; **CoCiP runs end to end on our ERA5 files** (`reports/phase1/cocip_end_to_end.md`): STRATUM SAC = pycontrails SAC at 100 % of waypoints.
- **ERA5 (1.1)** ✔: CDS downloader (server-side crop, pycontrails layout, resumable, queue-limit retries, per-month lock). **January 2026 on Drive** (3.5 GB, final ERA5, 0 NaN). **CDS = ARCO** to GRIB-packing precision (`reports/phase1/era5_cds_vs_arco.csv`). Full year running in Colab (01a).
- **ADS-B (1.2)** ✔ code: schema, ADS-B Exchange streaming adapter, flight reconstruction, aircraft DB snapshot 2025-08. 12 free days running in Colab (01b). Sanity plot `reports/phase1/adsb_sanity_2026-02-01T00.png`.
- **Meteosat (1.3)** ✔ code: all 12 months present (MSG2); native download + satpy calibration/crop (5.5 MB/slot); cloud mask on the same grid; static lat/lon/VZA/area grid (VZA matches prompt values); **geolocation verified** (`reports/phase1/meteosat/ir108_coast_2026-01-15T0000.png`); **Plan A approved** and running in Colab (01c).
- **Coverage audit (1.5)** ✔ code: matching, continuity, mechanical decision, reports, **auto-drafted memo**; schedule template in `data/reference/`.
- Notebooks: `01_era5_look`, `01b_adsb_look`, `01c_meteosat_look`, `01d_cocip_end_to_end` (each ends with a sanity plot/result).
- Docs: data sources (endpoints, versions, licences), storage (measured), methods page P1, ADS-B Exchange permission email draft (`docs/memos/`).

**Next**
- Shrugal: paste the 3 Colab summaries (01a, 01b, 01c) when they finish; team: fill `data/reference/scheduled_flights.csv` (≥ 7 days); decide whether to send the ADS-B Exchange permission email.
- Claude: verify the 3 runs; run the coverage audit → memo; Phase 1 gate report.

**Blockers**
- Scheduled-flights CSV (humans only). OpenSky reply (external). EUMETSAT helpdesk (old account; no longer blocking).

## 2026-10-13 — Phase 0 (setup and guard-rails)

**Done**
- Read the build prompt, the research paper v1.0, synopsis, phase plan and Lean Canvas; listed differences between prompt and paper (resolved in `decisions.md`).
- Created the repo (`~/code/stratum`, GitHub `ShrugalVinod/stratum`, private) with the full folder structure. CI green; fresh-clone `make setup && make test` passes (33/33); pre-commit blocked a fake key (evidence in `docs/phase_reports/evidence/`).
- Phase 0 Gate Report: `docs/phase_reports/phase0_gate_report.md`.
- Pinned environment (Python 3.12, `uv.lock`, 159 packages incl. pycontrails 0.64.0, satpy 0.60, openap, eumdac, lightgbm, xgboost); `requirements-colab.txt` exported.
- `stratum` package core: `config.py` (strict typed configs, config hash, corridor polygon), `paths.py` (laptop/CI/Colab roots, Drive layout), `manifest.py` (run manifests, `_SUCCESS` markers, resumability), `lock.py` (pre-registration lock + deviation check), `cli.py` (`info`, `init-drive`, `write-corridor`, `lock-preregistration`, `verify-lock`).
- `configs/preregistered.yaml` populated from the paper with section citations; 15 open questions written, 11 settled, 4 open with owners.
- Tests, ruff, mypy --strict, pre-commit (detect-secrets, nbstripout), GitHub Actions CI.
- `colab/00_smoke_test.ipynb`; `docs/data_sources.md` account guide.

- Colab smoke test PASSED (commit 97b5b1a: 33 tests, Drive layout, write/read OK).
- Shrugal revised `preregistered.yaml` (parallax, segment-label rule, ⚑ null placeholders, monotone keys renamed to feature names); schema + lock updated so filling a ⚑ null later is allowed but changing a set value is not. 37 tests.

- Pre-registration **approved** by Shrugal and **locked**: `_locks/preregistration.lock` (combined SHA-256 ebd71ed91f63…0a95, written 2026-10-13 16:11 UTC at commit 1e1c17e). Settled: Q1, Q2, Q6–Q10, Q13–Q15. Open (⚑ nulls, fill before the named phase): Q3, Q4, Q5, Q11, Q12, Q16.
- **Phase 0 complete; gate report ready for review.**

**Next (Phase 1)**
- ERA5 downloader + one-day test; ADS-B Exchange adapter on a free day; eumdac collection search + 12-month coverage check.
- Start account requests now (OpenSky approval can take weeks): CDS, EUMETSAT, OpenSky.

**Blockers**
- Phase 1 needs CDS + EUMETSAT keys (in `.env` and Colab Secrets) and the OpenSky request sent.
