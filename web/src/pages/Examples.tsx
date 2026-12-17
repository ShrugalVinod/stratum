import { useEffect, useState } from "preact/hooks";
import { PageHead } from "../components/PageHead";
import { contrailImg, loadContrailDay, loadContrailIndex } from "../data/load";
import type { ContrailEvent } from "../data/contract";
import "../styles/map.css";

// Both flights come from the published files: the flagged stretches and weather are in the website build
// (segments_B1.json, explain/), the satellite labels in release v1.0.0 (segments_predictions_labels.parquet).
const SEEN = { day: "2026-02-01", id: "6f9f348336c2_126" };

const hhmm = (iso: string) => iso.slice(11, 16);
const pts = (xy: [number, number][]) => xy.map(([x, y]) => `${x + 0.5},${y + 0.5}`).join(" ");

/** /examples — one flight the satellite could check, and one it could not see. */
export function Examples() {
  const [ev, setEv] = useState<ContrailEvent | null>(null);
  const [credit, setCredit] = useState("Meteosat-9 imagery © EUMETSAT 2026");
  const [failed, setFailed] = useState(false);
  const [lines, setLines] = useState(true);
  useEffect(() => {
    loadContrailDay(SEEN.day)
      .then((d) => {
        const e = d.find((x) => x.id === SEEN.id);
        if (e) setEv(e);
        else setFailed(true);
      })
      .catch(() => setFailed(true));
    loadContrailIndex().then((i) => i && setCredit(i.credit));
  }, []);

  return (
    <div class="page">
      <PageHead
        label="Two real flights"
        note="from our public data"
        lines={["One we can check.", "One we can't."]}
        lede="STRATUM asks the satellite about every contrail it predicts. Sometimes the satellite can answer. Sometimes cloud is in the way, and then the only honest label is “unknown”."
      />
      <div class="wrap">
        <section class="section pt0" aria-labelledby="ex-seen">
          <div class="sec-head rv">
            <p class="label red" id="ex-seen">
              §1 · The satellite could check this one
            </p>
            <span class="mono-s">THA901 · Airbus A350-900 · 1 Feb 2026 · FL410</span>
          </div>
          <ol class="ex-steps rv">
            <li>
              <b>Predicted</b>
              <span>Standard physics flagged a stretch from 19:27 to 20:34 UTC, at night, and expected the contrail to last about 7 hours. High cloud in the weather data: 5 %.</span>
            </li>
            <li>
              <b>Drifted</b>
              <span>We moved the predicted contrail with the wind to where it should be in each satellite image (blue).</span>
            </li>
            <li>
              <b>Found</b>
              <span>Our detector found a line (orange) within 1 to 2 pixels of that place in four images, 28 to 88 minutes after the plane passed.</span>
            </li>
          </ol>
          {ev ? (
            <div class="ex-strip rv">
              {ev.slots.map((s) => (
                <figure>
                  <div class="proof-img" style={{ aspectRatio: `${s.w} / ${s.h}` }}>
                    <img
                      src={contrailImg(SEEN.day, s.img)}
                      width={s.w}
                      height={s.h}
                      loading="lazy"
                      alt={`Real Meteosat-9 image at ${hhmm(s.t)} UTC: the predicted contrail and the detected line lie almost on top of each other`}
                    />
                    {lines && <svg viewBox={`0 0 ${s.w} ${s.h}`} aria-hidden="true" preserveAspectRatio="none">
                      {s.drift.map((l) => (
                        <polyline class="pr-drift" points={pts(l)} />
                      ))}
                      {s.detected
                        .filter((d) => d.matched)
                        .map((d) => (
                          <polyline class="pr-det matched" points={pts(d.pts)} />
                        ))}
                    </svg>}
                  </div>
                  <figcaption class="mono-s">
                    {hhmm(s.t)} UTC · about {Math.round(s.age_min)} min old
                    {s.match_px != null ? ` · ${s.match_px.toFixed(1)} px apart` : ""}
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <p class="muted" role="status">
              {failed ? "The satellite images could not be loaded. The numbers above still stand." : "Loading the satellite images…"}
            </p>
          )}
          <button class="tool ex-toggle" aria-pressed={!lines} onClick={() => setLines(!lines)}>
            {lines ? "Hide the lines to see the raw images" : "Show the lines"}
          </button>
          <ul class="proof-key ex-key rv">
            <li>
              <i class="k-drift" /> Where its contrail should be
            </li>
            <li>
              <i class="k-det" /> The line our detector found
            </li>
          </ul>
          <p class="small muted rv">
            A match is strong evidence, not proof: about 14 % of matches are chance, from a test that compares flights with the wrong day. The satellite
            looked at this spot from a steep 58 to 59° (we stop at 60°). Our own model gave this stretch only about a 3 % chance of a visible
            contrail, so it was not sure either. Images in false colour; these lines come from our second detector (D-005). {credit}.
          </p>
        </section>

        <section class="section" aria-labelledby="ex-unseen">
          <div class="sec-head rv">
            <p class="label red" id="ex-unseen">
              §2 · The satellite could not see this one
            </p>
            <span class="mono-s">UAE353 · 1 Sep 2025 · FL400 · monsoon</span>
          </div>
          <div class="ex-unseen rv">
            <svg viewBox="0 0 640 300" role="img" aria-label="Drawing, not a photo: a satellite looks down, thick high cloud blocks its view, and the plane's contrail cannot be seen">
              <rect width="640" height="300" fill="#0b1626" />
              <g stroke="#36d1f0" stroke-width="1.5" stroke-dasharray="4 5" fill="none">
                <path d="M320 44 230 132M320 44 320 132M320 44 410 132" />
              </g>
              <g fill="#dfe6f0">
                <rect x="308" y="26" width="24" height="18" rx="2" />
                <rect x="278" y="31" width="26" height="8" />
                <rect x="336" y="31" width="26" height="8" />
              </g>
              <path
                d="M60 176c-18 0-26-22-8-30 2-20 32-24 42-10 14-18 46-14 52 4 18-14 48-8 52 8 20-16 56-12 64 6 18-18 56-16 66 2 20-16 54-12 62 6 18-14 50-8 54 8 22-12 52-2 52 12 30-4 44 28 14 34H60Z"
                fill="#8e9bb0"
              />
              <path d="M150 226h250" stroke="#fff" stroke-width="3" stroke-dasharray="2 7" opacity=".7" />
              <path d="m408 220 22 6-22 6 5-6Z" fill="#f2384c" />
              <text x="320" y="270" text-anchor="middle" fill="#b9c3d2" font-size="15">
                Drawing, not to scale
              </text>
            </svg>
            <dl class="ex-facts">
              <div>
                <dt>Physics said</dt>
                <dd>91 minutes of lasting-contrail air between 20:07 and 22:03 UTC, for a contrail that could last about 9 hours.</dd>
              </div>
              <div>
                <dt>The sky</dt>
                <dd>High cloud covered about 98 % of the sky there, according to the weather data.</dd>
              </div>
              <div>
                <dt>The satellite said</dt>
                <dd>Nothing. None of those minutes could be judged.</dd>
              </div>
              <div>
                <dt>Our label</dt>
                <dd>
                  <b>Unknown.</b> Not “no contrail”. It is left out of every score, so cloudy days can't make our results look better or worse.
                </dd>
              </div>
            </dl>
          </div>
          <p class="small muted rv">
            This is why the monsoon is still our biggest gap: in the whole season we could judge few flights and matched only one contrail. What we plan to do about
            it is on <a href="/next">What's next</a>.
          </p>
        </section>

        <p class="small rv ex-more">
          See more matched contrails on the <a href="/map">map</a> · check the labels yourself in the{" "}
          <a href="https://doi.org/10.5281/zenodo.23480201" target="_blank" rel="noopener">
            open data
          </a>{" "}
          · <a href="/results">all results</a>
        </p>
      </div>
    </div>
  );
}
