"use strict";
/* =====================================================================
   STRATUM · a short film
   Every fact is from the STRATUM Project Synopsis v1.0 / README.
   ===================================================================== */

/* ---------- helpers ---------- */
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, fin(v, a)));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const smooth = (a, b, x) => { const t = clamp((x - a) / ((b - a) || 1e-6)); return t * t * (3 - 2 * t); };
const $ = id => document.getElementById(id);

/* ---------- the film: 12 shots, ~75 s ----------
   s     = shader scene id
   z     = camera zoom [start, end]
   c     = camera offset [[x0,y0],[x1,y1]]
   cues  = [time, kicker, line]  (one line on screen at a time)
--------------------------------------------------- */
const SHOTS = [
  { id: 'orbit',   s: 7, d: 9.5, z: [.55, 1.0],  c: [[0, .7], [0, .95]],
    cues: [[2.6, 'India · the world’s third-largest domestic aviation market', 'Over India, the sky is getting busier.'],
           [5.8, 'India’s airline fleet', '395 aircraft in 2014. 844 in 2025.', 'Source: AIR News, 20 December 2025']] },
  { id: 'open',    s: 0, d: 5,   z: [1, 1.14],   c: [[0, 0], [0, .04]],
    cues: [[1.0, 'First light · cruise altitude', 'Thirty-five thousand feet over India.']] },
  { id: 'hero',    s: 11, d: 6.5,z: [1.72, 1.86],      c: [[0, 0], [0, 0]],
    cues: [[1.0, 'FL350', 'A jet crosses cold, humid air.']] },
  { id: 'jet',     s: 11, d: 7,  z: [1.42, 1.52],   c: [[0, 0], [0, 0]],
    cues: [[.8, 'Schmidt–Appleman criterion', 'Water in its exhaust freezes into a line of ice cloud.']] },
  { id: 'spread',  s: 3, d: 6.5, z: [1.15, 1.0], c: [[0, .05], [0, .12]], slow: .8,
    cues: [[.6, 'Ice-supersaturated air · humidity over ice above 100%', 'Here, it does not fade.'],
           [3.4, '', 'It spreads, and lasts for hours, trapping heat.']] },
  { id: 'stat',    s: 0, d: 9.6, z: [1.5, 1.35], c: [[0, -.62], [.12, -.55]], cards: [[0, 'a'], [4.8, 'b']] },
  { id: 'gap',     s: 0, d: 8,   z: [1.25, 1.05],c: [[0, .1], [0, .02]],
    cues: [[.5, 'The fix', 'Two thousand feet higher or lower, and that cloud may never form.'],
           [4.0, 'The problem', 'But for which flights? We found no published study that checks contrail forecasts over India against what a satellite sees.']] },
  { id: 'rewind',  s: 5, d: 2.6, z: [1, 1],      c: [[0, 0], [0, 0]] },
  { id: 'title',   s: 7, d: 6.5, z: [.94, 1.0],  c: [[0, .98], [0, .93]], geo: [[82, 23], [79, 21]] },
  { id: 'day',     s: 7, d: 14,  z: [1.15, 3.5], c: [[0, .5], [0, .13]], geo: [[80, -8], [80.5, 16]],
    cues: [[.5,  'Flights: ADS-B Exchange · Clouds: NASA, the same day · Real sun', 'One day. 1,909 airliners. Every line is a real flight.'],
           [6.0, 'CoCiP contrail physics · ERA5 weather', 'In orange: the 248 that physics says will leave a lasting contrail.'],
           [11.0, '', 'Is the physics right? Look closer.']] },
  { id: 'p_map',   s: 0, d: 8.5, z: [1.4, 1.3],  c: [[0, .3], [0, .34]], clip: 'map', from: .2,
    zoom: [[0, 1, .5, .5], [3.6, 1, .5, .5], [7.4, 1.55, .3, .5]],
    cues: [[.8, '01 · Track', 'This is not a mock-up. This is STRATUM, running.'],
           [4.4, 'Screen recording of the live site', 'A whole day over India, replayed flight by flight.']] },
  { id: 'p_air',   s: 0, d: 5.8, z: [1.3, 1.4],  c: [[0, .34], [0, .36]], clip: 'era5', from: .3,
    zoom: [[0, 1, .5, .5], [2, 1, .5, .5], [5.2, 1.35, .72, .5]],
    cues: [[.5, '02 · Predict', 'What was the air like up there? Cold enough. Humid enough.']] },
  { id: 'p_box',   s: 0, d: 8,   z: [1.4, 1.3],  c: [[0, .36], [0, .33]], clip: 'sandbox', from: 0,
    zoom: [[0, 1.12, .5, .6], [3, 1.12, .5, .6], [7, 1.5, .64, .62]],
    cues: [[.4, '02 · Predict · the sandbox', 'In dry air, the trail fades in seconds.'],
           [2.9, '', 'Push the humidity past 100%, and it stays.']] },
  { id: 'sat',     s: 12, d: 8,  z: [1.16, 1.3],   c: [[0, 0], [0, 0]],
    cues: [[.8, '03 · Observe', 'Meteosat-9. Thirty-six thousand kilometres up, photographing India every 15 minutes.'],
           [5.0, '', 'Did the contrail really appear?']] },
  { id: 'p_proof', s: 0, d: 12.8,z: [1.3, 1.4],  c: [[0, .34], [0, .36]], clip: 'proof', from: 0,
    zoom: [[0, 1, .5, .5], [2.6, 1, .5, .5], [5.4, 1.85, .365, .54], [10, 2.45, .37, .53], [12, 2.6, .37, .53]],
    cues: [[.6, '03 · Observe · satellite proof', 'We hunt for each predicted contrail in the real image.'],
           [5.2, 'Teal: where it should have drifted · Orange: the line we detected', 'And there it is.'],
           [9.0, 'Meteosat-9 imagery © EUMETSAT 2026', 'Four images, 45 minutes. The same line, drifting with the wind.']] },
  { id: 'verdict', s: 4, d: 17,  z: [1, 1.03],   c: [[0, 0], [0, 0]], cards: [[0, 'v1'], [4.0, 'v2'], [7.6, 'v3'], [12.6, 'v4']] },
  { id: 'profile', s: 8, d: 7.5, z: [1.32, 1.42], c: [[0, -.04], [0, -.04]],
    cues: [[.5, '05 · Decide · illustration', 'As planned: straight through a thin, icy layer.'],
           [3.9, '05 · Decide · illustration', 'Two thousand feet lower, and the trail dies behind it.']] },
  { id: 'p_replay', s: 0, d: 10.5,z: [1.4, 1.3], c: [[0, .3], [0, .34]], clip: 'replay', from: .2,
    zoom: [[0, 1, .5, .5], [4.4, 1, .5, .5], [9, 1.5, .5, .5]],
    cues: [[.5, '05 · Decide · 1 February 2026, replayed', 'Left: the day as flown. Right: if they had listened.'],
           [5.6, 'Modelled on past flights · no real flight was changed', 'Small climbs. Small descents. Far less cloud.']] },
  { id: 'p_live', s: 0, d: 15, z: [1.4, 1.3], c: [[0, .3], [0, .34]], clip: 'live', from: 0,
    zoom: [[0, 1.22, .42, .12], [2.9, 1.16, .42, .16], [3.9, 1.2, .42, .44], [5.0, 1.62, .40, .42], [6.8, 1.5, .42, .40], [8.0, 1, .5, .5], [9.4, 1.0, .5, .6], [11.2, 1.34, .37, .78], [15, 1.40, .36, .78]],
    cues: [[.5, 'Live advice · recorded 3 December 2026, 18:09 IST', 'And it runs live: 205 airliners over India, 16 level changes advised.', 'Experimental: today’s forecast, physics only, so read these counts as an upper estimate'],
           [8.7, 'One flight, in the air at that moment', 'Down 2,000 feet for 29 minutes: 47 kg of fuel, about 12 tonnes of warming avoided.', 'Modelled, CO₂-equivalent · low estimate 3.2 t · advice only: no flight was changed']] },
  { id: 'clear',   s: 11, d: 5,  z: [1.50, 1.58],   c: [[0, 0], [0, 0]],
    cues: [[.7, 'Illustration', 'A little more fuel. A cloud that never forms.']] },
  { id: 'proof',   s: 0, d: 6.2, z: [1.5, 1.35], c: [[0, -.62], [.12, -.55]], cards: [[0, 'c']] },
  { id: 'rivals',  s: 7, d: 10.4, z: [1.0, 1.06], c: [[0, -.06], [0, -.10]], geo: [[-48, 34], [79, 20]],
    cues: [[.6, 'The competition', 'The best tools were built and tested over the US, Europe and the North Atlantic.', 'Google with American Airlines (Sonabend-W et al. 2024) · pycontrails and CoCiP, our own baseline'],
           [5.7, 'Our place', 'STRATUM: a satellite-checked second opinion for Indian skies.', 'Google has run trials with airlines. We have changed no flight and have no airline partner yet.']] },
  { id: 'rule',    s: 7, d: 10.2, z: [1.36, 1.46], c: [[0, -.02], [0, -.04]], geo: [[43, 33], [47, 31]],
    cues: [[.6, 'The deadline · 1 January 2027', 'The EU makes every India–Europe flight report its contrails’ climate effect.', 'European Commission · Directive (EU) 2023/958 · Routes drawn as an illustration'],
           [5.6, 'The gap', 'It uses the same physics that predicted about six times more lasting contrails than the satellite saw.', 'CoCiP, the EU’s default method. Most of the gap is contrails too thin or narrow to see from space.']] },
  { id: 'market',  s: 4, d: 9.2, z: [1, 1.03],   c: [[0, 0], [0, 0]], cards: [[0, 'm1'], [4.2, 'm2']] },
  { id: 'buyer',   s: 11, d: 10, z: [1.95, 2.12],   c: [[0, 0], [0, 0]],
    cues: [[.8, 'The customer · our plan', 'The airline’s sustainability team pays. Flight dispatch uses the alerts.', 'No airline has confirmed this yet.'],
           [5.2, 'Reaching them', 'Direct to Indian airlines that fly to Europe. Then through flight-planning software.', 'Go-to-market plan · the map, the daily score and the data stay free']] },
  { id: 'money',   s: 0, d: 17.4, z: [1.5, 1.35], c: [[.10, -.55], [-.04, -.62]], cards: [[0, 'e1'], [6.2, 'e2'], [11.8, 'e3']] },
  { id: 'wall',    s: 7, d: 10.5, z: [.92, 1.0], c: [[0, .62], [0, .52]], geo: [[62, 6], [74, 10]],
    cues: [[.8, 'Live today', 'Built, tested and published by four Grade 9 students.'],
           [4.9, 'Twelve flight days · no airline has tried it yet', 'Next: a free three-month shadow trial with one airline.']] },
  { id: 'end',     s: 7, d: 13,  z: [.82, .88],  c: [[0, 2.62], [0, 2.56]] }
];
let TOTAL = 0;
for (const s of SHOTS) { s.t = TOTAL; TOTAL += s.d; s.slow = s.slow || 1; }
const shotAt = t => { t = clamp(t, 0, TOTAL - 1e-3); for (let i = SHOTS.length - 1; i >= 0; i--) if (t >= SHOTS[i].t) return i; return 0; };

/* ---------- text system (one thing on screen at a time) ---------- */
let capKey = '', capShown = false, layerOn = '';
function retrigger(el, cls) { el.classList.remove('in', 'out'); void el.offsetWidth; el.classList.add(cls); }
function words(el, txt) {
  el.textContent = ''; el.classList.remove('in', 'out');
  (txt || '').split(' ').forEach((w, i) => { const s = document.createElement('i'); s.className = 'w'; s.style.animationDelay = (i * .07).toFixed(2) + 's';
    s.textContent = w; el.append(s, ' '); });
}
function setCap(k, l, s) {
  $('capK').textContent = k || ' '; words($('capL'), l); $('capS').textContent = s || '';
  retrigger($('capK'), 'in'); retrigger($('capS'), 'in'); capShown = true;
}
function hideCap() { if (!capShown) return; for (const id of ['capK', 'capL', 'capS']) retrigger($(id), 'out'); capShown = false; }
function showLayer(name) {
  if (layerOn === name) return;
  for (const n of ['cap', 'stat', 'title', 'end']) $(n).classList.toggle('on', n === name);
  layerOn = name;
}
const nfmt = v => Math.round(v).toLocaleString('en-US');
const STAT_CARDS = {
  a: { c: '', k: 'Contrail cirrus · warming effect of aviation, 2018', n: v => v.toFixed(1), to: 57.4,
       u: 'milliwatts per m² from contrails. Aviation’s CO₂: 34.3',
       l: 'In the most-used estimate, contrails warm the planet more than aviation’s CO₂.',
       s: 'Lee et al. 2021, Atmospheric Environment 244, 117834. The contrail number is uncertain: a later study (Teoh et al. 2024) puts 2019 about 44% lower.' },
  b: { c: 'red', k: 'And a few flights do most of it', n: v => Math.round(v) + '%', to: 2,
       u: 'of flights caused 80% of contrail warming worldwide (2019)',
       l: 'Move the right ones, and most of the problem goes away.',
       s: 'Teoh et al. 2024, Atmospheric Chemistry and Physics 24, 6071–6093. “About 2%”; measured as contrail energy forcing.' },
  c: { c: 'teal', k: 'Others have shown it can work · randomised US airline trial', n: v => Math.round(v) + '%', to: 64,
       u: 'fewer contrails, for about 2% more fuel per adjusted flight',
       l: 'Changing altitude works in real operations. Not only on a screen.',
       s: 'Sonabend-W et al. 2024, Communications Engineering 3, 184. This is not our trial.' },
  m1: { c: '', k: 'Our market · India’s airline fleet, 2025', n: nfmt, to: 844, u: 'commercial aircraft. Each light is one of them', l: '', s: '' },
  m2: { c: '', k: 'Our market · Airbus forecast for 2035', n: v => nfmt(844 + v), to: 1406, u: 'commercial aircraft in India', l: 'We start with one airline.', s: 'AIR News, 20 December 2025 · Airbus, 29 January 2026.' },
  e1: { c: '', k: 'Why an airline would pay · our own runs', n: v => '₹' + Math.round(v).toLocaleString('en-IN'), to: 2200,
        u: 'of extra fuel per tonne of warming avoided. EU carbon price: near ₹9,000',
        l: 'Contrails carry no price yet. The gap shows how cheap this warming is to avoid.',
        s: 'Cautious estimate, per tonne of CO₂-equivalent, modelled on past flights (about ₹1,000 on the median). Fuel ₹137 a litre, Delhi, October 2026.' },
  e2: { c: '', k: 'Our proposed price', n: v => '₹' + (Math.round(v / 100) * 100).toLocaleString('en-IN'), to: 50000,
        u: 'per aircraft, per year',
        l: 'Reports for the EU rule, with daily alerts included. The first three-month pilot is free.',
        s: 'India’s whole 2025 fleet would be ₹4.2 crore a year: a ceiling, not a forecast. We have not tested this price with an airline.' },
  e3: { c: '', k: 'What it costs us', n: v => 'US$' + (Math.round(v / 10) * 10).toLocaleString('en-US'), to: 1400,
        u: 'a year, to run it daily for a first airline',
        l: 'Costs grow with the airspace we cover, not with the number of customers.',
        s: 'Our budget, about: flight data US$1,200 (until we have a quote), computing US$120, hosting US$60, plus ₹1,000 for a domain. Data, hosting and daily jobs cost us ₹0 today.' },
  v1: { c: 'orange', k: 'Our test · 12 flight days · 334,211 one-minute segments', n: nfmt, to: 10076,
        u: 'lasting-contrail segments predicted by standard physics', l: '', s: '' },
  v2: { c: 'teal', k: 'Same flights · same skies', n: nfmt, to: 1564, u: 'seen by Meteosat-9', l: '', s: '' },
  v3: { c: 'orange', k: 'H1: not supported. The opposite of what we expected.', n: v => v.toFixed(2) + '×', to: 6.44,
        u: 'more predicted than seen',
        l: 'Why? Only about 16% are thick and wide enough to see from space. Allow for that, and the two agree.',
        s: 'Logged test, 18 Oct 2026. Ratio 6.44 (95% interval 4.92–12.1). Adjusted for what the satellite can see: 1.05 (0.81–1.91).' },
  v4: { c: 'red', k: '04 · Learn', n: v => v.toFixed(2) + '%', to: .48,
        u: 'of cruise distance carried 80% of the modelled warming',
        l: 'So our model learns to rank flights, and to find those few.',
        s: 'H3, with standard physics, 12 flight days. Our model (H2) is better at ranking; overall, a constant guess does as well.' }
};
let statCard = '';
const SIDS = ['stK', 'stN', 'stU', 'stL', 'stS'];
function setStat(key) {
  if (statCard === key) return; statCard = key;
  const c = STAT_CARDS[key];
  $('stat').dataset.c = c.c; $('stK').textContent = c.k; $('stU').textContent = c.u; words($('stL'), c.l); $('stS').textContent = c.s;
  for (const id of ['stK', 'stN', 'stU', 'stS']) retrigger($(id), 'in');
}
function cardAt(s, lt) { let c = s.cards[0]; for (const x of s.cards) if (lt >= x[0]) c = x; return c; }
function textTick(i, lt) {
  const s = SHOTS[i];
  $('clock').classList.toggle('on', s.id === 'day' && lt > .6 && lt < s.d - .8);
  $('cap').classList.toggle('low', !!s.clip || s.id === 'wall');
  if (s.cards) {
    showLayer('stat');
    const [t0, key] = cardAt(s, lt); setStat(key); drawViz(lt > s.d - .8 ? '' : key, lt - t0);
    const c = STAT_CARDS[key];
    $('stN').textContent = c.n(c.to * easeOut((lt - t0 - .4) / (key[0] === 'v' && key < 'v3' ? 2.8 : 2.2)));
    if (lt > s.d - .8) for (const id of SIDS) if (!$(id).classList.contains('out')) retrigger($(id), 'out');
    return;
  }
  statCard = ''; drawViz('', 0);
  if (s.id === 'title') { showLayer(lt > .25 && lt < s.d - .5 ? 'title' : ''); capKey = ''; return; }
  if (s.id === 'end')   { showLayer(lt > .5 ? 'end' : ''); return; }
  if (s.id === 'rewind') { showLayer(''); hideCap(); capKey = ''; return; }
  showLayer('cap');
  let cue = null;
  for (const c of s.cues || []) if (lt >= c[0]) cue = c;
  const key = cue ? s.id + cue[0] : '';
  if (cue && key !== capKey && lt < s.d - .9) { capKey = key; setCap(cue[1], cue[2], cue[3]); }
  if (!cue && capShown) hideCap();
  if (lt > s.d - .7) hideCap();
}
/* =====================================================================
   SHADERS · every frame is painted on the GPU (no images needed)
   ===================================================================== */
const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const SCENE_FRAG = `
precision highp float;
uniform vec2 uR; uniform float uT, uL, uP, uS, uHope, uClear, uZoom, uBeat, uOvlOn, uSun;
uniform vec2 uCam, uGeo; uniform float uBk, uSunR, uOver; uniform vec2 uSub; uniform float uPT; uniform vec3 uPCam, uPFw, uPRt, uPUp; uniform vec3 uAmbT, uAmbB; uniform vec2 uOff; uniform vec3 uEx; uniform highp sampler3D uN3, uD3; uniform sampler2D uSky, uWx, uGround, uCloudH, uDayH; uniform vec3 uSunV, uRo, uFw, uRt, uUp; uniform sampler2D uOvl, uPrev, uNight, uDayW, uNightW, uDayF, uNightF, uNoise, uCl, uCloudW, uCloudF, uObj; uniform float uHist, uLand, uCloud, uDay, uSunX, uVar, uHero;

float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
const mat2 M = mat2(1.6, 1.2, -1.2, 1.6);
float fbm(vec2 p){ float s = 0., a = .5; for(int i=0;i<5;i++){ s += a*n2(p); p = M*p; a *= .5; } return s; }
float fbm3(vec2 p){ float s = 0., a = .5; for(int i=0;i<3;i++){ s += a*n2(p); p = M*p; a *= .5; } return s; }

/* 3D value noise for volumetric clouds */
float h31(vec3 p){ p = fract(p*vec3(.1031,.11369,.13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y)*p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
float fbmv(vec3 p){ float s = 0., a = .5; for(int i=0;i<4;i++){ s += a*n3(p); p = p*2.03 + vec3(1.7,9.2,3.1); a *= .5; } return s; }

float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
vec3 stars(vec2 uv){
  vec3 c = vec3(0.);
  for(int k=0;k<3;k++){
    float fk = float(k), sc = 60. + fk*70.;
    vec2 g = uv*sc + fk*13.1, id = floor(g), f = fract(g) - .5;
    float r = h21(id), th = 1. - (.035 + fk*.05);
    if(r > th){
      vec2 q = f - (vec2(h21(id+3.1), h21(id+7.7)) - .5)*.7;
      float tw = .65 + .35*sin(uT*(1.5 + r*6.) + r*50.);
      float b = (1.2 - fk*.35)*tw*(r - th)/(1. - th)*2.;
      vec3 tint = mix(vec3(.75,.85,1.), vec3(1.,.85,.7), h21(id+1.7));
      c += tint*b*exp(-dot(q,q)*(220. + fk*200.));
    }
  }
  return c;
}

/* Milky Way: soft band with dark dust lanes */
vec3 milky(vec2 uv){
  vec2 r = vec2(dot(uv, vec2(.86,.5)), dot(uv, vec2(-.5,.86)));
  float band = exp(-pow((r.y - .35)*2.4, 2.));
  float dust = fbm(r*vec2(2.2,6.) + 3.);
  float v = band*(.45 + .9*fbm(r*3.5 + 1.))*(1. - smoothstep(.45,.8,dust)*band*.85);
  return vec3(.075,.085,.12)*v + vec3(.12,.09,.07)*band*band*.12;
}

/* population density in km-space (q is in kilometres) */
float density(vec2 q, float mult){
  float reg  = smoothstep(.34,.74, fbm(q*.012));          // metro regions ~80 km
  float town = smoothstep(.44,.80, fbm(q*.06 + 7.3));     // towns ~15 km
  return clamp((reg*.8 + .2)*town*mult*1.15, 0., 1.);
}

/* night lights: unresolved glow + road filaments + two scales of point lights.
   px = size of one pixel in km, so detail fades instead of shimmering. */
vec3 cityLights(vec2 q, float px, float mult){
  float dens = density(q, mult);
  vec3 sod = vec3(1.,.5,.16), wht = vec3(1.,.86,.62);
  vec3 c = sod*dens*dens*.32 + sod*dens*.04;
  float lod = smoothstep(2.5, .4, px);
  float r1 = abs(n2(q*.08)*2. - 1.), r2 = abs(n2(q*.23 + 3.1)*2. - 1.);
  c += sod*(smoothstep(.07,0.,r1)*smoothstep(.08,.5,dens)*.55 + smoothstep(.05,0.,r2)*smoothstep(.25,.8,dens)*.4)*lod;
  for(int k=0;k<2;k++){
    float fk = float(k), sc = k == 0 ? .35 : 1.2;
    vec2 g = q*sc + fk*17., id = floor(g), f = fract(g) - .5;
    float r = h21(id);
    float on = step(1. - dens*(k == 0 ? .95 : .7), r);
    vec2 o = (vec2(h21(id+1.3), h21(id+2.1)) - .5)*.8;
    float cell = px*sc, rad = max(.06, cell*.7);
    float pt = min(3., exp(-dot(f-o, f-o)/(rad*rad))*(.0036/(rad*rad)));
    float br = .3 + 1.6*pow(h21(id+5.), 4.);
    c += mix(sod, wht, step(.82, h21(id+9.)))*pt*on*br*smoothstep(1.2,.3,cell);
  }
  return c;
}

/* =====================================================================
   REAL AIR: single scattering through a spherical atmosphere (Rayleigh, haze, ozone), distances in km
   ===================================================================== */
const float RE = 6371., ALT = 10.9, CB = 1.2, CT = 8.2;
const vec3 BR = vec3(.0058,.0135,.0331), BO = vec3(.00065,.00188,.00009);
const float BM = .0062;
float altAt(float y, float t){ return ALT + t*y + t*t*(1. - y*y)/(2.*RE); }
float chap(float mu){ mu = max(mu, -.03); float dg = degrees(acos(clamp(mu,-1.,1.))); return 1./max(mu + .15*pow(max(93.885 - dg, .35), -1.253), .024); }
vec3 sunT(float h, float mu){ float c = chap(mu), dip = sqrt(2.*max(h,0.)/RE); return exp(-(BR*8.*exp(-h/8.) + BM*1.1*1.2*exp(-h/1.2) + BO*14.)*c)*smoothstep(-dip - .012, -dip + .012, mu); }
float hg(float c, float g){ float g2 = g*g; return .0795775*(1. - g2)/pow(1. + g2 - 2.*g*c, 1.5); }
vec2 shell(float y, float hR){ float b = (RE + ALT)*y, c = (ALT - hR)*(2.*RE + ALT + hR), d = b*b - c; if(d < 0.) return vec2(-1.); float s = sqrt(d); return c > 0. ? vec2(c/(-b + s), -b + s) : vec2(0., -b + s); }
void atmos(vec3 rd, float tmax, out vec3 ins, out vec3 tr){
  vec3 od = vec3(0.), sR = vec3(0.), sM = vec3(0.), sA = vec3(0.); vec3 L = uSunV;
  for(int i=0;i<22;i++){
    float a = float(i)/22., b = float(i + 1)/22., t0 = tmax*a*a, t1 = tmax*b*b, dt = t1 - t0, t = .5*(t0 + t1), h = max(altAt(rd.y, t), 0.);
    float dR = exp(-h/8.)*dt, dM = exp(-h/1.2)*dt; vec3 o = BR*dR + BM*1.1*dM;
    vec3 T = exp(-(od + .5*o)); od += o;
    float mu = dot(normalize(vec3(rd.x*t, RE, rd.z*t)), L); vec3 ST = sunT(h, mu);
    sR += T*ST*dR; sM += T*ST*dM; sA += T*dR;
  }
  float c = dot(rd, L), pR = .0596831*(1. + c*c), pM = mix(hg(c, .80), hg(c, .25), .35);
  ins = uEx*22.*(sR*BR*pR + sM*BM*pM + sA*(BR*.70 + vec3(.0125)*.30)*.062*smoothstep(-.10,.35,L.y)*vec3(.85,.97,1.15)); tr = exp(-od);
}
vec3 rayDir(vec2 uv){ return uHero > .5 ? normalize(uv.x*uRt + uv.y*uUp + 2.35*uFw) : normalize(vec3(uv.x/1.6, (uv.y + .32)/1.6 - .0587, 1.)); }
vec2 moveAt(float t){ return uHero > .5 ? vec2(t*.25, 0.) : vec2(0., t*.30); }
vec2 moveXZ(){ return moveAt(uT); }
/* =====================================================================
   CLOUDS: the pattern is NASA's photo of 1 January 2026; the volume is Perlin-Worley noise; the light is marched toward the sun
   ===================================================================== */
float wxAt(vec2 xz, float lod){ return textureLod(uWx, xz/560. + uOff, lod).r; }
float dens(vec3 p, float lod, bool fine){
  float h = (p.y - CB)/(CT - CB); if(h <= 0. || h >= 1.) return 0.;
  vec2 wob = (textureLod(uN3, vec3(p.x*.045, .3 + p.y*.060, p.z*.045), 0.).rg - .5)*1.6;                           // break up the photo's pixels
  float wc = wxAt(p.xz + wob, lod), cov = smoothstep(.04, .46, wc); if(cov < .02) return 0.;
  float wl = wxAt(p.xz, 4.4); cov *= smoothstep(.09, .30, wl); if(cov < .03) return 0.; float big = smoothstep(.10, .80, wl*.8 + wc*.22);
  float tw = textureLod(uN3, vec3(p.xz*.024, .7), 0.).g, tw2 = textureLod(uN3, vec3(p.xz*.075, .15), 0.).g;
  float ht = mix(.09, .30, big)*(.50 + .95*tw2) + big*(.14*smoothstep(.40,.58,tw) + .46*smoothstep(.56,.68,tw)*smoothstep(.46,.62, textureLod(uN3, vec3(p.xz*.0062, .42), 0.).g)*(.45 + .8*tw2));   // a low deck, with towers punching through it
  if(h > ht*1.12 + .03) return 0.;
  float flatB = smoothstep(0., .020, h);
  vec3 sp = vec3(p.x + h*1.3, p.y*1.02, p.z + h*.4);                                            // leaning with the wind
  vec4 n0 = textureLod(uN3, sp*.135 + vec3(0., .31, 0.), max(lod*.8 - 1., 0.)), n = textureLod(uN3, sp*.37, lod*.8);
  float h2 = h + (n.g - .55)*.10 + (n0.g - .5)*.10, topS = 1. - smoothstep(ht*.62, ht, h2); if(topS < .01) return 0.;   // lumpy domes, not cones
  float wf = n.g*.55 + n.b*.30 + n.a*.15, lo = mix(n.r, n0.r*.62 + n0.g*.38, .50), b = clamp((lo - wf*.88 + .88)/(1.88 - wf*.88), 0., 1.);
  float sh = cov*topS*mix(.86, 1., smoothstep(0., .08, h)), d = clamp((b - (1. - sh)*1.04)/max(sh, .12), 0., 1.)*flatB;
  if(fine && d > 0.){
    vec3 q = textureLod(uD3, sp*1.45 + vec3(0., uT*-.003, 0.), lod*.9).rgb; float w = q.r*.52 + q.g*.30 + q.b*.18;
    if(lod < 2.4){ vec3 q2 = textureLod(uD3, sp*4.9 + q.r*.14, max(lod - .3, 0.)).rgb; w = mix(w, w*.58 + (q2.r*.5 + q2.g*.5)*.42, 1. - smoothstep(1.1, 2.4, lod)); }
    if(lod < 1.4){ float q3 = textureLod(uD3, sp*13.7 + q.g*.2, 0.).g; w = mix(w, w*.72 + q3*.28, 1. - smoothstep(.6, 1.4, lod)); }
    w = mix(w, 1. - w, clamp(h*9. - .1, 0., 1.)*.85);                                           // wisps low down, cauliflower on top
    float k = w*mix(1.0, .46, d); d = clamp((d - k)/(1. - k), 0., 1.);
  }
  return pow(d, .58)*(.55 + .60*smoothstep(0., .25, h));
}
const float EXTC = 26.;
vec4 cloudSea(vec3 rd, float jit, vec2 suv){
  vec2 a = shell(rd.y, CT); if(a.x < 0. || rd.y > -.002) return vec4(0.,0.,0.,1.);
  vec2 b = shell(rd.y, CB); float t0 = a.x, t1 = b.x > 0. ? b.x : a.y; t1 = min(t1, t0 + 260.); if(t0 > 460.) return vec4(0.,0.,0.,1.);
  vec3 L = uSunV; vec2 mv = moveXZ(); float mu = dot(rd, L);
  vec3 sunC = uEx*22.*sunT(3.5, L.y + .004);
  float p1 = mix(hg(mu, .82), hg(mu, -.18), .42), p2 = mix(hg(mu, .45), hg(mu, -.10), .42), p3 = .0796;
  float T = 1., t = t0, wsum = 0., tw = 0.; vec3 acc = vec3(0.); float st = max(.066, t0*.0054); t += st*jit;
  int fine = -1;
  for(int i=0;i<180;i++){
    if(t > t1 || T < .03) break;
    st = max(.066, t*.0054); if(fine > 0){ st *= .30; fine--; }
    vec3 p = vec3(rd.x*t + mv.x, altAt(rd.y, t), rd.z*t + mv.y); float lod = clamp(log2(t*.011), 0., 4.);
    if(wxAt(p.xz, 3.) < .035){ t += st*2.6; continue; }
    if(dens(p, lod, false) <= 0.){ t += st*1.7; continue; }
    float d = dens(p, lod, true);
    if(fine < 0 && d > .004){ fine = 6; t = max(t - st*1.25, t0); continue; }                         // step back once and find the surface exactly
    if(d > .004){
      float od = 0., lt = 0.;
      for(int k=0;k<5;k++){ float ls = .085*pow(2.12, float(k)); lt += ls; od += dens(p + L*(lt - ls*.5), lod + float(k)*.35, k < 2)*ls; }
      od *= EXTC; float h = clamp((p.y - CB)/(CT - CB), 0., 1.);
      vec3 lit = sunC*(exp(-od)*p1*1.9 + .46*exp(-od*.32)*p2 + .18*exp(-od*.08)*p3)*3.75*(1. - .70*exp(-d*6.)*(1. - .7*max(mu,0.)));
      vec3 am = mix(uAmbB*.75, uAmbT, smoothstep(.0,.40,h))*(.30 + .75*smoothstep(0.,.35,h));
      vec3 S = lit + am*1.05;
      float dT = exp(-d*EXTC*st); acc += T*S*(1. - dT); tw += T*(1. - dT)*t; wsum += T*(1. - dT); T *= dT;
    }
    t += st;
  }
  if(wsum < 1e-4) return vec4(0.,0.,0.,1.);
  float td = tw/wsum; vec2 g = shell(rd.y, 0.); float tf = g.x > 0. ? g.x : 480.;
  vec3 ext = BR*.62 + BM*.42; vec3 Ta = exp(-ext*td), Tf = exp(-ext*tf); vec3 full = texture2D(uSky, suv).rgb;
  acc = acc*Ta + full*clamp((1. - Ta)/max(1. - Tf, vec3(.02)), 0., 1.)*wsum/max(1. - T, .001)*(1. - T);
  return vec4(acc, T);
}
vec3 objOver(vec3 col){
  vec4 o = texture2D(uObj, gl_FragCoord.xy/uR); if(o.a < .004) return col;
  vec3 c = pow(clamp(o.rgb/o.a, 0., 1.), vec3(2.2)); c = c/(1. - min(c, vec3(.972)));
  return mix(col, c, o.a);
}
/* the warm band of a low sun */
vec3 lowSun(vec3 c, vec3 rd, float amt){ vec3 L = uSunV; float lo = (1. - smoothstep(.025,.10,L.y))*amt; if(lo <= 0.) return c; float ang = acos(clamp(dot(rd, L), -1., 1.)), v = abs(rd.y + .045);
  float a = exp(-ang*2.0)*exp(-v*8.5), b = exp(-ang*.8)*exp(-v*12.); vec3 w = vec3(1.,.36,.12)*(a*1.10 + b*.10) + vec3(1.,.62,.28)*exp(-ang*11.)*.75;
  return c*(1. - lo*clamp(a*1.2 + b*.55, 0., .92)*vec3(.04,.62,.96)) + w*lo; }
vec3 skyFull(vec3 rd){
  vec3 c = texture2D(uSky, gl_FragCoord.xy/uR).rgb; vec3 L = uSunV; float m = dot(rd, L), lum = dot(c, vec3(.3,.6,.1));
  c = mix(c, vec3(lum)*vec3(.80,.98,1.34), .44*smoothstep(0.,.2,uSunV.y + .03)*smoothstep(-.03,.22,rd.y))*(1. + .55*smoothstep(0., .45, rd.y));
  vec2 suv = rd.xy/max(rd.z, .05)*1.3;
  c += (stars(suv) + milky(suv)*.9)*exp(-lum*34.)*.8*smoothstep(0., .06, rd.y + .058);
  /* high ice cloud, far above */
  if(rd.y > .004){ float t = 3.2/(rd.y + .02); vec2 q = rd.xz*t + moveXZ()*.2 + uOff*137.; float s = fbm(q*vec2(.10,.42) + fbm(q*.16)*1.4), f = smoothstep(.50,.80, s*.8 + .28*fbm(q*vec2(.8,3.2)));
    vec3 sc = uEx*22.*sunT(12., L.y)*(mix(hg(m,.72), .0796, .55)*1.1) + uAmbT*.5; c = mix(c, sc, f*.34*smoothstep(.01,.10,rd.y)*exp(-t*.018)); }
  c = lowSun(c, rd, 1.); vec3 st = uEx*22.*sunT(ALT, L.y); float ang = acos(clamp(m, -1., 1.));
  c += st*(smoothstep(.0078,.0062,ang)*9. + exp(-ang*95.)*.55 + exp(-ang*22.)*.06);
  return c;
}
vec3 groundFull(vec3 rd){
  float t = shell(rd.y, 0.).x; vec3 ins = texture2D(uSky, gl_FragCoord.xy/uR).rgb, L = uSunV;
  vec2 mv = moveXZ(), q = vec2(rd.x, rd.z)*t + mv;
  float lod = clamp(log2(t*t/ALT*.0016/.27*8.) - 1.5, 0., 8.);
  vec3 a = pow(textureLod(uGround, q/560. + uOff*.0 + vec2(.36,.30), lod).rgb, vec3(2.2)); float land = smoothstep(.0035,.010, max(a.r, a.g) - a.b*.55);
  float fine = fbm(q*1.7)*.5 + fbm(q*.45)*.5, fd = smoothstep(90., 18., t);
  a = a*1.55 + vec3(.010,.012,.010); a *= mix(1., .62 + .76*fine, fd);
  vec3 sun = uEx*22.*sunT(.3, L.y + .003);
  float sh = 0.; for(int k=0;k<2;k++){ float hc = 1.5 + float(k)*1.6; sh = max(sh, smoothstep(.10,.55, wxAt(q + L.xz/max(L.y,.06)*hc, 1.2 + lod*.4))*(1. - .35*float(k))); }
  sh = 1. - .78*sh;
  vec3 lc = a*(sun*max(L.y, 0.)*sh*.3183 + uAmbT*.75);
  /* the sea: mirror of the sky plus a glitter path */
  vec2 w = vec2(fbm(q*3.1 + uT*.05), fbm(q*3.1 + 7.7 - uT*.05)) - .5; vec3 n = normalize(vec3(w.x*.10*fd, 1., w.y*.10*fd)), H = normalize(L - rd);
  float nv = max(dot(n, -rd), .02), F = .02 + .98*pow(1. - nv, 5.), nh = max(dot(n, H), 0.), al = .045, dd = nh*nh*(al - 1.) + 1.;
  vec3 wc = vec3(.0035,.013,.026)*(sun*max(L.y,.0)*sh*.5 + uAmbT*2.2) + min(F, .55)*mix(uAmbB, uAmbT, .35)*.9 + sun*sh*F*al/(3.1416*dd*dd)*.055*step(0., L.y);
  vec3 c = mix(wc, lc, land);
  vec4 cs = texture2D(uCl, gl_FragCoord.xy/uR); cs.rgb = mix(cs.rgb, lowSun(cs.rgb, rd, 1. - exp(-t*.006)), 1. - cs.a);
  vec3 ext = BR*.62 + BM*.42;
  c = lowSun(c*exp(-ext*t) + ins, rd, 1. - exp(-t*.006));
  return c*cs.a + cs.rgb;
}
vec3 sceneHorizon(vec2 uv){
  vec3 rd = rayDir(uv); float e = 1.2/(min(uR.y, uR.x/2.39)*uZoom*(uHero > .5 ? 2.35 : 1.6)), hz = -.05842;   // the true horizon, 3.35 degrees down
  float d = rd.y - hz; vec4 cs = texture2D(uCl, gl_FragCoord.xy/uR);
  if(d > e) return skyFull(rd)*cs.a + cs.rgb;
  if(d < -e) return groundFull(rd);
  vec3 g = groundFull(normalize(vec3(rd.x, hz - e, rd.z))), s = skyFull(rd)*cs.a + cs.rgb;
  return mix(g, s, smoothstep(-e, e, d));
}

/* ---- contrail ribbon: thin and bright at the jet, wider and softer with age ---- */
float trail(vec2 uv, float jx, float yc, float persist, float spread, float seed){
  float s = jx - uv.x;
  if(s < 0.) return 0.;
  yc += (fbm3(vec2(uv.x*2.5 + seed, uT*.04)) - .5)*.05*s;
  float w = .0018 + s*spread;
  float dy = (uv.y - yc)/w;
  float tex = .5 + .6*fbm(vec2(uv.x*18. - uL*.3 + seed, dy*1.3 + seed));
  float onset = smoothstep(.012,.06,s);
  float life = persist > 0. ? exp(-s/persist) : 1.;
  return exp(-dy*dy)*tex*onset*life*min(1.6, .004/w + .25);
}
vec3 navLights(vec2 uv, vec2 p, float t){
  float strobe = step(.9, fract(t*1.15)), d = length(uv - p);
  vec3 c = vec3(1.)*strobe*(exp(-d*d*6e4)*2.2 + exp(-d*40.)*.1);
  c += vec3(1.,.18,.12)*exp(-pow(length(uv-p-vec2(-.006,.003)),2.)*1.5e5)*1.4*(.6 + .4*step(.5, fract(t*.9)));
  c += vec3(.25,1.,.45)*exp(-pow(length(uv-p-vec2(.002,-.004)),2.)*1.5e5)*1.2;
  c += vec3(1.,.95,.85)*exp(-d*d*2.5e4)*.6;
  c += vec3(.6,.8,1.)*strobe*exp(-abs(uv.y-p.y)*700.)*exp(-abs(uv.x-p.x)*3.)*.7;   // anamorphic streak
  return c;
}


vec3 sceneSpread(vec2 uv){
  vec3 col = sceneHorizon(uv); vec3 rd = rayDir(uv), L = uSunV;
  if(rd.y < -.004) return col;
  float t = 1.7/(rd.y + .012); vec2 q = vec2(rd.x, rd.z)*t + vec2(0., uL*.28); float sh = 0., m = dot(rd, L);
  for(int k=0;k<8;k++){
    float fk = float(k), ang = -.62 + fk*.20 + sin(fk*2.7)*.18; vec2 dir = vec2(cos(ang), sin(ang)), n = vec2(-dir.y, dir.x), a = vec2(sin(fk*2.3)*3.4, fk*3.4 + 1.6);
    float dd = dot(q - a, n), al = dot(q - a, dir), w = .055 + fk*.012 + uP*(.42 + fk*.10);
    if(abs(dd) > w*3.) continue;
    dd += (fbm3(vec2(al*.35 + fk*3., 2.)) - .5)*w*1.1;
    float str = fbm(vec2(al*1.1 + fk*7. + dd/w*.9, dd/w*2.1)), fib = fbm(vec2(al*5.5 + fk, dd/w*7. + al*1.6)), puf = fbm(vec2(al*2.4, dd/w*3.2) + fk*5.);
    float body = smoothstep(.24,.72, str*.62 + fib*.22 + puf*.26)*(.45 + .75*fib);
    sh += exp(-pow(dd/w, 2.)*1.3)*body*(.75 + .1*fk)*mix(1.25, .85, uP);
  }
  sh = (1. - exp(-sh*1.05))*exp(-t*.020)*smoothstep(-.002,.05,rd.y);
  vec3 sc = uEx*22.*sunT(12., L.y)*(mix(hg(m,.70), .0796, .60)*1.75) + uAmbT*.85;
  return mix(col, sc, clamp(sh, 0., .95));
}

vec3 sceneSmoke(vec2 uv){ float f = fbm(uv*1.3 + vec2(uT*.02, uT*.01)); return vec3(.012,.014,.02)*f*f*3. + texture2D(uOvl, gl_FragCoord.xy/uR).rgb*uOvlOn; }

/* ---- the Earth: NASA Blue Marble, Black Marble and the real clouds of 1 January 2026, inside a scattering atmosphere ---- */
float edgeBox(vec2 u, float w){ return smoothstep(0.,w,u.x)*smoothstep(1.,1.-w,u.x)*smoothstep(0.,w,u.y)*smoothstep(1.,1.-w,u.y); }
float cloudTex(vec2 ll){
  vec2 w = vec2(fract((ll.x + 180.)/360.), (ll.y + 90.)/180.), k = vec2((ll.x - 60.)/45., ll.y/40.), h = vec2((ll.x + 10.)/180., (ll.y + 60.)/135.);
  float c = mix(texture2D(uCloudW, w).r, texture2D(uCloudH, clamp(h,0.,1.)).r, edgeBox(h,.03)*(1. - smoothstep(44.,54.,ll.y)));
  return mix(c, texture2D(uCloudF, clamp(k,0.,1.)).r, edgeBox(k,.07));
}
void earthTex(vec2 ll, out vec3 day, out vec3 night){
  vec2 w = vec2(fract((ll.x + 180.)/360.), (ll.y + 90.)/180.), i = vec2((ll.x - 30.)/100., (ll.y + 15.)/70.), k = vec2((ll.x - 60.)/45., ll.y/40.), h = vec2((ll.x + 10.)/180., (ll.y + 60.)/135.);
  float f = edgeBox(i, .06), fk = edgeBox(k, .07); vec2 kc = clamp(k,0.,1.);
  night = mix(texture2D(uNightW, w).rgb, texture2D(uNight, clamp(i,0.,1.)).rgb, f); night = mix(night, texture2D(uNightF, kc).rgb, fk);
  day = mix(texture2D(uDayW, w).rgb, texture2D(uDayH, clamp(h,0.,1.)).rgb, edgeBox(h,.03)); day = mix(day, texture2D(uDayF, kc).rgb, fk);
}
const vec3 GB = vec3(15.5,36.,88.); const float GM = 4.2, GH = .0030, GHM = .0015, GA = 1.0215;
float chapG(float mu){ mu = max(mu, -.06); float dg = degrees(acos(clamp(mu,-1.,1.))); return 1./max(mu + .15*pow(max(93.885 - dg, .6), -1.253), .05); }
vec3 sunG(float h, float mu){ return exp(-(GB*GH*exp(-h/GH) + GM*1.1*GHM*exp(-h/GHM) + vec3(.020,.055,.004))*chapG(mu))*smoothstep(-.035 - h*1.6, .045 - h*1.6, mu); }
void atmoG(vec3 ro, vec3 rd, float tHit, vec3 L, float jit, out vec3 ins, out vec3 tr){
  ins = vec3(0.); tr = vec3(1.); float b = dot(ro, rd), c = dot(ro, ro) - GA*GA, d = b*b - c; if(d < 0.) return;
  d = sqrt(d); float t0 = max(-b - d, 0.), t1 = min(-b + d, tHit), dt = (t1 - t0)/18.; vec3 od = vec3(0.), sR = vec3(0.), sM = vec3(0.);
  for(int i=0;i<18;i++){
    vec3 p = ro + rd*(t0 + (float(i) + jit)*dt); float r = length(p), h = max(r - 1., 0.), dR = exp(-h/GH)*dt, dM = exp(-h/GHM)*dt;
    vec3 o = GB*dR + GM*1.1*dM, T = exp(-(od + .5*o)); od += o; float mL = dot(p, L)/r; vec3 ST = sunG(h, mL); ST = mix(ST, vec3(dot(ST, vec3(.2,.5,.3)))*vec3(.98,1.,1.06), .72*smoothstep(.30,.02,mL)); sR += T*ST*dR; sM += T*ST*dM;
  }
  float m = dot(rd, L), pR = .0596831*(1. + m*m), pM = hg(m, .76);
  ins = 9.5*(sR*GB*pR + sM*GM*pM) + sR*GB*.05*vec3(.5,.8,1.2); tr = exp(-od);
}
vec3 shadeEarth(vec2 ll, vec3 n, vec3 sn, vec3 v, float cAmt, vec2 sOff){
  vec3 day, night; earthTex(ll, day, night); float raw = cloudTex(ll), px = length(fwidth(ll)), near = smoothstep(.06,.012,px);
  float dt = fbm(ll*5.5)*.6 + fbm(ll*19.)*.4; raw = clamp(raw + (dt - .5)*.55*near*raw*(1.25 - raw)*2., 0., 1.);
  float cl = raw*cAmt, mu = dot(n, sn); vec3 ST = sunG(0., mu); ST = mix(ST, vec3(dot(ST, vec3(.35,.5,.15)))*vec3(1.16,.98,.80), .70*smoothstep(.45,.0,mu)); float lam = max(mu, 0.);
  vec3 alb = pow(day, vec3(2.15)); float water = smoothstep(.008,.05, alb.b - alb.r*1.10)*(1. - smoothstep(.12,.32,alb.g));
  alb = mix(alb*1.35, vec3(.006,.022,.058) + alb*.42, water*.9);
  float c1 = cloudTex(ll + sOff)*cAmt, c2 = cloudTex(ll + sOff*2.4)*cAmt, cs = max(c1, c2*.8);
  vec3 E = 3.35*ST; vec3 c = alb*(E*lam*(1. - .62*cs*(1. - cl*.7)) + vec3(.035,.06,.11)*smoothstep(-.2,.3,mu));
  vec3 h = normalize(sn + v); float nh = max(dot(n, h), 0.), F = .02 + .98*pow(1. - max(dot(v, h),0.), 5.); float wv = .75 + .5*fbm(ll*3.);
  c += E*water*(1. - cl)*(1. - .7*cs)*step(0.,mu)*(pow(nh, 520.)*2.2 + pow(nh, 70.)*.12*wv)*(.02 + F)*3.;
  float rel = clamp((raw - cloudTex(ll + sOff*.45))*2.2, -.55, .7)*smoothstep(.95,.2,mu);
  c = mix(c, vec3(.80)*(E*(.30*smoothstep(-.02,.2,mu) + .72*lam)*(1. + rel)*.40 + vec3(.05,.075,.12)*smoothstep(-.15,.4,mu)), pow(cl, .85)*.97);
  vec2 wq = vec2(fract((ll.x + 180.)/360.), (ll.y + 90.)/180.); vec3 nb = texture2D(uNightW, wq, 4.5).rgb; float g0 = max(night.r, max(night.g, night.b)), gb = max(nb.r, max(nb.g, nb.b)), g = g0*smoothstep(.015, .16, g0 - gb*.92)*smoothstep(-60., -52., ll.y), nt = 1. - smoothstep(-.14, .05, mu);
  vec3 lights = smoothstep(.17,.40,g)*vec3(1.,.66,.32)*(1. - exp(-pow(max(g - .13,0.),1.3)*6.5))*1.7 + vec3(1.,.93,.8)*smoothstep(.65,1.,g)*1.3;
  c += nt*(lights*(1. - cl*.7) + (mix(alb*.05 + vec3(.003,.007,.017), vec3(.06,.078,.115)*(.8 + rel), cl*.85))*uLand);
  return c;
}
vec3 sunStar(vec2 uv, vec2 sunP){
  float dS = length(uv - sunP), ra = atan(uv.y - sunP.y, uv.x - sunP.x);
  return vec3(1.,.94,.84)*(exp(-dS*dS*2600.)*9. + exp(-dS*16.)*.55 + exp(-dS*3.2)*.07 + pow(abs(cos(ra*3. + .35)), 160.)*exp(-dS*4.2)*.30 + (pow(abs(cos(ra*5.)), 90.)*exp(-dS*2.3)*.42 + exp(-dS*5.)*.16)*uBk)*uSun;
}
vec3 sceneMap(vec2 uv){
  const float RG = 1.5; vec4 ov4 = texture2D(uOvl, gl_FragCoord.xy/uR)*uOvlOn; vec3 ov = ov4.rgb;
  vec2 p = uv/RG, sunP = normalize(vec2(.55,.83))*uSunR*RG; float rr = length(p), e = 1.3*2./(min(uR.y, uR.x/2.39)*uZoom*RG), j = ign(gl_FragCoord.xy);
  vec3 ins, tr, back = vec3(0.), srf = vec3(0.); float k = smoothstep(1. - e, 1. + e, rr);
  if(k > 0.) back = stars(uv*.9)*.55*(1. - uSun*.45) + milky(uv*.6)*.40*(1. - uSun*.4);
  if(k < 1.){ vec2 q = p*min(1., .9995/rr); float r2 = dot(q, q), z = sqrt(1. - r2), s0 = sin(radians(uGeo.y)), c0 = cos(radians(uGeo.y));
    float lat = degrees(asin(clamp(q.y*c0 + z*s0, -1., 1.))), lon = uGeo.x + degrees(atan(q.x, z*c0 - q.y*s0));
    srf = shadeEarth(vec2(lon, lat), vec3(q, z), uSunV, vec3(0.,0.,1.), uCloud, normalize(uSunV.xy + 1e-4)*vec2(.22,.18)*(1. - .55*abs(uSunV.z))); }
  float zz = rr < 1. ? sqrt(1. - rr*rr) : -9.; atmoG(vec3(p, 3.), vec3(0.,0.,-1.), rr < 1. ? 3. - zz : 99., uSunV, j, ins, tr);
  vec3 col = mix(srf, back, k)*tr + ins;
  if(uBk > 0.){                                                          // the sun behind the Earth: thin dawn arc, blue ring of air, faint airglow
    float ang = max(dot(p/max(rr,1e-3), normalize(vec2(.55,.83))), 0.), o = max(rr - 1., 0.)*RG, n = max(1. - rr, 0.)*RG;
    vec3 ring = vec3(.10,.30,.78)*(exp(-o*24.)*k*.75 + exp(-n*16.)*(1. - k)*.34) + vec3(.22,.62,.40)*exp(-pow((rr - 1.011)*RG*150., 2.))*.16;
    ring += vec3(1.,.70,.40)*(exp(-o*55.)*k + exp(-n*46.)*(1. - k)*.8)*pow(ang, 5.)*uSun*1.5 + vec3(.45,.70,1.)*(exp(-o*11.)*k*.50 + exp(-n*9.)*(1. - k)*.12)*pow(ang, 3.)*uSun;
    col += ring*uBk; }
  return (col + sunStar(uv, sunP)*mix(.45, 1., k))*(1. - ov4.a*uOver) + ov*mix(1., 1.25, uOver);
}
/* ---- Meteosat-9, and the real Earth as it sees it ---- */
vec3 sceneSat(vec2 uv){
  vec3 rd = normalize(uv.x*uRt + uv.y*uUp + 2.35*uFw), L = uSunV, EC = vec3(-46., -3.4, 92.); float ER = 33.;
  vec3 back = stars(uv*.75)*.75 + milky(uv*.5 + .2)*.55, oc = (uRo - EC)/ER, ins, tr; float b = dot(oc, rd), disc = b*b - dot(oc,oc) + 1., lim = sqrt(max(dot(oc,oc) - b*b, 0.)), tH = 1e3; vec3 col = back;
  if(disc > 0.){
    tH = -b - sqrt(disc); vec3 n = normalize(oc + rd*tH), ez = normalize(uRo - EC), ex = normalize(cross(vec3(0.,1.,0.), ez)), ey = cross(ez, ex), m = vec3(dot(n,ex), dot(n,ey), dot(n,ez));
    float lat = degrees(asin(clamp(m.y,-1.,1.))), lon = 45.5 + degrees(atan(m.x, m.z));
    vec3 e = shadeEarth(vec2(lon, lat), n, L, -rd, 1., normalize(vec2(dot(L,ex), dot(L,ey)))*vec2(.26,.22));
    float sy = mix(-1.05, 1.05, clamp((uL - 1.)/5.4, 0., 1.)), done = smoothstep(.006,0., m.y - sy)*step(1., uL), ln = abs(fract(m.y*95.) - .5);
    e += vec3(.2,.75,.82)*done*(.006 + .016*smoothstep(.42,.5,ln)) + vec3(.45,.95,1.)*exp(-pow((m.y - sy)*260.,2.))*1.0*step(1.,uL)*step(uL,6.6);
    col = mix(back, e, smoothstep(0., .005, 1. - lim));
  }
  atmoG(oc, rd, tH, L, ign(gl_FragCoord.xy), ins, tr);
  return objOver(col*tr + ins);
}

/* ---- side view: the decision ---- */
vec3 sceneProfile(vec2 uv){
  vec3 col = mix(vec3(.105,.235,.42), vec3(.010,.032,.105), smoothstep(-.75,.75,uv.y));
  col += vec3(.75,.62,.50)*exp(-(uv.y + .95)*4.2)*.34;
  float wisp = fbm(vec2(uv.x*1.2 - uT*.01, uv.y*9. + uv.x*.6)); col += vec3(.8,.9,1.)*smoothstep(.55,.95,wisp)*.045;
  float by = .18 + (fbm3(vec2(uv.x*1.3, uT*.05)) - .5)*.06;
  float bt = .07 + .02*fbm3(vec2(uv.x*2. + 5., uT*.04));
  float band = smoothstep(bt, bt*.4, abs(uv.y - by));
  float vein = fbm(vec2(uv.x*2.6 - uT*.02, uv.y*26.) + fbm(uv*vec2(3.,8.))*.8);
  col = mix(col, vec3(.62,.74,.88), band*(.13 + .30*smoothstep(.30,.80,vein)));
  bool planned = uP < .47;
  float jx = -1.25 + uBeat*.62;
  float yc = planned ? .18 : .18 - .30*smoothstep(-1.1,-.75,uv.x);
  float tr = trail(uv, jx, yc, planned ? 0. : .06, planned ? .035 : .008, 3.);
  col = col*(1. - min(tr,1.)*.3) + vec3(.85,.88,.95)*min(tr,1.6)*.85;
  float jy = planned ? .18 : .18 - .30*smoothstep(-1.1,-.75,jx);
  col += navLights(uv, vec2(jx, jy), uL)*1.2;
  col += texture2D(uOvl, gl_FragCoord.xy/uR).rgb*uOvlOn;
  return col;
}

/* two trails, born behind the engines, lit by the sun */
vec2 trails(vec3 rd){
  float tr = 0., lt = 0.;
  for(int k=0;k<2;k++){
    vec3 A = vec3(6.5, -3.7, k == 0 ? 10.15 : -10.15), w0 = uRo - A, u = vec3(-1.,0.,0.);
    float b = dot(rd, u), dd = dot(rd, w0), ee = dot(u, w0), den = max(1. - b*b, 1e-4), sc = (b*ee - dd)/den, tc = (ee - b*dd)/den;
    if(sc > 1. && tc > 0.){
      vec3 P = w0 + sc*rd - tc*u; float dist = length(P), w = .46 + tc*.0140, side = dot(P/max(dist,1e-3), uSunV);
      vec3 q = vec3(tc*.045 + uL*1.25, P.yz/w*.20 + float(k)*.37); vec4 n = textureLod(uN3, q, 0.); vec3 d = textureLod(uD3, q*3.1 + vec3(uL*.4,0.,0.), 0.).rgb;
      float den2 = clamp(1.12 - dist/w*.72 - (1. - (n.r*.55 + n.g*.45))*.62 - (d.r*.6 + d.g*.4)*.30, 0., 1.);
      float a = smoothstep(0., .42, den2)*smoothstep(15., 44., tc)*min(1.6, 1.5/w + .50)*exp(-tc*(uVar > 1.5 ? .030 : .0020));
      lt = mix(lt, .60 + .40*side, a/(tr + a + 1e-3)); tr = tr + a*(1. - tr);
    }
  }
  return vec2(min(tr, 1.), lt);
}
/* thin ice haze streaming past, between us and the aircraft: it tells the eye how fast this is */
float wisps(vec3 rd){ float s = 0.;
  for(int k=0;k<5;k++){ float d = 26. + 34.*float(k)*(1. + .25*float(k)); vec3 p = uRo + rd*d; vec3 q = vec3(p.x*.0026 + uL*.62, p.y*.016 + float(k)*.31, p.z*.011 + float(k)*.17); float n = textureLod(uN3, q, 0.).g*.65 + textureLod(uN3, q*vec3(2.1,2.6,2.4), 0.).g*.35; s += smoothstep(.60,.84,n); }
  return s*.055; }
vec3 sceneHero(vec2 uv){
  vec3 col = sceneHorizon(uv), rd = rayDir(uv); vec2 tr = trails(rd); float m = dot(rd, uSunV);
  vec3 sunC = uEx*22.*sunT(ALT, uSunV.y), tc = sunC*(mix(hg(m,.60), .0796, .55)*3.5)*tr.y + uAmbT*1.15;
  if(uVar < .5 || uVar > 1.5) col = mix(col, tc, tr.x*.97);
  col = objOver(col);
  if(uVar > .5 && uVar < 1.5) col = mix(col, tc, tr.x*.97);
  if(uVar < 1.5) col = mix(col, tc*.75 + uAmbT*.4, min(wisps(rd), .22));
  return col;
}

void main(){
  vec2 fc = gl_FragCoord.xy;
  float fh = min(uR.y, uR.x/2.39);
  vec2 uv = (fc - .5*uR)/fh*2.;
  uv = uv/uZoom + uCam;
  vec3 col;
#if SC == 21
  { vec3 rd = rayDir(uv), ins, tr; vec2 g = shell(rd.y, 0.); float tm = g.x > 0. && rd.y < 0. ? g.x : shell(rd.y, 80.).y; atmos(rd, tm, ins, tr); gl_FragColor = vec4(ins, 1.); return; }
#endif
#if SC == 20
  { vec2 fc3 = floor(fc)*3. + uSub + .5; uv = ((fc3 - .5*uR)/(min(uR.y, uR.x/2.39))*2.)/uZoom + uCam;
    gl_FragColor = cloudSea(rayDir(uv), fract(ign(fc) + fract(uT*23.7)), fc3/uR); return; }
#endif
#if SC == 22
  { vec2 low = uR/3., lu = (fc - uSub + 1.)/3., cell = floor((fc - .5)/3.), sub = floor(fc - .5) - cell*3.;
    ivec2 ci = ivec2(cell); ivec2 mx = ivec2(low) - 1; vec4 mn = vec4(1e3), mxv = vec4(-1e3), bl = texture(uCl, lu/low);
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec4 s = texelFetch(uCl, clamp(ci + ivec2(x,y), ivec2(0), mx), 0); mn = min(mn, s); mxv = max(mxv, s); }
    bool hit = all(lessThan(abs(sub - uSub), vec2(.5))); vec4 now = hit ? texelFetch(uCl, ci, 0) : bl;
    if(uHist < .5){ gl_FragColor = now; return; }
    vec3 rd = rayDir(uv); vec2 sh = shell(rd.y, 2.6); float t = sh.x > 0. ? sh.x : 200.; t = min(t, 400.);
    vec2 mv1 = moveXZ(), mv0 = moveAt(uPT); vec3 d = vec3(rd.x*t + mv1.x - mv0.x, altAt(rd.y, t) - ALT - t*t*(1. - rd.y*rd.y)/(2.*RE), rd.z*t + mv1.y - mv0.y);
    vec2 pu = uHero > .5 ? vec2(dot(d, uPRt), dot(d, uPUp))/dot(d, uPFw)*2.35 : vec2(d.x/d.z*1.6, (d.y/d.z + .0587)*1.6 - .32);
    vec2 pf = ((pu - uPCam.xy)*uPCam.z*.5*min(uR.y, uR.x/2.39) + .5*uR)/uR;
    if(any(lessThan(pf, vec2(.001))) || any(greaterThan(pf, vec2(.999)))){ gl_FragColor = now; return; }
    vec4 hs = texture2D(uPrev, pf), pad = (mxv - mn)*.30 + .004; hs = clamp(hs, mn - pad, mxv + pad);
    gl_FragColor = hit ? mix(now, hs, .74) : hs; return; }
#endif
#if SC == 3
  col = sceneSpread(uv);
#elif SC == 4
  col = sceneSmoke(uv);
#elif SC == 7
  col = sceneMap(uv);
#elif SC == 8
  col = sceneProfile(uv);
#elif SC == 11
  col = sceneHero(uv);
#elif SC == 12
  col = sceneSat(uv);
#else
  col = sceneHorizon(uv);
#endif
  col = mix(col, texture2D(uPrev, fc/uR).rgb, uHist);                 // frame blending: smooth grain, film motion blur
  gl_FragColor = vec4(clamp(col, 0., 8.), 1.);
}`;

const BRIGHT_FRAG = `
precision highp float; uniform sampler2D uTex; uniform vec2 uR, uPx; uniform float uTh;
void main(){ vec2 uv = gl_FragCoord.xy/uR; vec3 s = vec3(0.);
  for(int y=0;y<4;y++) for(int x=0;x<4;x++){ vec3 c = min(texture2D(uTex, uv + (vec2(float(x), float(y)) - 1.5)*uPx).rgb, vec3(6.)); s += c; }
  s /= 16.; float l = max(s.r, max(s.g, s.b)); gl_FragColor = vec4(s*smoothstep(uTh, uTh + .55, l), 1.); }`;
const BLUR_FRAG = `
precision highp float; uniform sampler2D uTex; uniform vec2 uR, uDir;
void main(){ vec2 uv = gl_FragCoord.xy/uR; vec3 s = texture2D(uTex, uv).rgb*.1964825;
  s += (texture2D(uTex, uv + uDir*1.4117647).rgb + texture2D(uTex, uv - uDir*1.4117647).rgb)*.2969069;
  s += (texture2D(uTex, uv + uDir*3.2941176).rgb + texture2D(uTex, uv - uDir*3.2941176).rgb)*.0944703;
  s += (texture2D(uTex, uv + uDir*5.1764706).rgb + texture2D(uTex, uv - uDir*5.1764706).rgb)*.0103814;
  gl_FragColor = vec4(s, 1.); }`;
/* post: edge smoothing, clean bloom, god rays, grade, letterbox */
const POST_FRAG = `
precision highp float;
uniform sampler2D uScn, uB1, uB2; uniform vec2 uR, uS; uniform float uT, uAb, uFade, uFlash, uVhs, uWarm, uAsp;
uniform vec2 uSunScr; uniform float uRays, uDl;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
vec3 T(vec2 u){ return texture2D(uScn, u).rgb; }
float lum(vec3 c){ c = c/(1. + c); return dot(c, vec3(.299,.587,.114)); }
vec3 fxaa(vec2 uv){                                                       // edge smoothing
  vec2 px = 1./uS; vec3 m = T(uv);
  float lM = lum(m), a = lum(T(uv + vec2(-1.,-1.)*px)), b = lum(T(uv + vec2(1.,-1.)*px)), c = lum(T(uv + vec2(-1.,1.)*px)), d = lum(T(uv + px));
  float mn = min(lM, min(min(a,b), min(c,d))), mx = max(lM, max(max(a,b), max(c,d)));
  if(mx - mn < max(.018, mx*.09)) return m;
  vec2 dir = vec2(-((a + b) - (c + d)), (a + c) - (b + d));
  float rm = 1./(min(abs(dir.x), abs(dir.y)) + max((a+b+c+d)*.03125, .0078));
  dir = clamp(dir*rm, -8., 8.)*px;
  vec3 A = .5*(T(uv - dir/6.) + T(uv + dir/6.)), Bv = A*.5 + .25*(T(uv - dir*.5) + T(uv + dir*.5));
  float lB = lum(Bv); return (lB < mn || lB > mx) ? A : Bv;
}
void main(){
  vec2 fc = gl_FragCoord.xy, uv = fc/uR;
  float fh = min(uR.y, uR.x/uAsp), y0 = (uR.y - fh)*.5;
  if(fc.y < y0 || fc.y > uR.y - y0){ gl_FragColor = vec4(0.,0.,0.,1.); return; }
  vec2 c = uv - .5, suv = uv;
  if(uVhs > 0.){
    float vs = max(1., uR.x/2240.), line = floor(fc.y/(3.*vs));
    suv.x += (h21(vec2(line, floor(uT*30.))) - .5)*.006*uVhs + step(.965, fract(uv.y*1.3 - uT*1.1))*.03*uVhs;
  }
  vec3 col = fxaa(suv);
  float ab = (uAb + uVhs*4.)/uR.x*(.4 + length(c)*1.6);
  if(uAb + uVhs > .25) col = vec3(T(suv + c*ab*2.).r, col.g, T(suv - c*ab*2.).b);
  vec2 sp = 1./uS; vec3 av = .25*(T(suv + vec2(sp.x,0.)) + T(suv - vec2(sp.x,0.)) + T(suv + vec2(0.,sp.y)) + T(suv - vec2(0.,sp.y)));
  col = max(col + clamp(col - av, -.12, .12)*.22, 0.);                     // a touch of crispness
  vec3 b1 = texture2D(uB1, suv).rgb, b2 = texture2D(uB2, suv).rgb;
  col += (b1*.30 + b2*vec3(.95,.98,1.12)*.42)*mix(1., .50, uDl);
  if(uRays > 0.){
    vec3 gr = vec3(0.); vec2 dlt = (uSunScr - suv)*.6; float j = ign(fc);
    for(int i=0;i<28;i++){ float fi = (float(i) + j)/28.; gr += texture2D(uB1, suv + dlt*fi).rgb*(1. - fi); }
    col += gr/28.*vec3(1.,.87,.70)*uRays*.85;
  }
  col *= mix(1.22, 1.06, uDl);
  col = (col*(2.51*col + .03))/(col*(2.43*col + .59) + .14);
  float l = dot(col, vec3(.299,.587,.114));
  col = mix(col, col*vec3(.90,1.,1.10), (1. - l)*.45*(1. - .6*uDl));
  col = mix(col, col*vec3(1.07,1.,.92), l*.35*(.5 + uWarm*.5));
  col = mix(col, vec3(l), .20*smoothstep(.05,.45,col.b - col.r)); float fy = (fc.y - y0)/fh - .5;
  col *= mix(mix(.62, .86, uDl), 1., smoothstep(.88, .25, length(vec2(c.x*1.02, fy*.85))));
  if(uVhs > 0.){ col *= .9 + .1*sin(fc.y/max(1., uR.x/2240.)*2.1); col += (h21(vec2(fc.y, uT)) - .5)*.05*uVhs; }
  col = mix(col, vec3(1.), clamp(uFlash, 0., 1.));
  col *= clamp(uFade, 0., 1.);
  col += (h21(fc + fract(uT*7.3)*91.) - .5)*.011;                           // just enough to stop banding
  gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
}`;
/* =====================================================================
   WEBGL PLUMBING
   ===================================================================== */
const cv = $('gl');
let gl = null;
try { gl = cv.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false }); } catch (e) { gl = null; }
function fail(msg) {
  $('fail').style.display = 'flex'; $('gate').style.display = 'none';
  if (msg) console.error(msg);
  running = false;
}
let running = false;
if (!gl) fail('WebGL unavailable');

function compile(type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function program(fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; precision highp sampler3D;\nout vec4 fragC;\n#define gl_FragColor fragC\n#define texture2D texture\n' + fs));
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name); }
  return { p, u };
}
function makeTex(filter) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

let SCENE = null, POST = null, BRIGHT = null, BLUR = null, EARTH = {}, RT = {}, ovlTex = null, HALF = null;
let CW = 2, CH = 2, SW = 2, SH = 2, QUALITY = 1;
const ovl = document.createElement('canvas'), og = ovl.getContext('2d');

/* ---------- embedded assets ---------- */
function bytes(id) { if (window.__A) { const u = __A[id]; delete __A[id]; return u; } const s = atob($('a-' + id).textContent.trim()), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); $('a-' + id).remove(); return u; }
const blobURL = (id, type) => URL.createObjectURL(new Blob([bytes(id)], { type }));
function loadEarth() {
  buildNoise();
  for (const n of ['night', 'dayw', 'nightw', 'dayf', 'nightf', 'cloudw', 'cloudf', 'cloudh', 'dayh', 'wx', 'ground']) {
    const t = makeTex(gl.LINEAR); EARTH[n] = t;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    const im = new Image();
    im.onload = () => {
      gl.activeTexture(gl.TEXTURE0 + 7); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.generateMipmap(gl.TEXTURE_2D); if (n === 'wx' || n === 'ground') { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT); } gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const ax = gl.getExtension('EXT_texture_filter_anisotropic'); if (ax) gl.texParameterf(gl.TEXTURE_2D, ax.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    };
    im.src = blobURL(n, 'image/jpeg');
  }
}
let NOISE = null;
function buildNoise() {                                                // .y = noise, .x = the same noise one layer up (so one fetch gives two slices)
  const n = 256, d = new Uint8Array(n * n * 4), v = new Uint8Array(n * n); let s = 20260101;
  for (let i = 0; i < n * n; i++) { s = (s * 1664525 + 1013904223) >>> 0; v[i] = s >>> 24; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4; d[k + 1] = v[y * n + x]; d[k] = v[((y + 17) & 255) * n + ((x + 37) & 255)]; d[k + 3] = 255; }
  gl.activeTexture(gl.TEXTURE8); NOISE = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, NOISE); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
}
function bindEarth(u) {
  bindAir(u);
  if (u.uNoise) { gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, NOISE); gl.uniform1i(u.uNoise, 8); }
  [['cloudw', 'uCloudW', 3], ['cloudf', 'uCloudF', 10], ['night', 'uNight', 4], ['dayw', 'uDayW', 5], ['nightw', 'uNightW', 6], ['nightf', 'uNightF', 0], ['dayf', 'uDayF', 7], ['cloudh', 'uCloudH', 12], ['dayh', 'uDayH', 13]].forEach(([n, un, k]) => {
    gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, EARTH[n]); gl.uniform1i(u[un], k); });
}
let GEO = [80, -12];

let FB = [null, null], FT = [null, null], cur = 0, histCut = 0;   // ping-pong scene buffers for frame blending
function mkRT(w, h) {
  const tex = makeTex(gl.LINEAR), fb = gl.createFramebuffer();
  const tryT = type => { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, type === gl.HALF_FLOAT ? gl.RGBA16F : gl.RGBA, w, h, 0, gl.RGBA, type, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; };
  if (!(HALF && tryT(HALF.HALF_FLOAT_OES))) tryT(gl.UNSIGNED_BYTE);
  return { tex, fb, w, h };
}
function pass(prog, src, dst, set) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h); gl.useProgram(prog.p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform1i(prog.u.uTex, 0); gl.uniform2f(prog.u.uR, dst.w, dst.h); set(prog.u);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
}
function buildTargets() {
  gl.activeTexture(gl.TEXTURE0);
  for (const k in RT) { gl.deleteFramebuffer(RT[k].fb); gl.deleteTexture(RT[k].tex); }
  const q = (n, m) => Math.max(4, Math.ceil(n / m));
  for (const c of CLD) { gl.deleteFramebuffer(c.fb); gl.deleteTexture(c.tex); }
  const cw = 3 * Math.round(Math.min(window.HQ ? 3840 : 1590, SW) / 3), chh = 3 * Math.max(4, Math.round(cw * SH / SW / 3)); if (LOW) { gl.deleteFramebuffer(LOW.fb); gl.deleteTexture(LOW.tex); } LOW = mkRT(cw / 3, chh / 3);
  CLD = [mkRT(cw, chh), mkRT(cw, chh)]; if (SKY) { gl.deleteFramebuffer(SKY.fb); gl.deleteTexture(SKY.tex); } SKY = mkRT(q(SW, 5), q(SH, 5));
  for (const c of CLD) { gl.bindFramebuffer(gl.FRAMEBUFFER, c.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
  const hs = Math.max(1, SW / 2240); RT = { a: mkRT(q(SW, 4 * hs), q(SH, 4 * hs)), b: mkRT(q(SW, 4 * hs), q(SH, 4 * hs)), c: mkRT(q(SW, 16 * hs), q(SH, 16 * hs)), d: mkRT(q(SW, 16 * hs), q(SH, 16 * hs)) };
  for (let k = 0; k < 2; k++) {
    if (FB[k]) { gl.deleteFramebuffer(FB[k]); gl.deleteTexture(FT[k]); FB[k] = null; FT[k] = null; }
    const tryType = type => {
      const tex = makeTex(gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, type === gl.HALF_FLOAT ? gl.RGBA16F : gl.RGBA, SW, SH, 0, gl.RGBA, type, null);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.deleteFramebuffer(fb); gl.deleteTexture(tex); return false; }
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      FB[k] = fb; FT[k] = tex; return true;
    };
    if (!(HALF && tryType(HALF.HALF_FLOAT_OES))) tryType(gl.UNSIGNED_BYTE);   // HDR when the GPU allows
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  ovl.width = SW; ovl.height = SH; histCut = 2;
}
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, window.HQ ? 4 : 2, (window.HQ ? 3840 : 2240) / Math.max(1, innerWidth));
  CW = Math.max(320, (innerWidth * dpr) | 0); CH = Math.max(180, (innerHeight * dpr) | 0);
  cv.width = CW; cv.height = CH;
  SW = Math.max(160, (CW * QUALITY) | 0); SH = Math.max(90, (CH * QUALITY) | 0);
  const fhCss = Math.min(innerHeight, innerWidth / (typeof ASP === 'number' ? ASP : 2.39));
  document.documentElement.style.setProperty('--bar', ((innerHeight - fhCss) / 2).toFixed(1) + 'px');
  if (gl && SCENE) buildTargets();
}


/* ---------- 3D noise for the clouds (drawn on the GPU, slice by slice) ---------- */
const NOISE3_FRAG = `
precision highp float; uniform float uZ, uN, uMode;
vec3 h33(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx)*p.zyx); }
float worley(vec3 p, float f){ p *= f; vec3 i = floor(p), q = fract(p); float d = 1e3; for(int z=-1;z<=1;z++) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec3 o = vec3(float(x),float(y),float(z)), c = mod(i + o, f), r = o + h33(c + 11.) - q; d = min(d, dot(r, r)); } return 1. - clamp(sqrt(d), 0., 1.); }
float gr(vec3 i, vec3 f, float per){ vec3 c = mod(i, per), g = h33(c + 3.7)*2. - 1.; return dot(normalize(g + 1e-4), f); }
float perlin(vec3 p, float f){ p *= f; vec3 i = floor(p), q = fract(p), u = q*q*q*(q*(q*6. - 15.) + 10.); float n = 0.;
  float a = mix(mix(mix(gr(i,q,f), gr(i+vec3(1,0,0),q-vec3(1,0,0),f),u.x), mix(gr(i+vec3(0,1,0),q-vec3(0,1,0),f), gr(i+vec3(1,1,0),q-vec3(1,1,0),f),u.x),u.y),
                mix(mix(gr(i+vec3(0,0,1),q-vec3(0,0,1),f), gr(i+vec3(1,0,1),q-vec3(1,0,1),f),u.x), mix(gr(i+vec3(0,1,1),q-vec3(0,1,1),f), gr(i+vec3(1,1,1),q-vec3(1,1,1),f),u.x),u.y),u.z); return a; }
float wf(vec3 p, float f){ return worley(p,f)*.625 + worley(p,f*2.)*.25 + worley(p,f*4.)*.125; }
void main(){ vec3 p = vec3(gl_FragCoord.xy/uN, uZ);
  if(uMode < .5){ float a = 1., s = 0., f = 4.; for(int i=0;i<6;i++){ s += a*perlin(p, f); f *= 2.; a *= .55; } float pf = clamp(s*.78 + .5, 0., 1.); pf = abs(pf*2. - 1.)*.35 + pf*.65;
    float w = wf(p, 4.); float pw = mix(1., pf, .5); pw = clamp((pf - (w - 1.))/(2. - w)*1.0, 0., 1.); pw = clamp(w + (pf)*(1. - w)*.85, 0., 1.);
    gl_FragColor = vec4(pw, wf(p, 8.), wf(p, 16.), worley(p, 32.)*.6 + worley(p, 24.)*.4); }
  else gl_FragColor = vec4(wf(p, 4.), wf(p, 8.), wf(p, 12.), 1.); }`;
let N3 = null, D3 = null;
function bake3D(n, mode) {
  const P = program(NOISE3_FRAG), t = gl.createTexture(), fb = gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_3D, t); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, n, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, n, n); gl.useProgram(P.p); gl.uniform1f(P.u.uN, n); gl.uniform1f(P.u.uMode, mode);
  for (let z = 0; z < n; z++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, z); gl.uniform1f(P.u.uZ, (z + .5) / n); gl.drawArrays(gl.TRIANGLES, 0, 6); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb);
  gl.generateMipmap(gl.TEXTURE_3D); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, a, b);
  return t;
}
function bindAir(u) {
  const b = (n, un, target, t) => { if (u[un] && t) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(target, t); gl.uniform1i(u[un], n); } };
  b(14, 'uN3', gl.TEXTURE_3D, N3); b(15, 'uD3', gl.TEXTURE_3D, D3); b(16, 'uWx', gl.TEXTURE_2D, EARTH.wx); b(17, 'uGround', gl.TEXTURE_2D, EARTH.ground); if (SKY) b(18, 'uSky', gl.TEXTURE_2D, SKY.tex);
  b(8, 'uNoise', gl.TEXTURE_2D, NOISE);
}
let SKY = null;
/* the same air, on the CPU, for the light that fills the shadows */
const AIR = { BR: [.0058, .0135, .0331], BM: .0062, chap: mu => { mu = Math.max(mu, -.03); const dg = Math.acos(Math.max(-1, Math.min(1, mu))) * 180 / Math.PI; return 1 / Math.max(mu + .15 * Math.pow(Math.max(93.885 - dg, .35), -1.253), .024); } };
function sunTr(h, mu) { const c = AIR.chap(mu), dip = Math.sqrt(2 * h / 6371), k = smooth(-dip - .012, -dip + .012, mu), o = [.00065, .00188, .00009]; return AIR.BR.map((b, i) => Math.exp(-(b * 8 * Math.exp(-h / 8) + AIR.BM * 1.32 * Math.exp(-h / 1.2) + o[i] * 14) * c) * k); }
function skyRad(rd, L, alt) {
  const y = rd[1], R = 6371 + alt, bq = R * y, c = (alt - 80) * (2 * 6371 + alt + 80), tm = -bq + Math.sqrt(Math.max(bq * bq - c, 0)), od = [0, 0, 0], sR = [0, 0, 0], sA = [0, 0, 0];
  for (let i = 0; i < 24; i++) { const t0 = tm * (i / 24) ** 2, t1 = tm * ((i + 1) / 24) ** 2, dt = t1 - t0, t = (t0 + t1) / 2, h = Math.max(alt + t * y + t * t * (1 - y * y) / 12742, 0), dR = Math.exp(-h / 8) * dt, dM = Math.exp(-h / 1.2) * dt, up = V.n([rd[0] * t, 6371, rd[2] * t]), S = sunTr(h, V.d(up, L));
    for (let k = 0; k < 3; k++) { const o = AIR.BR[k] * dR + AIR.BM * 1.1 * dM, T = Math.exp(-(od[k] + .5 * o)); od[k] += o; sR[k] += T * S[k] * dR; sA[k] += T * dR; } }
  const m = V.d(rd, L), pR = .0596831 * (1 + m * m), ms = .062 * smooth(-.1, .35, L[1]), q = [.85, .97, 1.15]; return [0, 1, 2].map(k => 22 * (sR[k] * AIR.BR[k] * pR + sA[k] * (AIR.BR[k] * .7 + .00375) * ms * q[k]));
}
const AMB = {};
function ambient(L) {
  const key = L.map(v => v.toFixed(3)).join(); if (AMB[key]) return AMB[key];
  const dirs = [[0, 1, 0]]; for (const el of [12, 32, 58]) for (let a = 0; a < 360; a += 60) dirs.push([Math.cos(rad(el)) * Math.cos(rad(a)), Math.sin(rad(el)), Math.cos(rad(el)) * Math.sin(rad(a))]);
  const T = [0, 0, 0]; dirs.forEach(d => skyRad(d, L, 3.5).forEach((v, k) => T[k] += v / dirs.length)); const s = sunTr(1, L[1]);
  return AMB[key] = { T, B: T.map((v, k) => v * .55 + s[k] * Math.max(L[1], 0) * [.22, .30, .38][k]) };
}

const PROGS = {}; let EXT_D = false;
function sceneProg(n) {
  if (!PROGS[n]) PROGS[n] = program('#define SC ' + n + '\n' + SCENE_FRAG);
  return PROGS[n];
}
const WARM = [7, 21, 20, 22, 0, 3, 4, 8, 11, 12];
let LOW = null, cloudK = 0, cloudPrev = null, warmK = 0, CLD = [], cc = 0;
function warmUp() {                                                  // behind the opening card: compile and draw each scene once
  if (warmK === 0 && !M3) { initModels(); return; }
  if (warmK >= WARM.length) return;
  const P = sceneProg(WARM[warmK++]), k = cur; if (warmK > 4) warmModel(warmK - 2);
  gl.bindFramebuffer(gl.FRAMEBUFFER, FB[k]); gl.viewport(0, 0, 8, 8); gl.useProgram(P.p); bindEarth(P.u);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, FT[1 - k]); gl.uniform1i(P.u.uPrev, 2);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ovlTex); gl.uniform1i(P.u.uOvl, 1);
  gl.uniform2f(P.u.uR, 8, 8); gl.uniform1f(P.u.uZoom, 1); gl.drawArrays(gl.TRIANGLES, 0, 6);
}
function initGL() {
  if (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')) HALF = { HALF_FLOAT_OES: gl.HALF_FLOAT };
  BRIGHT = program(BRIGHT_FRAG); BLUR = program(BLUR_FRAG);
  EXT_D = !!gl.getExtension('OES_standard_derivatives');
  SCENE = sceneProg(0);
  POST = program(POST_FRAG);
  const buf = gl.createBuffer(); gl.bindBuffer(gl. ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  loadEarth(); N3 = bake3D(128, 0); D3 = bake3D(48, 1);
  ovlTex = makeTex(gl.LINEAR);
  resize(); buildTargets();
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('WebGL context lost'); });
}
addEventListener('resize', () => { if (gl && SCENE) resize(); });

/* =====================================================================
   OVERLAY GRAPHICS (drawn in 2D, composited inside the shader)
   ===================================================================== */
let CAMV = { z: 1, x: 0, y: 0 };
function uvToPx(ux, uy) {
  const fh = Math.min(SH, SW / 2.39);
  return [SW / 2 + (ux - CAMV.x) * CAMV.z * fh / 2, SH / 2 - (uy - CAMV.y) * CAMV.z * fh / 2];
}
const ofs = () => Math.min(SH, SW / 2.39) / 620;          // overlay scale
function mono(txt, x, y, size, col, align = 'left') {
  og.font = `500 ${(size * ofs()).toFixed(1)}px Menlo, "SF Mono", monospace`;
  og.textAlign = align; og.textBaseline = 'middle'; og.fillStyle = col; og.fillText(txt, x, y);
}
/* ---------- 1 January 2026: 1,909 real commercial flights (ADS-B Exchange) ---------- */
let FL = null;
function buildFlights() {
  const raw = JSON.parse($('a-flights').textContent); $('a-flights').remove();
  const D = Math.PI / 180; let n = 0; for (const f of raw) n += (f.length - 1) / 3;
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), M = new Float32Array(n), st = new Int32Array(raw.length + 1), fg = new Uint8Array(raw.length);
  let k = 0;
  raw.forEach((f, i) => { st[i] = k; fg[i] = f[0];
    for (let j = 1; j < f.length; j += 3, k++) { const lo = f[j] / 100 * D, la = f[j + 1] / 100 * D; X[k] = Math.cos(la) * Math.sin(lo); Y[k] = Math.sin(la); Z[k] = Math.cos(la) * Math.cos(lo); M[k] = f[j + 2]; } });
  st[raw.length] = k;
  FL = { X, Y, Z, M, st, fg, n: raw.length, P: new Float32Array(n * 2) };
}
function drawDay(b, d) {
  og.clearRect(0, 0, SW, SH);
  if (!FL) return;
  const S = ofs(), T = sunClock = 1440 * ease(clamp((b - .3) / (d - 4.2))), D = Math.PI / 180, l0 = GEO[0] * D, p0 = GEO[1] * D;
  const cl = Math.cos(l0), sl = Math.sin(l0), cp = Math.cos(p0), sp = Math.sin(p0), fh = Math.min(SH, SW / 2.39) / 2 * CAMV.z;
  const { X, Y, Z, M, P, st, fg } = FL;
  for (let k = 0; k < X.length; k++) {
    const x = X[k] * cl - Z[k] * sl, z1 = Z[k] * cl + X[k] * sl, y = cp * Y[k] - sp * z1;
    P[2 * k] = SW / 2 + (x * 1.5 - CAMV.x) * fh; P[2 * k + 1] = SH / 2 - (y * 1.5 - CAMV.y) * fh;
  }
  const show = smooth(5.8, 7.2, b);                                   // then the flagged ones take over
  const R = [new Path2D(), new Path2D()], F = [new Path2D(), new Path2D()]; const heads = []; let flown = 0, flag = 0;
  for (let i = 0; i < FL.n; i++) {
    const a = st[i], e = st[i + 1]; if (M[a] > T) continue;
    flown++; if (fg[i]) flag++;
    const c = fg[i]; let hx = P[2 * a], hy = P[2 * a + 1], rOpen = false, fOpen = false;
    for (let k = a + 1; k < e; k++) {
      let x1 = P[2 * k], y1 = P[2 * k + 1], m1 = M[k], done = false;
      if (m1 > T) { const u = (T - M[k - 1]) / Math.max(1e-3, m1 - M[k - 1]); x1 = P[2 * k - 2] + (x1 - P[2 * k - 2]) * u; y1 = P[2 * k - 1] + (y1 - P[2 * k - 1]) * u; m1 = T; done = true; }
      if (!rOpen) { R[c].moveTo(P[2 * k - 2], P[2 * k - 1]); rOpen = true; } R[c].lineTo(x1, y1);
      if (m1 > T - 55) { if (!fOpen) { F[c].moveTo(P[2 * k - 2], P[2 * k - 1]); fOpen = true; } F[c].lineTo(x1, y1); }
      hx = x1; hy = y1; if (done) { heads.push(hx, hy, c); break; }
    }
  }
  og.save(); og.globalCompositeOperation = 'lighter'; og.lineCap = 'round'; og.lineJoin = 'round';
  const base = smooth(.2, 1, b);
  og.lineWidth = .8 * S; og.strokeStyle = `rgba(150,190,255,${(.15 - .07 * show) * base})`; og.stroke(R[0]);
  og.strokeStyle = show > 0 ? `rgba(255,${143 + 47 * (1 - show) | 0},${67 + 188 * (1 - show) | 0},${(.15 + .34 * show) * base})` : `rgba(150,190,255,${.15 * base})`; og.lineWidth = (.8 + .7 * show) * S; og.stroke(R[1]);
  og.lineWidth = 1.5 * S; og.strokeStyle = `rgba(222,234,255,${.5 * base})`; og.stroke(F[0]);
  og.strokeStyle = show > 0 ? `rgba(255,150,70,${.5 + .3 * show})` : `rgba(222,234,255,${.5 * base})`; og.stroke(F[1]);
  og.fillStyle = `rgba(255,255,255,${.95 * base})`;
  for (let j = 0; j < heads.length; j += 3) og.fillRect(heads[j] - 1.1 * S, heads[j + 1] - 1.1 * S, 2.2 * S, 2.2 * S);
  og.restore();
  const two = v => String(Math.floor(v)).padStart(2, '0'), tm = Math.min(1439, T);
  $('ckT').textContent = two(tm / 60) + ':' + two(tm % 60);
  $('ckN').textContent = flown.toLocaleString('en-US');
}
/* ---------- our own test: every dot is one minute of flight, scattered, and never behind the words ---------- */
let VA = null, VB = null, VC = null, vKey = '';
const hsh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/* where the words of a card will sit, line by line */
function wordBoxes(key) {
  const D = STAT_CARDS[key], st = $('stat').cloneNode(true), q = i => st.querySelector('#' + i); st.style.cssText = 'display:flex;visibility:hidden;opacity:1;animation:none;transition:none';
  q('stK').textContent = D.k; q('stN').textContent = D.n(D.to); q('stU').textContent = D.u; q('stL').textContent = D.l; q('stS').textContent = D.s; document.body.appendChild(st);
  const out = []; SIDS.forEach(i => { const r = document.createRange(); r.selectNodeContents(q(i)); for (const b of r.getClientRects()) if (b.width > 2) { const p = i === 'stN' ? .16 : 0; out.push([b.left, b.top + b.height * p, b.right, b.bottom - b.height * p]); } });
  st.remove(); return out;
}
function buildVerdict() {
  const key = SW + 'x' + SH + 'x' + innerWidth; if (vKey === key) return; vKey = key;
  const mk = () => { const c = document.createElement('canvas'); c.width = SW; c.height = SH; return c; };
  VA = mk(); VB = mk(); VC = mk();
  const a = VA.getContext('2d'), b = VB.getContext('2d'), c = VC.getContext('2d'), N = 10076, SEEN = 1564, k = SW / innerWidth, H = Math.min(SH, SW / 1.78), y0 = (SH - H) / 2;
  const W1 = wordBoxes('v1'), W2 = wordBoxes('v2'), W3 = wordBoxes('v3');
  let sd = 71; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const gap = (x, y, W) => { let d = 1e9; for (const r of W) { const dx = Math.max(r[0] * k - x, 0, x - r[2] * k), dy = Math.max(r[1] * k - y, 0, y - r[3] * k); d = Math.min(d, Math.hypot(dx, dy)); } return d / k; };   // distance to the nearest word
  const free = (x, y, W, m, soft) => { const d = gap(x, y, W); return d < m ? 0 : clamp((d - m) / soft); };
  const dot = (g, x, y, z, col, big) => { const r = (.42 + z * z * z * 1.75) * k * big; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
  /* streaks like real traffic: some sky is busy, some is empty, with no pattern around the words */
  const clump = (x, y) => { const u = x / SW * 7, v = y / H * 4.2; const f = .5 + .5 * Math.sin(u * 1.7 + Math.sin(v * 2.1 + 1.3) * 1.9 + Math.sin(u * .6 - v) * 2.2), h = .5 + .5 * Math.sin(v * 3.3 - u * 1.1 + Math.sin(u * 1.9) * 1.6); return .16 + .84 * Math.pow(f * .55 + h * .45, 1.6); };
  for (let n = 0; n < N;) { const x = rnd() * SW, y = y0 + rnd() * H; if (rnd() > clump(x, y) * (.02 + .98 * free(x, y, W1, 16, 150)) || gap(x, y, W1) < 16) continue; const z = rnd(); dot(a, x, y, z, `rgba(255,${176 + z * 45 | 0},${118 + z * 70 | 0},${(.16 + .62 * z).toFixed(2)})`, .86); n++; }
  for (let n = 0; n < SEEN;) { const x = rnd() * SW, y = y0 + rnd() * H; if (gap(x, y, W2) < 18 || rnd() > .25 + .75 * free(x, y, W2, 18, 90)) continue; const z = rnd(); dot(gap(x, y, W3) < 18 ? c : b, x, y, z, `rgba(150,232,255,${(.40 + .55 * z).toFixed(2)})`, 1.2); n++; }
}
function drawVerdict(b) {
  buildVerdict(); og.clearRect(0, 0, SW, SH);
  const open = ease(clamp((b - .2) / 2.6)), k2 = smooth(4.0, 6, b), k3 = smooth(7.6, 9, b), k3f = smooth(7.0, 7.6, b), k4 = smooth(12.2, 13.4, b);
  og.globalAlpha = open * (1 - smooth(3.5, 4.0, b)) * (1 - k4); og.drawImage(VA, 0, 0);
  og.globalAlpha = k2 * (1 - .45 * k3) * (1 - k4); og.drawImage(VB, 0, 0);
  og.globalAlpha = k2 * (1 - k3f); og.drawImage(VC, 0, 0); og.globalAlpha = 1;
}
/* ---------- points on the globe, and the act about the world around us ---------- */
function globe(lo, la, up = 1) { const D = Math.PI / 180, cl = Math.cos(GEO[0] * D), sl = Math.sin(GEO[0] * D), cp = Math.cos(GEO[1] * D), sp = Math.sin(GEO[1] * D), X = Math.cos(la * D) * Math.sin(lo * D) * up, Y = Math.sin(la * D) * up, Z = Math.cos(la * D) * Math.cos(lo * D) * up;
  const x = X * cl - Z * sl, z1 = Z * cl + X * sl, y = cp * Y - sp * z1, z = sp * Y + cp * z1, fh = Math.min(SH, SW / 2.39) / 2 * CAMV.z; return [SW / 2 + (x * 1.5 - CAMV.x) * fh, SH / 2 - (y * 1.5 - CAMV.y) * fh, z]; }
function lattice(lo0, lo1, la0, la1, step, inside, t, col, S) {
  for (let la = la0; la <= la1; la += step) for (let lo = lo0; lo <= lo1; lo += step / Math.max(.5, Math.cos(la * Math.PI / 180))) { if (inside && !inside(lo, la)) continue; const [x, y, z] = globe(lo, la, 1.002); if (z < .12) continue;
    const a = smooth(0, .5, t - hsh(lo, la) * 1.1) * smooth(.12, .4, z) * (.62 + .38 * Math.sin(t * 2.4 + lo * .21 + la * .17)); if (a < .02) continue; og.fillStyle = `rgba(${col},${(a * .95).toFixed(3)})`; og.beginPath(); og.arc(x, y, 1.45 * S, 0, 7); og.fill(); } }
function tag(txt, lo, la, a, col) { const [x, y, z] = globe(lo, la, 1.0); if (z < .2 || a <= 0) return; const S = ofs(); og.globalAlpha = a * smooth(.2, .45, z); og.shadowColor = 'rgba(0,8,20,.95)'; og.shadowBlur = 9 * S; { og.font = `500 ${(12 * S).toFixed(1)}px Menlo, "SF Mono", monospace`; const w = og.measureText(txt).width / 2 + 9 * S; og.fillStyle = 'rgba(2,9,22,.84)'; og.beginPath(); og.roundRect(x - w, y - 11 * S, 2 * w, 22 * S, 11 * S); og.fill(); } og.shadowBlur = 0; for (let k = 0; k < 1; k++) mono(txt, x, y, 12, col, 'center'); og.shadowBlur = 0; og.globalAlpha = 1; }
const US = (lo, la) => la > 29 + Math.max(0, -lo - 112) * .25 - (lo < -95 && lo > -100 ? 2 : 0) && la < 49 && !(lo > -81 && la < 33) && !(lo > -74 && la < 43) && !(lo > -80 && la > 46), EU = (lo, la) => (lo > -10 && lo < 3 && la > 36.5 && la < 43.5) || (lo > -5 && lo < 25 && la > 43.5 && la < 55 && !(lo < 0 && la < 50 && la > 48.5)) || (lo > 8 && lo < 18 && la > 38 && la < 46 && Math.abs(lo - 18 + (la - 38) * 1.15) < 3.5) || (lo > 6 && lo < 24 && la >= 55 && la < 62 && !(lo > 18 && la < 59));
function drawRivals(b) {
  og.clearRect(0, 0, SW, SH); const S = ofs(), t = b - .5;
  lattice(-124, -68, 27, 49, 1.7, US, t, '255,236,214', S); lattice(-56, -14, 42, 60, 1.9, (lo, la) => Math.pow((lo + 35) / 22, 2) + Math.pow((la - 51) / 9.5, 2) < 1, t - .7, '255,236,214', S); lattice(-10, 26, 36, 62, 1.5, EU, t - 1.3, '255,236,214', S);
  const f = 1 - smooth(4.4, 5.4, b); tag('UNITED STATES', -97, 51.5, smooth(.8, 1.6, b) * f, 'rgba(255,240,222,1)'); tag('NORTH ATLANTIC', -38, 37.5, smooth(1.5, 2.3, b) * f, 'rgba(255,240,222,1)'); tag('EUROPE', 14, 64.5, smooth(2.1, 2.9, b) * f, 'rgba(255,240,222,1)');
  const q = b - 6.0; if (q > 0) {                                        // our study box over India, and the satellite's scan line
    lattice(68.5, 97.5, 6.5, 36.5, 1.5, null, q, '110,232,240', S); const p = [[68, 6], [98, 6], [98, 37], [68, 37], [68, 6]], k = easeOut(q / 1.8) * 4; og.strokeStyle = 'rgba(120,236,245,.9)'; og.lineWidth = 1.2 * S; og.beginPath();
    for (let e = 0; e < 4 && e < k; e++) for (let n = 0; n <= 24; n++) { const u = Math.min(n / 24, k - e), [x, y] = globe(lerp(p[e][0], p[e + 1][0], u), lerp(p[e][1], p[e + 1][1], u), 1.002); if (e === 0 && n === 0) og.moveTo(x, y); else og.lineTo(x, y); if (n / 24 >= k - e) break; } og.stroke();
    const la = lerp(6, 37, ((q * .42) % 1)); og.strokeStyle = 'rgba(170,246,252,.95)'; og.shadowColor = 'rgba(110,232,240,1)'; og.shadowBlur = 12 * S; og.lineWidth = 1.4 * S; og.beginPath(); for (let n = 0; n <= 30; n++) { const [x, y] = globe(lerp(68, 98, n / 30), la, 1.002); n ? og.lineTo(x, y) : og.moveTo(x, y); } og.globalAlpha = smooth(.6, 1.4, q); og.stroke(); og.globalAlpha = 1; og.shadowBlur = 0;
    tag('INDIA · 6–37°N, 68–98°E · METEOSAT-9', 83, 39.6, smooth(.7, 1.6, q), 'rgba(160,242,248,1)'); }
}
const HUBS = [[77.1, 28.56], [72.87, 19.09], [77.71, 13.2]], EEA = [[8.57, 50.03], [2.55, 49.01], [4.76, 52.31], [11.79, 48.35], [8.72, 45.63], [16.57, 48.11], [12.65, 55.62], [12.25, 41.8]];
const ARCS = []; HUBS.forEach((h, i) => EEA.forEach((e, k) => { if ((i + k) % 3 !== 2 || i === 0) ARCS.push([h, e, hsh(i + 1.3, k + 4.1)]); }));
function drawRule(b) {
  og.clearRect(0, 0, SW, SH); const S = ofs(), D = Math.PI / 180, vec = ([lo, la]) => [Math.cos(la * D) * Math.sin(lo * D), Math.sin(la * D), Math.cos(la * D) * Math.cos(lo * D)]; og.lineCap = 'round';
  ARCS.forEach(([A, B, r]) => { const a = vec(A), c = vec(B), w = Math.acos(V.d(a, c)), N = 70, pts = [];
    for (let n = 0; n <= N; n++) { const u = n / N, s0 = Math.sin((1 - u) * w) / Math.sin(w), s1 = Math.sin(u * w) / Math.sin(w), p = a.map((v, q) => v * s0 + c[q] * s1), up = 1 + .075 * Math.sin(Math.PI * u) * w; pts.push(globe(Math.atan2(p[0], p[2]) / D, Math.asin(p[1]) / D, up)); }
    const grow = ease(clamp((b - .4 - r * 1.6) / 2.2)), M = Math.max(1, Math.floor(N * grow)); og.strokeStyle = 'rgba(255,214,168,.40)'; og.lineWidth = .95 * S; og.beginPath(); for (let n = 0; n <= M; n++) n ? og.lineTo(pts[n][0], pts[n][1]) : og.moveTo(pts[n][0], pts[n][1]); og.stroke();
    if (grow >= 1 || grow > .02) { const h = grow < 1 ? grow : ((b * .13 + r * 3) % 1), n1 = Math.floor(h * N), n0 = Math.max(0, n1 - 14); for (let n = n0; n < n1; n++) { og.strokeStyle = `rgba(255,236,210,${(.95 * (n - n0) / 14).toFixed(2)})`; og.lineWidth = 1.7 * S; og.beginPath(); og.moveTo(pts[n][0], pts[n][1]); og.lineTo(pts[n + 1][0], pts[n + 1][1]); og.stroke(); }
      const q = pts[n1]; og.fillStyle = '#fff6e6'; og.shadowColor = 'rgba(255,200,140,1)'; og.shadowBlur = 11 * S; og.beginPath(); og.arc(q[0], q[1], 1.9 * S, 0, 7); og.fill(); og.shadowBlur = 0; } });
  [...HUBS, ...EEA].forEach(h => { const [x, y, z] = globe(h[0], h[1], 1); if (z > 0) { og.fillStyle = 'rgba(255,240,220,.9)'; og.beginPath(); og.arc(x, y, 1.5 * S, 0, 7); og.fill(); } });
  tag('EUROPE', 2, 57.2, smooth(1.4, 2.4, b), 'rgba(255,240,222,1)'); tag('INDIA', 89, 14, smooth(.8, 1.8, b), 'rgba(255,240,222,1)');
}
let FLT = null;
function drawFleet(b) {                                                  // one light for each aircraft
  og.clearRect(0, 0, SW, SH); const key = SW + 'x' + innerWidth, k = SW / innerWidth, H = Math.min(SH, SW / 1.78), y0 = (SH - H) / 2;
  if (!FLT || FLT.key !== key) { const W1 = wordBoxes('m1'), W2 = wordBoxes('m2'); let sd = 4711; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, gap = (x, y, W) => { let d = 1e9; for (const r of W) d = Math.min(d, Math.hypot(Math.max(r[0] * k - x, 0, x - r[2] * k), Math.max(r[1] * k - y, 0, y - r[3] * k))); return d / k; };
    const p = []; while (p.length < 2250) { const x = rnd() * SW, y = y0 + rnd() * H, d = Math.min(gap(x, y, W1), gap(x, y, W2)); if (d < 34) continue; p.push([x, y, rnd(), rnd()]); } FLT = { key, p }; }
  const out = 1 - smooth(8.4, 9.0, b);
  FLT.p.forEach(([x, y, z, r], n) => { const on = n < 844 ? smooth(0, .5, b - .3 - n / 844 * 2.5) : smooth(0, .5, b - 4.4 - (n - 844) / 1406 * 2.4); if (on <= 0) return; const old = n < 844, tw = .72 + .28 * Math.sin(b * (1.2 + r * 2) + r * 40), R = (.75 + z * z * 1.7) * k, a = on * tw * out * (.35 + .6 * z);
    const px = x + b * (1.2 + 2.2 * z) * k, c = old ? '255,226,186' : '150,226,255'; og.fillStyle = `rgba(${c},${(a * .16).toFixed(3)})`; og.beginPath(); og.arc(px, y, R * 3.4, 0, 7); og.fill(); og.fillStyle = `rgba(${c},${a.toFixed(3)})`; og.beginPath(); og.arc(px, y, R, 0, 7); og.fill(); });
}
function drawProfileOverlay(p) {
  og.clearRect(0, 0, SW, SH);
  const S = ofs(), alt = smooth(.5, .62, p);
  const line = (uy, col, label, a) => {
    const [x0, y] = uvToPx(-1.2, uy), [x1] = uvToPx(1.2, uy);
    og.setLineDash([6 * S, 7 * S]); og.strokeStyle = col.replace('A', a * .5); og.lineWidth = S;
    og.beginPath(); og.moveTo(x0, y); og.lineTo(x1, y); og.stroke(); og.setLineDash([]);
    mono(label, x0 + 14 * S, y - 10 * S, 10, col.replace('A', a));
  };
  line(.18, 'rgba(255,190,140,A)', 'FL350 · ICE-SUPERSATURATED LAYER (ILLUSTRATION)', .8);
  line(-.12, 'rgba(120,220,255,A)', 'FL330', .3 + .6 * alt);
  if (alt > 0) {
    const [x, y0] = uvToPx(-.85, .18), [, y1] = uvToPx(-.85, -.12);
    og.strokeStyle = `rgba(120,220,255,${.8 * alt})`; og.lineWidth = 1.2 * S;
    og.beginPath(); og.moveTo(x, y0 + 6 * S); og.lineTo(x, y1 - 6 * S); og.stroke();
    mono('−2,000 FT', x + 10 * S, (y0 + y1) / 2, 10, `rgba(120,220,255,${alt})`);
  }
}
/* =====================================================================
   RENDER
   ===================================================================== */
const FXS = { rivals: [.8, .5], rule: [.8, .5], market: [.5, .5], buyer: [.6, .5], money: [.5, .6], orbit: [3.5, .3], open: [.8, .25], hero: [.4, .3], jet: [.5, .2], spread: [.6, .06], stat: [.5, .5], gap: [.8, .3], rewind: [.01, .25],
  title: [.05, .6], day: [.9, .5], p_map: [.01, .3], p_air: [.3, .3], p_box: [.3, .4], sat: [1, .5], p_proof: [.5, .5], verdict: [.4, .6],
  profile: [.6, .4], p_replay: [.5, .4], p_live: [.4, .4], clear: [.3, .5], proof: [.5, .6], wall: [1, .5], end: [1.2, .1] };
let SUNR = 1.03, flash = 0, ab = 0, shake = 0, lastShot = -1, ASP = 2.39, lastAsp = 0;
function onShot(i) {
  const id = SHOTS[i].id; histCut = 2;
  if (id === 'stat') { shake = .2; }
  if (id === 'rewind') ab = 6;
  if (id === 'title') { flash = .8; ab = 5; }
  if (id === 'clear') flash = .45;

  sfxShot(id);
}
function render(t, dt) {
  const i = shotAt(t), s = SHOTS[i], lt = t - s.t;
  if (i !== lastShot) { lastShot = i; onShot(i); }
  let S = s, L = lt, vhs = 0;
  if (s.id === 'rewind') {                                   // the problem plays backwards
    const q = clamp(lt / s.d) * 3.999, k = Math.max(1, 4 - Math.floor(q));
    S = SHOTS[k]; L = S.d * (1 - (q - Math.floor(q))); vhs = 1;
  }
  const p = clamp(L / S.d), e = ease(p);
  const sx = (Math.sin(t * 37) + Math.sin(t * 23.7)) * .004 * shake, sy = (Math.cos(t * 31) + Math.sin(t * 17.3)) * .004 * shake;
  const z0 = lerp(S.z[0], S.z[1], e);
  const bx = (Math.sin(t * .29) + Math.sin(t * .13 + 1)) * .004 / z0, by = (Math.sin(t * .23 + 2) + Math.sin(t * .11)) * .003 / z0;   // camera breathing
  CAMV = { z: z0, x: lerp(S.c[0][0], S.c[1][0], e) + sx + bx, y: lerp(S.c[0][1], S.c[1][1], e) + sy + by };
  const aT = /^(orbit|title|end|day|wall|verdict|rivals|rule|market|p_)/.test(s.id) ? 1.78 : 2.39;   // frame opens up for the big moments
  ASP += (aT - ASP) * (1 - Math.exp(-dt * 1.2));
  if (Math.abs(ASP - lastAsp) > .002) { lastAsp = ASP;
    const fhCss = Math.min(innerHeight, innerWidth / ASP);
    document.documentElement.style.setProperty('--bar', ((innerHeight - fhCss) / 2).toFixed(1) + 'px'); }
  const sun = S.id === 'orbit' ? smooth(.2, 1.6, L) * (1 - smooth(3.2, 4.6, L)) : (S.id === 'title' || S.id === 'end') ? .85 : 0;
  const g0 = S.geo ? S.geo[0] : [80, -12], g1 = S.geo ? S.geo[1] : [80, -12]; GEO = [lerp(g0[0], g1[0], e), lerp(g0[1], g1[1], e)];
  let beat = 0, ovlOn = 0;
  if (S.id === 'day') { beat = L; drawDay(L, S.d); ovlOn = 1; }
  if (S.id === 'verdict') { drawVerdict(L); ovlOn = 1; }
  if (S.id === 'rivals') { const k = smooth(4.2, 7.0, L); GEO = [lerp(g0[0], g1[0], k) + L * .25, lerp(g0[1], g1[1], k)]; drawRivals(L); ovlOn = 1; }
  if (S.id === 'rule') { drawRule(L); ovlOn = 1; }
  if (S.id === 'market') { drawFleet(L); ovlOn = 1; }
  if (S.id === 'profile') { beat = p < .47 ? L : L - .47 * S.d; drawProfileOverlay(p); ovlOn = 1; }
  if (ovlOn) {
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl. TEXTURE_2D, ovlTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ovl);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  const fx = FXS[s.id] || [.3, .3];
  let fade = smooth(0, fx[0], lt) * (s.id === 'end' ? 1 : 1 - smooth(s.d - fx[1], s.d, lt));
  if (s.clip) fade *= .55; if (s.cards && s.s === 0) fade *= .30; if (s.id === 'wall') fade *= .92; if (s.id === 'end') fade *= lerp(1, .62, smooth(1.5, 4, lt));
  if (s.id === 'profile') fade *= 1 - .92 * Math.exp(-Math.pow((lt - .47 * s.d) / .16, 2));

  gl.bindFramebuffer(gl.FRAMEBUFFER, FB[cur]); gl.viewport(0, 0, SW, SH); const SP = sceneProg(S.s); gl.useProgram(SP.p);
  const fhV = Math.min(SH, SW / ASP), ys = Math.max(0, Math.floor((SH - fhV) / 2) - 2);
  gl.enable(gl.SCISSOR_TEST); gl.scissor(0, ys, SW, SH - 2 * ys);              // never spend a pixel on the black bars
  const u = SP.u, LK = lookOf(S, L, t);
  if (LK.id) drawModel(LK.id, L, t, SW, SH);
  if (S.s === 0 || S.s === 3 || S.s === 11) {                          // the clouds get their own pass, then are blended into the picture
    { const K = sceneProg(21), ku = K.u; gl.bindFramebuffer(gl.FRAMEBUFFER, SKY.fb); gl.viewport(0, 0, SKY.w, SKY.h); gl.disable(gl.SCISSOR_TEST); gl.useProgram(K.p);
      gl.uniform2f(ku.uR, SKY.w, SKY.h); gl.uniform1f(ku.uT, t); gl.uniform1f(ku.uL, L * S.slow); gl.uniform1f(ku.uZoom, CAMV.z); gl.uniform2f(ku.uCam, CAMV.x, CAMV.y); gl.uniform1f(ku.uHero, S.s === 11 ? 1 : 0); LK.apply(ku); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.enable(gl.SCISSOR_TEST); }
    const T = CLD[cc], P = CLD[1 - cc], ord = [4, 0, 8, 2, 6, 1, 7, 3, 5][cloudK++ % 9], ox = ord % 3, oy = (ord / 3) | 0, cut0 = histCut > 0 || vhs, sc = k => { const yc = Math.floor(ys * k / SH); return yc; };
    for (const n of [20, 22]) { const C = sceneProg(n), cu = C.u, D = n === 20 ? LOW : T; gl.bindFramebuffer(gl.FRAMEBUFFER, D.fb); gl.viewport(0, 0, D.w, D.h); { const yc = Math.max(0, Math.floor(ys * D.h / SH) - (n === 20 ? 8 : 20)); gl.scissor(0, yc, D.w, D.h - 2 * yc); } gl.useProgram(C.p);
      gl.uniform2f(cu.uR, T.w, T.h); gl.uniform2f(cu.uSub, ox, oy); gl.uniform1f(cu.uT, t); gl.uniform1f(cu.uL, L * S.slow); gl.uniform1f(cu.uZoom, CAMV.z); gl.uniform2f(cu.uCam, CAMV.x, CAMV.y); gl.uniform1f(cu.uHero, S.s === 11 ? 1 : 0); LK.apply(cu); bindAir(cu);
      if (n === 22) { const p0 = cut0 || !cloudPrev ? null : cloudPrev; gl.uniform1f(cu.uHist, p0 ? 1 : 0); const q = p0 || { t, z: CAMV.z, x: CAMV.x, y: CAMV.y, c: LK.c };
        gl.uniform1f(cu.uPT, q.t); gl.uniform3f(cu.uPCam, q.x, q.y, q.z); if (q.c) { gl.uniform3f(cu.uPFw, ...q.c.fw); gl.uniform3f(cu.uPRt, ...q.c.rt); gl.uniform3f(cu.uPUp, ...q.c.up); }
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, P.tex); gl.uniform1i(cu.uPrev, 2); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, LOW.tex); gl.uniform1i(cu.uCl, 9); }
      gl.drawArrays(gl.TRIANGLES, 0, 6); }
    cloudPrev = { t, z: CAMV.z, x: CAMV.x, y: CAMV.y, c: LK.c }; cc = 1 - cc;
    gl.bindFramebuffer(gl.FRAMEBUFFER, FB[cur]); gl.viewport(0, 0, SW, SH); gl.scissor(0, ys, SW, SH - 2 * ys); gl.useProgram(SP.p);
    gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, T.tex); gl.uniform1i(u.uCl, 9);
  }
  gl.uniform2f(u.uR, SW, SH); gl.uniform1f(u.uT, t); gl.uniform1f(u.uL, L * S.slow); gl.uniform1f(u.uP, p);
  gl.uniform1f(u.uS, S.s); gl.uniform1f(u.uHope, 0);
  gl.uniform1f(u.uClear, S.id === 'clear' ? 1 : 0); gl.uniform1f(u.uZoom, CAMV.z); gl.uniform2f(u.uCam, CAMV.x, CAMV.y);
  gl.uniform1f(u.uBeat, beat); gl.uniform1f(u.uOvlOn, ovlOn); gl.uniform1f(u.uOver, /^(rivals|rule)$/.test(S.id) ? 1 : 0); gl.uniform1f(u.uSun, sun); { const oz = S.id === 'orbit' ? smooth(1.2, 6.2, L) : 0; SUNR = 1.03 + oz * oz * 3.2; gl.uniform1f(u.uSunR, SUNR); gl.uniform1f(u.uBk, S.s === 7 && !/^(day|rivals|rule|wall)$/.test(S.id) ? 1 - smooth(.15, .6, oz) : 0); } gl.uniform2f(u.uGeo, GEO[0], GEO[1]);
  gl.uniform1f(u.uVar, S.id === 'jet' ? 1 : S.id === 'clear' ? 2 : 0); LK.apply(u);
  gl.uniform1f(u.uHero, S.s === 11 ? 1 : 0); gl.uniform1f(u.uLand, S.id === 'title' || S.id === 'end' ? 2.2 : S.id === 'rule' ? 1.6 : 1); gl.uniform1f(u.uCloud, S.id === 'day' ? lerp(1, .42, smooth(1, 5, L)) : S.id === 'rivals' ? .45 : S.id === 'rule' ? .45 : 1);
  bindEarth(u);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ovlTex); gl.uniform1i(u.uOvl, 1);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, FT[1 - cur]); gl.uniform1i(u.uPrev, 2);
  gl.uniform1f(u.uHist, (histCut > 0 || vhs || S.s === 7 || S.s === 12 || S.s === 8) ? 0 : S.s === 11 ? 0 : S.s === 4 ? 0 : .3);
  gl.drawArrays(gl.TRIANGLES, 0, 6);

  gl.disable(gl.SCISSOR_TEST);
  const scn = FT[cur], bh = 1 / RT.a.w, bv = 1 / RT.a.h, ch = 1 / RT.c.w, cv2 = 1 / RT.c.h;
  pass(BRIGHT, scn, RT.a, u => { { const hs = Math.max(1, SW / 2240); gl.uniform2f(u.uPx, hs / SW, hs / SH); } gl.uniform1f(u.uTh, lerp(.32, 1.0, LK.dl)); });
  pass(BLUR, RT.a.tex, RT.b, u => gl.uniform2f(u.uDir, bh, 0)); pass(BLUR, RT.b.tex, RT.a, u => gl.uniform2f(u.uDir, 0, bv));
  pass(BRIGHT, RT.a.tex, RT.c, u => { gl.uniform2f(u.uPx, bh, bv); gl.uniform1f(u.uTh, 0); });
  for (let k = 0; k < 2; k++) { pass(BLUR, RT.c.tex, RT.d, u => gl.uniform2f(u.uDir, ch * (1 + k), 0)); pass(BLUR, RT.d.tex, RT.c, u => gl.uniform2f(u.uDir, 0, cv2 * (1 + k))); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, CW, CH); gl.useProgram(POST.p);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, RT.a.tex); gl.uniform1i(POST.u.uB1, 1);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, RT.c.tex); gl.uniform1i(POST.u.uB2, 2); gl.uniform2f(POST.u.uS, SW, SH); gl.uniform1f(POST.u.uDl, LK.dl);
  const v = POST.u;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, FT[cur]); gl.uniform1i(v.uScn, 0);
  gl.uniform2f(v.uR, CW, CH); gl.uniform1f(v.uT, t); gl.uniform1f(v.uAb, ab); gl.uniform1f(v.uFade, fade);
  gl.uniform1f(v.uFlash, flash); gl.uniform1f(v.uVhs, vhs); gl.uniform1f(v.uWarm, i < 6 ? 1 : .3); gl.uniform1f(v.uAsp, ASP);
  { const fhS = Math.min(SH, SW / 2.39), k = SUNR * 1.5 / Math.hypot(.55, .83);   // sun position on screen
    gl.uniform2f(v.uSunScr, .5 + (.55 * k - CAMV.x) * CAMV.z * fhS / (2 * SW), .5 + (.83 * k - CAMV.y) * CAMV.z * fhS / (2 * SH));
    gl.uniform1f(v.uRays, sun); }
  gl.drawArrays(gl.TRIANGLES, 0, 6);

  cur = 1 - cur; if (histCut > 0) histCut--;
  flash *= Math.exp(-dt * 5); ab *= Math.exp(-dt * 3.5); shake *= Math.exp(-dt * 3);
}

/* =====================================================================
   SOUND · fully procedural (Web Audio)
   ===================================================================== */
let AC = null, MASTER = null, REV = null, NB = null;
const BED = {};
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  try {
    AC = new C();
    NB = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate);
    const d = NB.getChannelData(0); let br = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; br = (br + .02 * w) / 1.02; d[i] = clamp(w * .3 + br * 3, -1, 1); }
    const comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5;
    MASTER = AC.createGain(); MASTER.gain.value = 0; MASTER.gain.setTargetAtTime(.85, AC.currentTime, .6);
    MASTER.connect(comp); comp.connect(AC.destination);
    REV = AC.createConvolver();
    const len = AC.sampleRate * 4, ir = AC.createBuffer(2, len, AC.sampleRate);
    for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    REV.buffer = ir; const rg = AC.createGain(); rg.gain.value = .4; REV.connect(rg); rg.connect(MASTER);
    const bed = (node, rev) => { const g = AC.createGain(); g.gain.value = 0; node.connect(g); g.connect(MASTER);
      if (rev) { const s = AC.createGain(); s.gain.value = rev; g.connect(s); s.connect(REV); } return g; };
    const noise = () => { const s = AC.createBufferSource(); s.buffer = NB; s.loop = true; s.start(); return s; };
    const osc = (type, f) => { const o = AC.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; };
    const filt = (type, f, q = .7) => { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    /* wind */
    let f = filt('bandpass', 450, .5); const lfo = osc('sine', .11), lg = AC.createGain(); lg.gain.value = 260;
    lfo.connect(lg); lg.connect(f.frequency); noise().connect(f); BED.wind = bed(f, .3);
    /* deep rumble */
    f = filt('lowpass', 90); noise().connect(f); BED.rumble = bed(f, 0);
    /* tension drone (filter opens as dread builds) */
    BED.droneF = filt('lowpass', 200, 2); const dm = AC.createGain(); dm.gain.value = .22;
    for (const fr of [55, 55.35, 82.4, 41.2]) osc(fr < 50 ? 'sine' : 'sawtooth', fr).connect(dm);
    dm.connect(BED.droneF); BED.drone = bed(BED.droneF, .25);
    /* jet roar */
    f = filt('lowpass', 520, .4); noise().connect(f); BED.jet = bed(f, .2);
    /* hopeful pad: D major 9 */
    BED.padF = filt('lowpass', 1500); const pm = AC.createGain(); pm.gain.value = .06;
    const plfo = osc('sine', .06), plg = AC.createGain(); plg.gain.value = 600; plfo.connect(plg); plg.connect(BED.padF.frequency);
    for (const fr of [73.42, 146.83, 220, 277.18, 329.63, 440, 554.37]) { osc('triangle', fr).connect(pm); osc('sine', fr * 1.004).connect(pm); }
    pm.connect(BED.padF); BED.pad = bed(BED.padF, 1.1);
    /* ice shimmer */
    const sm = AC.createGain(); sm.gain.value = .03; const trem = osc('sine', 7), tg = AC.createGain(); tg.gain.value = .02;
    trem.connect(tg); tg.connect(sm.gain);
    for (const fr of [2349, 2637, 3136, 3520]) osc('sine', fr).connect(sm);
    BED.shimmer = bed(sm, 1.2);
  } catch (e) { console.error(e); AC = null; }
}
function voice(type, f, peak, a, dcy, rev = 0, f2 = 0, filterHz = 0) {
  if (!AC) return;
  const T = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, T);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), T + a + dcy);
  g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(peak, T + a); g.gain.exponentialRampToValueAtTime(.0001, T + a + dcy);
  let out = o;
  if (filterHz) { const b = AC.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = filterHz; o.connect(b); out = b; }
  out.connect(g); g.connect(MASTER);
  if (rev) { const s = AC.createGain(); s.gain.value = rev; g.connect(s); s.connect(REV); }
  o.start(T); o.stop(T + a + dcy + .1);
}
function noiseHit(f0, f1, q, peak, a, dcy, rev = .4) {
  if (!AC) return;
  const T = AC.currentTime, s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = NB; b.type = 'bandpass'; b.Q.value = q;
  b.frequency.setValueAtTime(f0, T); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), T + a + dcy);
  g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(peak, T + a); g.gain.exponentialRampToValueAtTime(.0001, T + a + dcy);
  s.connect(b); b.connect(g); g.connect(MASTER);
  const r = AC.createGain(); r.gain.value = rev; g.connect(r); r.connect(REV);
  s.start(T); s.stop(T + a + dcy + .2);
}
function braam() {
  if (!AC) return;
  const T = AC.currentTime, f = AC.createBiquadFilter(), g = AC.createGain(), ws = AC.createWaveShaper();
  const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 3); }
  ws.curve = curve; f.type = 'lowpass'; f.Q.value = 3;
  f.frequency.setValueAtTime(140, T); f.frequency.exponentialRampToValueAtTime(2400, T + .35); f.frequency.exponentialRampToValueAtTime(180, T + 3.5);
  g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(.42, T + .04); g.gain.exponentialRampToValueAtTime(.0001, T + 4.2);
  for (const fr of [43.65, 43.9, 87.3, 130.8, 174.6]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(ws); o.start(T); o.stop(T + 4.4); }
  ws.connect(f); f.connect(g); g.connect(MASTER);
  const s = AC.createGain(); s.gain.value = .7; g.connect(s); s.connect(REV);
  voice('sine', 90, .9, .01, 1.6, .2, 26);
  noiseHit(1800, 80, .6, .5, .005, 1.4, .8);
}
const heart = () => { voice('sine', 62, .75, .008, .2, 0, 38, 300); setTimeout(() => voice('sine', 56, .55, .008, .24, 0, 34, 300), 165); };
const boom = k => { voice('sine', 75, .8 * k, .01, 2, .5, 28); noiseHit(600, 60, .5, .35 * k, .01, 1.6, 1); };
const pluck = (fr, k = 1) => { voice('triangle', fr, .14 * k, .004, 1.6, .9, 0, 2600); voice('sine', fr * 2, .05 * k, .004, .9, .9); };
const tick = fr => voice('square', fr, .025, .001, .03, 0, 0, 5000);
const chord = (k = 1) => [293.66, 440, 554.37, 659.25, 880].forEach((fr, j) => setTimeout(() => pluck(fr, k), j * 120));
function riser(dur) {
  noiseHit(200, 7000, 2, .3, dur, .15, .6);
  if (!AC) return;
  const T = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(110, T); o.frequency.exponentialRampToValueAtTime(880, T + dur);
  g.gain.setValueAtTime(.0001, T); g.gain.exponentialRampToValueAtTime(.12, T + dur); g.gain.setValueAtTime(.0001, T + dur + .02);
  const b = AC.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 4; b.frequency.setValueAtTime(400, T); b.frequency.exponentialRampToValueAtTime(3000, T + dur);
  o.connect(b); b.connect(g); g.connect(MASTER); o.start(T); o.stop(T + dur + .1);
}
function tape() {
  if (!AC) return;
  const T = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), vib = AC.createOscillator(), vg = AC.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(1400, T); o.frequency.exponentialRampToValueAtTime(140, T + 2.3);
  vib.frequency.value = 11; vg.gain.value = 80; vib.connect(vg); vg.connect(o.frequency);
  const b = AC.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 2.5; b.frequency.value = 1300;
  g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(.16, T + .08); g.gain.exponentialRampToValueAtTime(.0001, T + 2.4);
  o.connect(b); b.connect(g); g.connect(MASTER); o.start(T); vib.start(T); o.stop(T + 2.5); vib.stop(T + 2.5);
  noiseHit(5000, 2000, 1.5, .18, .05, 2.2, .3);
}
/* original pipe-organ voice: additive stops (8', 4', 2 2/3', 2', 1 1/3', 1'), slow swell, cathedral reverb */
function organChord(notes, dur, k = 1) {
  if (!AC) return;
  const T = AC.currentTime, g = AC.createGain(), lp = AC.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, T); lp.frequency.linearRampToValueAtTime(2600, T + 2.5);
  g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(.17 * k, T + 1.8);
  g.gain.setValueAtTime(.17 * k, T + Math.max(2, dur - 1)); g.gain.linearRampToValueAtTime(.0001, T + dur + 2);
  lp.connect(g); g.connect(MASTER);
  const s = AC.createGain(); s.gain.value = 1.4; g.connect(s); s.connect(REV);
  const H = [[1, 1], [2, .55], [3, .3], [4, .26], [6, .12], [8, .08]];
  for (const f of notes) for (const [h, w] of H) {
    const o = AC.createOscillator(), og2 = AC.createGain();
    o.type = 'sine'; o.frequency.value = f * h; o.detune.value = (Math.random() - .5) * 7;
    og2.gain.value = w / notes.length; o.connect(og2); og2.connect(lp); o.start(T); o.stop(T + dur + 2.2);
  }
  if (notes[0] < 40) return;                                   // choir "aah" on the top two notes (formant filters)
  for (const f of notes.slice(-2)) {
    const o = AC.createOscillator(), vib = AC.createOscillator(), vg = AC.createGain(), cg = AC.createGain();
    o.type = 'sawtooth'; o.frequency.value = f; vib.frequency.value = 5.2; vg.gain.value = f * .006;
    vib.connect(vg); vg.connect(o.frequency); cg.gain.value = .22;
    for (const [ff, q] of [[730, 9], [1090, 10], [2440, 12]]) {
      const b = AC.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = ff; b.Q.value = q; o.connect(b); b.connect(cg);
    }
    cg.connect(lp); o.start(T); vib.start(T); o.stop(T + dur + 2.2); vib.stop(T + dur + 2.2);
  }
}
/* original progression in A minor: Am(add9) · Fmaj7 · C · G/B · Am · F(add9) */
const PROG = [[55, 110, 164.81, 246.94, 329.63], [43.65, 87.31, 174.61, 220, 329.63], [65.41, 130.81, 196, 261.63, 392],
              [61.74, 123.47, 196, 293.66, 392], [55, 110, 220, 261.63, 329.63], [43.65, 87.31, 196, 261.63, 440]];
const ORGAN_SHOTS = ['p_live', 'rivals', 'rule', 'market', 'buyer', 'money', 'title', 'day', 'p_map', 'p_air', 'p_box', 'sat', 'p_proof', 'profile', 'p_replay', 'clear', 'proof', 'wall', 'end'];
let orgIdx = -1;
function sfxShot(id) {
  if (!AC) return;
  if (id === 'orbit') organChord([27.5, 55, 82.41], 9.5, .9);
  if (id === 'hero') { noiseHit(250, 1500, .7, .45, 2.8, 2.6, .5); voice('sawtooth', 70, .08, 2.5, 3, .4, 52, 400); }   // doppler pass-by
  if (id === 'stat') { boom(.45); pluck(440, .9); }
  if (id === 'rewind') tape();
  if (id === 'title') { boom(1); chord(1); }
  if (id === 'day') { boom(.5); pluck(587.33); }
  if (id === 'p_map') { boom(.8); noiseHit(300, 5000, 1, .28, .02, .9, .7); }
  if (id.startsWith('p_') && id !== 'p_map') { noiseHit(500, 3500, 1, .13, .02, .5, .5); pluck(id === 'p_proof' ? 493.88 : 659.25, .8); }
  if (id === 'p_live') boom(.6);
  if (id === 'sat') { boom(.5); noiseHit(90, 500, .6, .25, 2, 4, .9); }
  if (id === 'verdict') { boom(.25); pluck(554.37, .9); }
  if (id === 'rivals') { boom(.5); pluck(440); }
  if (id === 'rule') { boom(.8); chord(.6); }
  if (id === 'market') { boom(.3); pluck(659.25, .9); }
  if (id === 'buyer') { noiseHit(300, 1400, .7, .3, 2.2, 2.4, .5); pluck(554.37, .8); }
  if (id === 'money') { boom(.2); pluck(587.33, .9); }
  if (id === 'wall') { boom(.6); chord(.8); }
  if (id === 'profile') pluck(440);
  if (id === 'clear') { noiseHit(400, 2500, 1, .2, .3, .8); chord(.7); }
  if (id === 'proof') { boom(.2); pluck(739.99); }
  if (id === 'end') { boom(.6); chord(.9); }

}
//            wind rumble drone cutoff pad  jet  shimmer
const MIX = { p_live: [0, .15, 0, 200, .5, 0, .1], rivals: [.05, .2, 0, 200, .5, 0, .12], rule: [.05, .25, .08, 200, .5, 0, .1], market: [0, .12, 0, 200, .5, 0, .2], buyer: [.3, .25, 0, 200, .5, .3, 0], money: [0, .1, 0, 200, .5, 0, 0], orbit:  [.1, .35, .12, 180, 0, 0, .1],    open:   [.45, .5, .2, 220, 0, 0, 0],      hero:    [.3, .4, .25, 240, 0, .95, 0],
              jet:     [.35, .45, .3, 260, 0, .55, 0],
              macro:  [.15, .35, .35, 320, 0, .4, .5],  spread:  [.3, .6, .7, 300, 0, .05, 0],
              stat:   [0, .25, .3, 160, 0, 0, 0],       rewind:  [0, 0, 0, 200, 0, 0, 0],
              gap:    [.35, .4, .3, 240, 0, 0, 0],      verdict: [0, .10, .05, 150, .28, 0, 0],
              title:  [.2, .2, 0, 200, .6, 0, .25],     day:     [.05, .15, 0, 200, .5, 0, .1],
              p_map:  [0, .1, 0, 200, .4, 0, 0],        p_air:   [0, .1, 0, 200, .4, 0, .08],     p_box:   [0, .1, 0, 200, .4, 0, .15],
              sat:    [0, .3, .1, 200, .45, 0, .2],     p_proof: [0, .15, 0, 200, .4, 0, .1],     p_replay:[0, .1, 0, 200, .5, 0, 0],     wall: [0, .15, 0, 200, .6, 0, .15],
              profile:[.15, .15, 0, 200, .45, 0, 0],    clear:   [.35, .2, 0, 200, .55, .25, 0],
              proof:  [0, .1, 0, 200, .45, 0, 0],       end:     [.2, .15, 0, 200, .6, 0, .15] };
let nextBeat = 0, aPrevLt = 0, aPrevShot = -1;
function audioTick(i, lt) {
  const s = SHOTS[i], same = i === aPrevShot, cross = t0 => same && aPrevLt < t0 && lt >= t0;
  if (AC && MASTER) {
    const T = AC.currentTime, m = MIX[s.id] || MIX.day;
    const fade = s.id === 'end' ? 1 - smooth(s.d - 2.2, s.d - .2, lt) : 1;
    BED.wind.gain.setTargetAtTime(m[0] * fade, T, .5); BED.rumble.gain.setTargetAtTime(m[1] * fade, T, .5);
    BED.drone.gain.setTargetAtTime(m[2], T, .4); BED.pad.gain.setTargetAtTime(m[4] * fade * .45, T, .8);
    if (ORGAN_SHOTS.includes(s.id)) {                            // the score: a chord every 4.6 s
      const t0 = SHOTS.find(x => x.id === 'title').t, idx = Math.floor((s.t + lt - t0) / 4.6);
      if (idx !== orgIdx && !(s.id === 'end' && lt > s.d - 2.5)) { orgIdx = idx; organChord(PROG[idx % PROG.length], 5.6, idx === 0 ? 1.4 : 1); }
    } else orgIdx = -1;
    if ((s.id === 'open' || s.id === 'hero' || s.id === 'jet' || s.id === 'spread' || s.id === 'gap') && same &&
        Math.floor((s.t + lt) / 1.2) !== Math.floor((s.t + aPrevLt) / 1.2))
      voice('triangle', 1750, .045, .001, .06, .5, 0, 3800);      // the clock
    BED.jet.gain.setTargetAtTime(m[5] * ((s.id === 'jet' || s.id === 'hero') ? Math.pow(Math.sin(Math.PI * clamp(lt / s.d)), s.id === 'hero' ? 2 : 1) : 1), T, .4);
    BED.shimmer.gain.setTargetAtTime(m[6] * fade, T, .4);
    const cut = s.id === 'spread' ? lerp(300, 1400, lt / s.d) : m[3];
    BED.droneF.frequency.setTargetAtTime(cut, T, .3);
    if (s.id === 'spread') {                                    // heartbeat that speeds up
      const iv = lerp(.95, .42, lt / s.d);
      if (T >= nextBeat) { heart(); nextBeat = T + iv; shake = Math.max(shake, .22); }
      if (cross(s.d - 2.4)) riser(2.35);
    } else nextBeat = 0;
    if (s.cards) {
      const [t0, key] = cardAt(s, lt);                              // numbers arrive quietly: one soft note each, no ticking
      if (t0 > 0 && cross(t0)) { pluck({ m2: 739.99, e2: 739.99, e3: 659.25, b: 587.33, v2: 659.25, v3: 440, v4: 739.99 }[key] || 587.33, .9); boom(key === 'v3' ? .38 : .2); if (key === 'v3') shake = .25; }
    }
    if (/^(day|sat|rivals|rule|buyer|p_)/.test(s.id) && same) for (const c of s.cues || []) if (c[0] > 1 && cross(c[0])) { pluck([659.25, 739.99, 880][s.cues.indexOf(c) % 3], .8); noiseHit(2000, 900, 1, .05, .01, .3); }
    if (s.id === 'p_proof' && cross(5.2)) { boom(.7); chord(.9); }
    if (s.id === 'p_live' && cross(8.7)) { boom(.5); chord(.7); }
    if (s.id === 'wall' && same) for (let n = 0; n < 7; n++) if (cross(.9 + n * .22)) { noiseHit(900, 300, 1.2, .10, .005, .25, .5); pluck([440, 554.37, 659.25, 739.99, 880, 987.77, 1108.73][n], .55); }
    if (/^(day|rivals|rule|p_map|p_air|p_box|p_replay|p_live|wall)$/.test(s.id) && same && Math.floor((s.t + lt) / .383) !== Math.floor((s.t + aPrevLt) / .383)) {   // a quiet pulse under the prototype
      const n = Math.floor((s.t + lt) / .383), ch = PROG[Math.max(0, orgIdx) % PROG.length];
      voice('triangle', ch[1 + (n * 2) % 4] * 2, .05, .004, .42, .7, 0, 2200);
    }
    if (s.id === 'profile' && cross(.47 * s.d)) { noiseHit(300, 3000, 1, .3, .15, .5); pluck(554.37); flash = .35; }
  }
  aPrevLt = lt; aPrevShot = i;
}

/* ---------- light and cameras for every shot ---------- */
const V = { n: a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, x: (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], d: (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], s: (a, b) => a.map((v, i) => v - b[i]),
  mix3: (a, b, c, i, j, k) => V.n(a.map((_, q) => a[q]*i + b[q]*j + c[q]*k)) };
const DAYL = { open: [17, 2.2, .86, .04], hero: [0, 0, .33], jet: [0, 0, .33], spread: [27, 19, .40], gap: [13, 6.0, .50, .4], stat: [33, 9, .36], proof: [33, 9, .36], clear: [0, 0, .36], buyer: [0, 0, .37, .55], money: [38, 8, .40] };
const OFFS = { open: [.06, .48], hero: [0, .78], jet: [0, .75], spread: [.30, .05], gap: [.36, .06], stat: [.84, .84], proof: [.81, .75], clear: [.87, .97], buyer: [.05, .80], money: [.81, .78] };
const rad = d => d * Math.PI / 180;
function camOf(id, L) {
  let a, R, hy, ta;
  const sw = (p, s) => Math.sin(L * p + s);
  if (id === 'hero') { const k = ease(clamp(L / 6.5)); a = rad(lerp(27, 47, k)); R = lerp(132, 112, k); hy = lerp(25, 13, k); ta = [1, -5.2, 0]; }
  else if (id === 'jet') { const k = ease(clamp(L / 7)); a = rad(lerp(162, 148, k)); R = lerp(118, 142, k); hy = lerp(44, 35, k); ta = [-15, -4, 0]; }
  else if (id === 'buyer') { const k = ease(clamp(L / 10)); a = rad(lerp(13, 31, k)); R = lerp(158, 134, k); hy = lerp(4, 13, k); ta = [0, -7.4, 0]; }
  else if (id === 'clear') { const k = ease(clamp(L / 5)); a = rad(lerp(54, 66, k)); R = lerp(116, 108, k); hy = lerp(52, 41, k); ta = [-2, -6, 0]; }
  if (ta) { const j = .55; ta = [ta[0] + j * (sw(.83, 0) + .5 * sw(1.9, 1.3)), ta[1] + j * .8 * (sw(.67, 2) + .5 * sw(1.53, .4)), ta[2] + j * (sw(.74, 4) + .4 * sw(2.1, 2.2))]; return mk([Math.cos(a) * R, hy + .7 * sw(.41, 1), Math.sin(a) * R], ta); }
  { const q = -.22 + L * .02; return mk([Math.sin(q) * 9.4, .9 + L * .03, -Math.cos(q) * 9.4], [-1.65, -.12, 0]); }
}
function mk(ro, ta) { const fw = V.n(V.s(ta, ro)), rt = V.n(V.x(fw, [0, 1, 0])); return { ro, fw, rt, up: V.x(rt, fw) }; }
const SUNW = {};
function sunWorld(id) {
  if (!SUNW[id]) {
    if (id === 'sat') SUNW[id] = V.n([-.80, .26, -.46]);
    else { const c = camOf(id, 3.2), f = V.n([c.fw[0], 0, c.fw[2]]), U = [0, 1, 0]; SUNW[id] = id === 'hero' ? V.mix3(f, c.rt, U, -.16, -.84, .40) : id === 'buyer' ? V.mix3(f, c.rt, U, -.82, -.52, .26) : id === 'clear' ? V.mix3(f, c.rt, U, -.50, .46, .62) : id === 'jet' ? V.mix3(f, c.rt, U, .16, .90, .40) : V.mix3(f, c.rt, U, -.46, .72, .44); }
  }
  return SUNW[id];
}
let M3 = null, objTex = null;
function initModels() { M3 = { ok: false }; try { M3.cv = S3.init(); M3.ok = true; } catch (e) { console.error(e); } }
function drawModel(id, L, t, W, H) {
  if (!M3) initModels();
  if (!objTex) objTex = makeTex(gl.LINEAR);
  gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, objTex);
  if (!M3.ok) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return; }
  const c = camOf(id, L), fh = Math.min(H, W / 2.39), f = 2.35, z = CAMV.z, kx = W / fh / z, ky = H / fh / z, sat = id === 'sat', s = sunWorld(id);
  const cv = S3.render({ kind: sat ? 'sat' : 'plane', key: id, w: W, h: H, ro: c.ro, fw: c.fw, l: (-kx + CAMV.x) / f, r: (kx + CAMV.x) / f, tp: (ky + CAMV.y) / f, bt: (-ky + CAMV.y) / f,
    sun: s, sunI: sat ? 5.2 : 3.6, warm: sat ? [1, .97, .92] : sunTr(10.9, s[1]).map(v => v / Math.max(...sunTr(10.9, s[1]))), att: [.024 * Math.sin(L * .58) + .011 * Math.sin(L * 1.31 + 1), .007 * Math.sin(L * .43 + 2), .040 + .006 * Math.sin(L * .77 + 1)], t: L + 1, earth: sat ? V.n(V.s([-46, -3.4, 92], c.ro)) : null, envI: sat ? 1.25 : .78, win: .35 });
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
}
function warmModel(k) { if (M3 && M3.ok) { const id = ['hero', 'jet', 'clear', 'sat'][k - 3]; if (id) { const q = CAMV; CAMV = { z: 1, x: 0, y: 0 }; drawModel(id, 2, 1, SW, SH); CAMV = q; } } }
let sunClock = 0;
function lookOf(S, L, t) {
  const D0 = DAYL[S.id] || [22, 3.2, .62, .3], ex = D0[2], off = OFFS[S.id] || [.84, .99]; let sv = V.n([Math.sin(rad(D0[0])) * Math.cos(rad(D0[1])), Math.sin(rad(D0[1])), Math.cos(rad(D0[0])) * Math.cos(rad(D0[1]))]), day = S.s === 0 || S.s === 3 || S.s === 11 ? lerp(.55, 1, smooth(2, 12, S.s === 11 ? 20 : D0[1])) : .9;
  const id = S.s === 12 ? 'sat' : S.s === 11 ? S.id : '', c = id ? camOf(id, L) : null;
  const air = S.s === 0 || S.s === 3 || S.s === 11; if (id) sv = sunWorld(id);
  else if (S.id === 'day') {                                           // the real sun for the minute on the clock (1 January: 23 degrees south)
    const h = sunClock / 60, lo = rad(180 - 15 * h), la = rad(-23.0), l0 = rad(GEO[0]), p0 = rad(GEO[1]);
    const X = Math.cos(la) * Math.sin(lo), Y = Math.sin(la), Z = Math.cos(la) * Math.cos(lo), x = X * Math.cos(l0) - Z * Math.sin(l0), z1 = Z * Math.cos(l0) + X * Math.sin(l0);
    sv = [x, Math.cos(p0) * Y - Math.sin(p0) * z1, Math.sin(p0) * Y + Math.cos(p0) * z1];
  } else if (S.id === 'wall') { sv = V.n([.34, .40, .85]); } else if (S.id === 'rivals') { sv = V.n([-.40, .34, .86]); } else if (S.id === 'rule') { sv = V.n([-.80, .22, .40]);
  } else if (S.s === 7) { const z = S.id === 'orbit' ? lerp(-.80, .62, smooth(1.2, 6.2, L)) : -.80, k = Math.sqrt(1 - z * z); sv = [.552 * k, .833 * k, z]; }
  const dl = S.s === 0 || S.s === 3 || S.s === 11 ? day : S.s === 7 ? .85 : S.s === 12 ? .45 : 0;
  return { id, dl, c, apply(u) {
    gl.uniform1f(u.uDay, day); gl.uniform3f(u.uSunV, ...sv); if (air) { const A = ambient(sv); const XW = (() => { const ST = sunTr(4, sv[1]), m = (ST[0] + ST[1] + ST[2]) / 3 || 1, k = D0[3] === undefined ? .9 : D0[3]; return ST.map(v => ex * lerp(1, clamp(m / Math.max(v, .02), .4, 2.2), k)); })(); gl.uniform3f(u.uAmbT, ...A.T.map((v, q) => v * XW[q])); gl.uniform3f(u.uAmbB, ...A.B.map((v, q) => v * XW[q])); const ST = sunTr(4, sv[1]), mS = (ST[0] + ST[1] + ST[2]) / 3 || 1, wk = D0[3] === undefined ? .9 : D0[3]; gl.uniform3f(u.uEx, ...ST.map(v => ex * lerp(1, clamp(mS / Math.max(v, .02), .4, 2.4), wk))); gl.uniform2f(u.uOff, off[0], off[1]); }
    if (c) { gl.uniform3f(u.uRo, ...c.ro); gl.uniform3f(u.uFw, ...c.fw); gl.uniform3f(u.uRt, ...c.rt); gl.uniform3f(u.uUp, ...c.up); }
    if (u.uObj) { gl.activeTexture(gl.TEXTURE11); if (objTex) gl.bindTexture(gl.TEXTURE_2D, objTex); gl.uniform1i(u.uObj, 11); }
  } };
}
/* ---------- the mark and the name, drawn on ---------- */
const MARK = `<svg class="mark" viewBox="0 0 64 64" aria-hidden="true"><path class="dr" pathLength="1" d="M58.74 28.24A27 27 0 1 1 55.61 18.91" stroke-width="1.35" stroke-linecap="round"/><path class="fl" d="M5 40.8C27.2 40.6 36.6 21.4 59 21.4A1.6 1.6 0 0 1 59 24.6C37.6 24.6 27.6 41.4 5 41.2Z"/><path class="dr" pathLength="1" d="M9.6 47C29 47 38.5 31.4 59 31.4" stroke-width="1.1" opacity=".55"/><path class="dr" pathLength="1" d="M14.4 52.4C31 52.4 40 40 57.8 40" stroke-width="1" opacity=".28"/><circle class="pl" cx="59.4" cy="23" r="3"/></svg>`;
const WORD = `<svg class="word" viewBox="0 -2 358 44" role="img" aria-label="STRATUM">` + ['M26.4 8.2C24.4 3.4 19.6 1 14.4 1 8 1 2.6 4.4 2.6 10.4 2.6 22 27.4 16.6 27.4 29.2 27.4 35.6 21.6 39 14.8 39 8.6 39 3.2 36.4 1 30.8',
  'M52 1.05H82M67 1.05V40', 'M107 40V1.05H121a11 11 0 0 1 0 22H107M120.5 23L133.5 40', 'M154 40L171 1.6 188 40', 'M210 1.05H240M225 1.05V40', 'M265 0V25a14 14 0 0 0 28 0V0', 'M319 40V2.4L338 28 357 2.4V40']
  .map((d, i) => `<path class="dr" style="--i:${i}" pathLength="1" d="${d}"/>`).join('') + '</svg>';
for (const e of document.querySelectorAll('[data-mark]')) e.innerHTML = MARK;
for (const e of document.querySelectorAll('[data-word]')) e.innerHTML = WORD;
/* ---------- quiet data drawings behind the numbers ---------- */
const VZ = $('viz'), vg = VZ.getContext('2d'); let vzKey = '';
function drawViz(key, lt) {
  const on = key === 'a' || key === 'b' || key === 'c' || key === 'v4' || key === 'e1' || key === 'e3';
  VZ.style.opacity = on ? 1 : 0; if (!on) return;
  const r = Math.min(devicePixelRatio || 1, window.HQ ? 4 : 2), W = innerWidth, H = innerHeight;
  if (VZ.width !== (W * r | 0) || VZ.height !== (H * r | 0)) { VZ.width = W * r | 0; VZ.height = H * r | 0; }
  vg.setTransform(r, 0, 0, r, 0, 0); vg.clearRect(0, 0, W, H);
  const fh = Math.min(H, W / 2.39), cx = W / 2, bt = Math.max($('stS').getBoundingClientRect().bottom, $('stL').getBoundingClientRect().bottom, $('stU').getBoundingClientRect().bottom), by = Math.min(bt + 56, H / 2 + fh / 2 - 26), half = W * .29;
  vg.lineCap = 'round';
  if (key === 'e3') {                                                  // the budget, to scale
    const L = 2 * half, parts = [[1200, 'FLIGHT DATA  1,200', '255,190,130'], [120, 'COMPUTING  120', '191,230,255'], [60, 'HOSTING  60', '242,237,227']]; let x = cx - half;
    parts.forEach(([v, lab, c], k) => { const w = L * v / 1380 * easeOut((lt - .5 - k * .5) / 1.6), y = by - 10; vg.strokeStyle = `rgba(${c},.95)`; vg.lineWidth = 2.4; vg.lineCap = 'butt'; vg.beginPath(); vg.moveTo(x, y); vg.lineTo(x + Math.max(0, w - 4), y); vg.stroke();
      vg.fillStyle = `rgba(${c},${(.9 * smooth(.8 + k * .5, 1.8 + k * .5, lt)).toFixed(2)})`; vg.font = '500 10px "SF Mono",Menlo,monospace'; vg.textBaseline = 'middle'; vg.textAlign = k === 0 ? 'left' : 'right'; vg.fillText(lab, k === 0 ? cx - half : cx + half - (k === 1 ? 110 : 0), y + 17); x += w; });
  } else if (key === 'a' || key === 'e1') {                                                   // two lengths, one scale
    const p = easeOut((lt - .5) / 2.4), L = 2 * half;
    (key === 'e1' ? [[2200, 'FUEL, OUR RUNS  ₹2,200', 'rgba(255,190,130,', 0], [9000, 'EU CARBON PRICE  ₹9,000', 'rgba(191,230,255,', 26]] : [[57.4, 'CONTRAILS  57.4', 'rgba(255,190,130,', 0], [34.3, 'CO₂  34.3', 'rgba(191,230,255,', 26]]).forEach(([v, lab, c, dy], k) => {
      const w = L * v / (key === 'e1' ? 9000 : 57.4) * easeOut((lt - .5 - k * .35) / 2.2), y = by - 20 + dy;
      vg.lineWidth = 1; vg.strokeStyle = 'rgba(255,255,255,.10)'; vg.beginPath(); vg.moveTo(cx - half, y); vg.lineTo(cx + half, y); vg.stroke();
      const g = vg.createLinearGradient(cx - half, 0, cx - half + Math.max(1, w), 0); g.addColorStop(0, c + '.15)'); g.addColorStop(1, c + '1)');
      vg.strokeStyle = g; vg.lineWidth = 2; vg.beginPath(); vg.moveTo(cx - half, y); vg.lineTo(cx - half + Math.max(0, w), y); vg.stroke();
      vg.fillStyle = c + (.9 * p).toFixed(2) + ')'; vg.font = '500 10px "SF Mono",Menlo,monospace'; vg.textAlign = 'left'; vg.textBaseline = 'middle'; vg.fillText(lab, cx - half + w + 14, y);
      vg.beginPath(); vg.arc(cx - half + Math.max(0, w), y, 2.6, 0, 7); vg.fill();
    });
  } else if (key === 'b' || key === 'c') {                             // one hundred flights
    const n = 100, sp = 2 * half / (n - 1), hi = key === 'b' ? [38, 71] : null;
    for (let i = 0; i < n; i++) {
      const x = cx - half + i * sp, a = easeOut((lt - .3 - i * .009) / 1), hit = hi ? hi.includes(i) : false;
      const k = smooth(1.4, 2.8, lt);
      let len = 15, al = .45;
      if (key === 'b') { len = hit ? 15 + 22 * k : 15; al = hit ? .5 + .5 * k : .45 - .28 * k; vg.strokeStyle = hit ? `rgba(255,${190 - 20 * k | 0},${150 - 60 * k | 0},${al * a})` : `rgba(191,220,255,${al * a})`; }
      else { const g = gone.has(i); al = g ? .5 * (1 - k * .86) : .85; len = g ? 15 * (1 - .75 * k) : 15; vg.strokeStyle = g ? `rgba(255,255,255,${al * a})` : `rgba(255,190,130,${al * a})`; }
      vg.lineWidth = 1.4; vg.beginPath(); vg.moveTo(x, by + len / 2 * a); vg.lineTo(x, by - len / 2 * a); vg.stroke();
    }
  } else {                                                             // 0.48% of the distance
    const a = easeOut((lt - .4) / 2), L = 2 * half * a;
    vg.lineWidth = 1.2; vg.strokeStyle = 'rgba(191,220,255,.28)'; vg.beginPath(); vg.moveTo(cx - half, by); vg.lineTo(cx - half + L, by); vg.stroke();
    const k = smooth(1.8, 3, lt), w = 2 * half * .0048, x = cx + half * .31;
    vg.fillStyle = `rgba(255,190,130,${k})`; vg.shadowColor = 'rgba(255,170,100,.9)'; vg.shadowBlur = 18 * k; vg.fillRect(x, by - 15 * k, w, 30 * k); vg.shadowBlur = 0;
    vg.font = '500 10px "SF Mono",Menlo,monospace'; vg.textAlign = 'center'; vg.fillStyle = `rgba(255,205,160,${k})`; vg.fillText('0.48% OF THE DISTANCE', x, by - 28);
  }
}
const gone = new Set(Array.from({ length: 100 }, (_, i) => i).sort((p, q) => hsh(p, 8.8) - hsh(q, 8.8)).slice(0, 64));
/* =====================================================================
   THE PROTOTYPE · recordings of the live website, unaltered, on a slab of glass
   ===================================================================== */
const CLIPS = {}, CLIP_IDS = ['map', 'era5', 'sandbox', 'proof', 'replay', 'layer', 'live'];
function buildProto() {
  for (const id of CLIP_IDS) {
    const el = document.createElement('div'), v = document.createElement('video');
    el.className = 'slab'; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = blobURL(id, 'video/mp4');
    el.append(v); $('proto').append(el); CLIPS[id] = { el, v };
  }
}
const AR = 2938 / 1850, AR_OF = { live: 2858 / 1644 };
function slabSize() {
  const fh = innerHeight - 2 * parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar') || 0);
  const w = Math.min(innerWidth * .80, fh * .765 * AR); return { w, h: w / AR, fh };
}
function syncVideo(c, target, play) {
  const d = c.v.duration || 0, t = d ? Math.min(target, d - .06) : target;
  if (c.v.readyState < 1) return;
  if (Math.abs(c.v.currentTime - t) > (play ? .28 : .03) && !c.v.seeking) c.v.currentTime = Math.max(0, t);
  if (play && target < d - .1) { if (c.v.paused) c.v.play().catch(() => {}); } else if (!c.v.paused) c.v.pause();
}
function zoomAt(Z, lt) {
  if (!Z) return [1, .5, .5];
  let a = Z[0], b = Z[Z.length - 1];
  for (let i = 1; i < Z.length; i++) if (lt <= Z[i][0]) { a = Z[i - 1]; b = Z[i]; break; } else a = b;
  if (lt <= Z[0][0]) b = a = Z[0];
  const k = a === b ? 0 : ease((lt - a[0]) / (b[0] - a[0]));
  return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)];
}
function place(c, w, h, tf, op, gl, hot) {
  const s = c.el.style;
  s.width = w.toFixed(1) + 'px'; s.height = h.toFixed(1) + 'px'; s.marginLeft = (-w / 2).toFixed(1) + 'px'; s.marginTop = (-h / 2).toFixed(1) + 'px';
  s.transform = tf; s.opacity = op.toFixed(3); s.visibility = op > .004 ? 'visible' : 'hidden'; s.setProperty('--gl', gl.toFixed(2)); c.el.classList.toggle('hot', !!hot);
}
let protoOn = null;
const clearFilters = () => { for (const id of CLIP_IDS) CLIPS[id].el.style.filter = CLIPS[id].el.style.boxShadow = ''; };
function protoTick(i, lt, playing) {
  const s = SHOTS[i], on = !!s.clip || s.id === 'wall', P = $('proto');
  if (s.id !== 'wall' && bmOn) { drawBeams(null, 0); clearFilters(); }
  if (on !== protoOn) { P.classList.toggle('on', on); P.style.opacity = on ? 1 : 0; protoOn = on; }
  const nx = SHOTS[i + 1]; if (nx && nx.clip && playing) syncVideo(CLIPS[nx.clip], nx.from || 0, false);
  if (!on) { for (const id of CLIP_IDS) { const c = CLIPS[id]; if (!c.v.paused) c.v.pause(); c.el.style.visibility = 'hidden'; } return; }
  const { w, h, fh } = slabSize();
  if (s.clip) {
    const ar = AR_OF[s.clip] || AR, w = Math.min(innerWidth * .80, fh * .765 * ar), h = w / ar;
    for (const id of CLIP_IDS) if (id !== s.clip) { const c = CLIPS[id]; c.el.style.visibility = 'hidden'; if (!c.v.paused) c.v.pause(); }
    const c = CLIPS[s.clip], a = easeOut(lt / 1.5), o = ease(clamp((lt - (s.d - .7)) / .7)), first = s.id === 'p_map', sg = first ? 0 : (i % 2 ? 1 : -1);
    const [z, fx, fy] = zoomAt(s.zoom, lt);
    syncVideo(c, (s.from || 0) + lt, playing);
    const ry = sg * (1 - a) * 34 + Math.sin(lt * .42) * 1.6 - sg * o * 10, rx = (1 - a) * (first ? 38 : 9) + Math.cos(lt * .37) * .9;
    const tz = lerp(first ? -2600 : -520, 0, a) + o * 260, y = -fh * .075 + (first ? (1 - a) * fh * .1 : 0);
    place(c, w, h, `translate3d(${(sg * (1 - a) * w * .22).toFixed(1)}px,${y.toFixed(1)}px,${tz.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`, smooth(0, .5, lt) * (1 - o), 1 - a, s.id === 'p_proof' && lt > 5.2);
    const tx = clamp(fx * z - .5, 0, z - 1), ty = clamp(fy * z - .5, 0, z - 1);
    c.v.style.transform = `translate(${(-tx * w).toFixed(1)}px,${(-ty * h).toFixed(1)}px) scale(${z.toFixed(4)})`;
    return;
  }
  const O = ease(clamp((lt - (s.d - .9)) / .9));                        // the wall: every screen at once, all running
  const order = ['live', 'map', 'proof', 'era5', 'replay', 'sandbox', 'layer'], slot = { live: [0, 0], map: [-1, -1], proof: [1, -1], era5: [-1, 0], replay: [1, 0], sandbox: [-1, 1], layer: [1, 1] }, rects = [];
  order.forEach((id, n) => {
    const c = CLIPS[id], [col, row] = slot[id], d0 = .08 * n, a = easeOut((lt - d0) / 1.8), big = id === 'live', ar = AR_OF[id] || AR, W = w * (big ? .60 : .305), H = W / ar, sh = w * .305 / AR;
    const cv = c.v.duration || 9; syncVideo(c, ((big ? 4.6 : 1.2) + lt) % Math.max(4, cv - .3), playing);
    c.v.style.transform = 'none';
    const sway = Math.sin(lt * .5) * 3.2, push = lerp(-380, 20, ease(lt / s.d)), lit = smooth(.9 + n * .22, 1.35 + n * .22, lt) * (.9 + .1 * Math.sin(lt * 23 + n * 2) * Math.exp(-Math.max(0, lt - 1.1 - n * .22) * 3));
    const x = col * (w * .30 + w * .1525 + w * .035), y = row * sh * 1.10 - fh * .075;
    place(c, W, H, `translateZ(${push.toFixed(1)}px) rotateY(${sway.toFixed(2)}deg) translate3d(${x.toFixed(1)}px,${(y + (1 - a) * 60).toFixed(1)}px,${(-(1 - a) * 1200 + Math.abs(col) * 60).toFixed(1)}px) rotateY(${(-col * 15).toFixed(1)}deg)`, smooth(0, .6, lt - d0) * (1 - O), .25, false);
    c.el.style.filter = `brightness(${lerp(.22, big ? 1.30 : 1.22, lit).toFixed(3)}) contrast(${lerp(1, 1.04, lit).toFixed(3)})`; c.el.style.boxShadow = `0 0 0 1px rgba(255,246,232,${(.10 + .34 * lit).toFixed(2)}),0 -6px 46px rgba(255,240,216,${(.26 * lit).toFixed(2)}),0 44px 110px -24px #000`;
    rects.push([c.el, lit * (1 - O), big]);
  });
  drawBeams(rects, lt);
}
/* spotlights: a soft cone from above onto each screen */
let BM = null, bmOn = false;
function drawBeams(rects, lt) {
  if (!BM) { BM = document.createElement('canvas'); BM.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:1;pointer-events:none;mix-blend-mode:screen;filter:blur(7px)'; document.body.append(BM); }
  const r = Math.min(devicePixelRatio || 1, window.HQ ? 1.5 : 1), W = innerWidth, H = innerHeight, g = BM.getContext('2d');
  if (BM.width !== (W * r | 0) || BM.height !== (H * r | 0)) { BM.width = W * r | 0; BM.height = H * r | 0; }
  g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H); bmOn = !!rects; if (!rects) return;
  g.globalCompositeOperation = 'lighter';
  rects.forEach(([el, l, big], n) => { if (l < .01) return; const b = el.getBoundingClientRect(), cx = (b.left + b.right) / 2, cy = b.top + b.height * .45, sx = lerp(W / 2, cx, .90) + Math.sin(lt * .45 + n * 1.7) * 7, top = -H * .10;
    for (const [m, al] of [[1.25, .05], [1.0, .06], [.72, .06], [.42, .05]]) { const hw = (b.width * .58) * m, q = g.createLinearGradient(sx, top, cx, b.bottom + b.height * .25); q.addColorStop(0, `rgba(255,246,230,${(al * 2.6 * l).toFixed(3)})`); q.addColorStop(.5, `rgba(255,242,222,${(al * 1.1 * l).toFixed(3)})`); q.addColorStop(1, 'rgba(255,238,216,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(sx - 10 * m, top); g.lineTo(sx + 10 * m, top); g.lineTo(cx + hw, b.bottom + b.height * .25); g.lineTo(cx - hw, b.bottom + b.height * .25); g.closePath(); g.fill(); }
    const p = g.createRadialGradient(cx, cy, b.width * .2, cx, cy, b.width * .80); p.addColorStop(0, `rgba(255,243,224,${((big ? .15 : .30) * l).toFixed(3)})`); p.addColorStop(.55, `rgba(255,243,224,${((big ? .07 : .13) * l).toFixed(3)})`); p.addColorStop(1, 'rgba(255,243,224,0)'); g.fillStyle = p; g.fillRect(cx - b.width, cy - b.width, b.width * 2, b.width * 2); });
  g.globalCompositeOperation = 'source-over';
}

/* =====================================================================
   LOOP · INPUT · BOOT
   ===================================================================== */
let clockT = 0, lastNow = 0, avgDt = 1 / 60, qTimer = 0, slow = 0, fast = 0, nDt = 0, errs = 0, started = false, paused = false, idleT = 0;
function reset() {
  lastShot = -1; aPrevShot = -1; nextBeat = 0; capKey = ''; statCard = ''; hideCap(); showLayer(''); flash = ab = shake = 0; orgIdx = -1;
}
function seek(t) { clockT = clamp(t, 0, TOTAL - .01); reset(); }
function setPaused(p) {
  if (!started) return; paused = p; document.body.classList.toggle('paused', p);
  if (AC) { if (p) AC.suspend(); else AC.resume(); }
}
function start() {
  if (started) return; started = true; initAudio(); $('gate').classList.add('off'); document.body.classList.remove('idle'); seek(0);
}
const IDLE = SHOTS.find(s => s.id === 'title');
function frame(now) {
  if (!running) return;
  const dt = clamp((now - lastNow) / 1000, 0, .1); lastNow = now;
  try {
    if (!started) {                                                    // behind the opening card
      idleT += dt; if (idleT > .25) warmUp(); if (window.__autoplay && warmK >= WARM.length) { window.__autoplay = false; startedAt = performance.now(); start(); } flash = ab = shake = 0; render(IDLE.t + 2 + (1 - Math.cos(idleT * .12)) * 1.4, dt);
    } else {
      if (!paused) clockT = Math.min(TOTAL - .01, clockT + dt);
      const t = clockT, i = shotAt(t), lt = t - SHOTS[i].t;
      render(t, dt); protoTick(i, lt, !paused); textTick(i, lt);
      if (!paused) audioTick(i, lt);
      $('bar').style.width = (100 * t / TOTAL).toFixed(2) + '%';
    }
    errs = Math.max(0, errs - 1);
  } catch (e) { console.error(e); if (++errs > 30) { fail(e); return; } }
  avgDt = lerp(avgDt, dt, .05); qTimer += dt;                          // sharpness first: only ease off if the computer really struggles, and recover after
  if (!document.hidden && dt < .099 && started && !paused) { nDt++; if (dt > 1 / 42) slow++; else if (dt < 1 / 50) fast++; }
  if (qTimer > 3) {
    if (nDt > 30 && slow > nDt * .6) { if (++badRuns === 2 && parent !== window) parent.postMessage({ film: 'slow', t: clockT }, location.origin); } else if (nDt > 30) badRuns = 0;
    if (nDt > 40 && slow > nDt * .6 && QUALITY > .74) { QUALITY = Math.max(.72, QUALITY - .1); resize(); }
    else if (nDt > 100 && fast > nDt * .96 && QUALITY < 1 && slow < 2) { QUALITY = Math.min(1, QUALITY + .06); resize(); }
    qTimer = 0; slow = fast = nDt = 0;
  }
  requestAnimationFrame(frame);
}
$('gate').addEventListener('click', start);
let badRuns = 0, startedAt = 0; addEventListener('pointerdown', () => { if (AC && started && !paused && AC.state === 'suspended') AC.resume(); }, true); $('gate').addEventListener('click', () => { startedAt = performance.now(); });
addEventListener('click', e => { if (started && performance.now() - startedAt > 500 && !e.target.closest('a')) setPaused(!paused); });
let hideCur = 0;
addEventListener('pointermove', () => { if (!started) return; document.body.style.cursor = 'default'; clearTimeout(hideCur); hideCur = setTimeout(() => { document.body.style.cursor = 'none'; }, 1200); });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'f') {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    else if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    return;
  }
  if (!started) { if (k === ' ' || k === 'enter') { e.preventDefault(); start(); } return; }
  if (k === ' ') { e.preventDefault(); setPaused(!paused); }
  else if (k === 'r') { setPaused(false); seek(0); }
  else if (k === 'arrowright') seek(clockT + 5);
  else if (k === 'arrowleft') seek(clockT - 5);
});
(function boot() {
  if (!gl) return;
  try {
    initGL(); buildFlights(); buildProto();
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ovlTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    running = true; lastNow = performance.now(); reset(); requestAnimationFrame(frame);
  } catch (e) { fail(e); }
})();
