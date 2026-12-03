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

/** the film itself (WebGL) needs a real graphics chip and a big screen; everyone else gets the video */
function canRunLive(): boolean {
  if (!matchMedia("(min-width: 1000px) and (pointer: fine)").matches) return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    const name = gl ? String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : "";
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!name && !/swiftshader|llvmpipe|software|basic render|intel.*(hd|uhd) graphics/i.test(name);
  } catch {
    return false;
  }
}
type LiveWindow = Window & { setPaused?: (p: boolean) => void };

type FsVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

/** the film, behaving like the film's own page: its opening screen, then click or Space to pause */
export function FilmPlayer() {
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState(false);
  const [broken, setBroken] = useState(false);
  const [live, setLive] = useState(false);
  const [switched, setSwitched] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<FsVideo>(null);
  const bar = useRef<HTMLElement>(null);
  const inView = useRef(false);
  const f = site.film;

  useEffect(() => {
    if (!box.current || typeof IntersectionObserver === "undefined") return setSeen(true);
    const o = new IntersectionObserver(
      ([e]) => {
        inView.current = !!e && e.intersectionRatio >= 0.35;
        if (inView.current) setSeen(true);
        else if (e && !e.isIntersecting) {
          video.current?.pause();
          (frame.current?.contentWindow as LiveWindow | null)?.setPaused?.(true); // scrolled away: the film waits
        }
      },
      { threshold: [0, 0.35] },
    );
    o.observe(box.current);
    return () => o.disconnect();
  }, []);

  const start = () => {
    if (!broken && canRunLive()) {
      setLive(true);
      setStarted(true);
      return;
    }
    playVideo();
  };
  const playVideo = (at = 0) => {
    setLive(false);
    const v = video.current;
    if (!v) return;
    if (!v.src) v.src = innerWidth < 800 && devicePixelRatio * innerWidth < 1700 ? f.small : f.src; // nothing is downloaded before this
    setStarted(true);
    if (at > 1) v.currentTime = at;
    void v.play().catch(() => undefined);
    box.current?.focus({ preventScroll: true });
  };
  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) void v.play().catch(() => undefined);
    else v.pause();
  };
  const full = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (box.current?.requestFullscreen) void box.current.requestFullscreen().catch(() => undefined);
    else video.current?.webkitEnterFullscreen?.();
  };

  useEffect(() => {
    if (!started || live) return; // the live film has its own keys
    const key = (e: KeyboardEvent) => {
      const v = video.current;
      const t = e.target as HTMLElement | null;
      if (!v || e.metaKey || e.ctrlKey || e.altKey || !(inView.current || document.fullscreenElement)) return;
      if (t && (t.closest("input,textarea,select,a,dialog") || (t.closest("button") && !box.current?.contains(t)))) return;
      const k = e.key.toLowerCase();
      if (k === " ") toggle();
      else if (k === "f") full();
      else if (k === "r") v.currentTime = 0;
      else if (k === "arrowright") v.currentTime = Math.min(v.duration || 0, v.currentTime + 5);
      else if (k === "arrowleft") v.currentTime = Math.max(0, v.currentTime - 5);
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [started, live]);

  useEffect(() => {
    const failed = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow) return;
      if (e.data === "film-failed") playVideo();
      else if (e.data?.film === "slow") {
        setSwitched(true);
        playVideo(Number(e.data.t) || 0); // the same moment of the film, as a video
      }
    };
    window.addEventListener("message", failed);
    return () => window.removeEventListener("message", failed);
  }, []);

  return (
    <figure class="j-film">
      <div ref={box} tabIndex={-1} class={`j-gate${seen ? " seen" : ""}${started ? " on" : ""}${paused ? " paused" : ""}`}>
        <video
          ref={video}
          preload="none"
          playsInline
          aria-label={f.title}
          onClick={toggle}
          onPlay={() => setPaused(false)}
          onPause={() => setPaused(true)}
          onEnded={() => {
            setStarted(false);
            if (document.fullscreenElement) void document.exitFullscreen();
          }}
          onError={() => started && setBroken(true)}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (bar.current) bar.current.style.width = `${((100 * v.currentTime) / (v.duration || 1)).toFixed(2)}%`;
          }}
        />
        {live && (
          <iframe
            ref={frame}
            src="/film/live/index.html?play"
            title={f.title}
            allow="autoplay; fullscreen"
            onLoad={() => frame.current?.contentWindow?.focus()}
          />
        )}
        <span class="j-paused" aria-hidden="true">
          Paused
        </span>
        <div
          class="j-bar"
          aria-hidden="true"
          onClick={(e) => {
            const v = video.current;
            const r = e.currentTarget.getBoundingClientRect();
            if (v?.duration) v.currentTime = ((e.clientX - r.left) / r.width) * v.duration;
          }}
        >
          <i ref={bar} />
        </div>
        {started && !live && (
          <button type="button" class="j-full" onClick={full} aria-label="Full screen">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="1.6" />
            </svg>
          </button>
        )}
        {broken && <p class="j-broken">The film did not load. The YouTube link below has it too.</p>}
          <button type="button" class="j-start" onClick={start} tabIndex={started ? -1 : 0} aria-hidden={started} aria-label={`Play the film: ${f.title}`}>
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
                Headphones on.<span> &nbsp; F full screen &nbsp;·&nbsp; Space pause &nbsp;·&nbsp; ← → skip &nbsp;·&nbsp; R restart</span>
              </span>
            </span>
          </button>
      </div>
      <figcaption class="wrap">
        <span class="mono-s">
          {f.length} · with sound · click or Space to pause
          {switched && " · switched to the video: it runs smoother here"}
          {live && (
            <>
              {" · "}
              <button type="button" class="j-swap" onClick={() => playVideo()}>
                not smooth? play the video instead
              </button>
            </>
          )}
        </span>
        <a class="link" href={`https://www.youtube.com/watch?v=${f.id}`} target="_blank" rel="noopener noreferrer">
          Or watch it on YouTube ↗
        </a>
      </figcaption>
    </figure>
  );
}
