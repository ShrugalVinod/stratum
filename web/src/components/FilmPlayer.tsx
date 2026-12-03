import { useEffect, useRef, useState } from "preact/hooks";
import { site } from "../content/site";

// the name, letter by letter, exactly as it is drawn on in the film
const LETTERS = [
  "M26.4 8.2C24.4 3.4 19.6 1 14.4 1 8 1 2.6 4.4 2.6 10.4 2.6 22 27.4 16.6 27.4 29.2 27.4 35.6 21.6 39 14.8 39 8.6 39 3.2 36.4 1 30.8",
  "M52 1.05H82M67 1.05V40",
  "M107 40V1.05H121a11 11 0 0 1 0 22H107M120.5 23L133.5 40",
  "M154 40L171 1.6 188 40",
  "M210 1.05H240M225 1.05V40",
  "M265 0V25a14 14 0 0 0 28 0V0",
  "M319 40V2.4L338 28 357 2.4V40",
];

/** the film's own opening screen; YouTube is contacted only after the visitor presses play */
export function FilmPlayer() {
  const [on, setOn] = useState(false);
  const [seen, setSeen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const f = site.film;
  useEffect(() => {
    if (!box.current || typeof IntersectionObserver === "undefined") return setSeen(true);
    const o = new IntersectionObserver(([e]) => e?.isIntersecting && (setSeen(true), o.disconnect()), { threshold: 0.35 });
    o.observe(box.current);
    return () => o.disconnect();
  }, []);
  return (
    <figure class="j-film">
      <div ref={box} class={`j-gate${seen ? " seen" : ""}${on ? " on" : ""}`}>
        {on ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${f.id}?autoplay=1&rel=0&playsinline=1`}
            title={f.title}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            referrerpolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button type="button" class="j-start" onClick={() => setOn(true)} aria-label={`Play the film: ${f.title}`}>
            <img src={f.poster} width={2240} height={1260} alt="" loading="lazy" decoding="async" />
            <span class="j-veil" aria-hidden="true">
              <svg class="j-mark" viewBox="0 0 64 64">
                <path class="dr" pathLength={1} d="M58.74 28.24A27 27 0 1 1 55.61 18.91" stroke-width="1.35" stroke-linecap="round" />
                <path class="fl" d="M5 40.8C27.2 40.6 36.6 21.4 59 21.4A1.6 1.6 0 0 1 59 24.6C37.6 24.6 27.6 41.4 5 41.2Z" />
                <path class="dr" pathLength={1} d="M9.6 47C29 47 38.5 31.4 59 31.4" stroke-width="1.1" opacity=".55" />
                <path class="dr" pathLength={1} d="M14.4 52.4C31 52.4 40 40 57.8 40" stroke-width="1" opacity=".28" />
                <circle class="pl" cx="59.4" cy="23" r="3" />
              </svg>
              <svg class="j-word" viewBox="0 -2 358 44">
                {LETTERS.map((d, i) => (
                  <path class="dr" style={{ "--i": i }} pathLength={1} d={d} />
                ))}
              </svg>
              <span class="j-tag">A short film</span>
              <span class="j-go">Play the film</span>
              <span class="j-hint">
                Headphones on.<span> &nbsp; F full screen &nbsp;·&nbsp; Space pause &nbsp;·&nbsp; ← → skip</span>
              </span>
            </span>
          </button>
        )}
      </div>
      <figcaption class="wrap">
        <span class="mono-s">{f.length} · nothing loads from YouTube until you press play</span>
        <a class="link" href={`https://www.youtube.com/watch?v=${f.id}`} target="_blank" rel="noopener noreferrer">
          Watch on YouTube ↗
        </a>
      </figcaption>
    </figure>
  );
}
