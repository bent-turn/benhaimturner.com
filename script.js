{
/* ============================================================
   HOW IT ALL FEELS. Try values live at benhaimturner.com/#tune,
   press Copy there, and paste the result over this list.
   ============================================================ */
const FEEL = {
  // opening and closing
  time: 800,        // length of the move, in milliseconds
  kick: 10,         // how hard it accelerates at the start (speed always begins at zero)
  settle: 10,       // how early it is nearly there, leaving a finer slowdown
  closing: 100,     // closing time as a % of opening time
  words: 60,        // % of the way up before the words appear
  // touch
  swell: 2.2,       // % bigger under the mouse
  press: 1.2,       // % smaller while pressed
  quick: 140,       // milliseconds for both of those
  tilt: 3,          // degrees an open tile leans toward the mouse
  // idle drift
  drift: 100,       // % distance
  sway: 3,          // seconds from one side to the other
  // look
  corner: 8,        // corner radius
  gap: 28,          // space between squares
  size: 250,        // smallest a square gets before a column is dropped (computers)
  stage: 480,       // height of the space above the tiles
  line: 100,        // % outline strength
  fade: 84,         // % the page fades behind an open tile
  // sound
  volume: 100, pitch: 100, ring: 100, hover: 100, variety: 100      // all %
};
const feel = { ...FEEL };
try { const kept = JSON.parse(localStorage.getItem("feel") || "{}"); for (const k in FEEL) if (Number.isFinite(kept[k]) && !(k === "stage" && kept[k] === 320) && !(k === "gap" && kept[k] === 18)) feel[k] = kept[k]; } catch {}
function dress() {                                  // hand the values to the stylesheet
  const set = (k, v) => document.documentElement.style.setProperty(k, v);
  set("--space", feel.gap + "px"); set("--size", feel.size + "px"); set("--stage", feel.stage + "px"); set("--corner", feel.corner + "px"); set("--rule", `rgb(24 32 58 / ${feel.line * .0016})`);
  set("--veil", feel.fade / 100); set("--swell", 1 + feel.swell / 100); set("--press", 1 - feel.press / 100); set("--quick", feel.quick + "ms");
  set("--drift", feel.drift / 100); set("--sway", feel.sway + "s");
}
dress();

const $ = s => document.querySelector(s);

/* ---------- Sound: made in the browser, no audio files ----------
   VOLUME turns everything up or down together (0 to 2). */
const VOLUME = 1;
const sound = (() => {
  let ctx, out, hiss, on = true;
  try { on = localStorage.getItem("sound") !== "off"; } catch {}

  const phone = matchMedia("(hover: none)").matches;
  // Browsers keep a page silent until it is tapped, clicked or typed on. Safari only accepts
  // the request from directly inside that event, so wake() runs on every one of them.
  function wake() {
    if (!on || (ctx && ctx.state === "running")) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      out = ctx.createGain(); out.gain.value = VOLUME * (phone ? 1.6 : 1); 
      const soft = ctx.createBiquadFilter(); soft.type = "lowpass"; soft.frequency.value = 7500; out.connect(soft).connect(ctx.destination);
      hiss = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.05), ctx.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ctx.createBufferSource();             // one silent sample opens the speaker on iPhone
    s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0);
    const p = ctx.resume(); if (p) p.catch(() => {});
  }
  // Plays now, or as soon as the page is allowed to. Returns true if it played at once.
  function play(fn) {
    if (!on || !ctx) return false;
    if (ctx.state === "running") { fn(); return true; }
    const asked = performance.now();
    const go = () => {
      if (ctx.state !== "running") return;
      ctx.removeEventListener("statechange", go);
      if (performance.now() - asked < 400) fn();
    };
    ctx.addEventListener("statechange", go);
    return false;
  }
  /* One fingernail tap on a glazed tile. A small stiff plate rings at a few unrelated
     pitches at once, the high ones dying first, all gone in a fraction of a second.
       Every strike differs by a hair, so repeats never sound copied. lands slightly differently, so repeats never sound copied. */
  function strike(pitch, level, ring = 1, at = 0) {
    ring *= feel.ring / 100; pitch *= feel.pitch / 100; level *= feel.volume / 100;
    const t = ctx.currentTime + at, v = feel.variety / 100, near = by => 1 + (Math.random() * 2 - 1) * by * v, f = pitch * near(0.003), hit = level * near(0.04);
    for (const [ratio, loud, decay] of [[1, 1, .045], [1.73, .5, .032], [2.41, .3, .022], [3.27, .13, .014]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), d = decay * ring;
      o.frequency.value = f * ratio * near(0.001);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(hit * loud * near(0.05), t + 0.0015);
      g.gain.setTargetAtTime(0, t + 0.0015, d / 3);
      o.connect(g).connect(out); o.start(t); o.stop(t + d * 2.5);
    }
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();   // the touch itself
    s.buffer = hiss; b.type = "bandpass"; b.frequency.value = pitch * 1.6; b.Q.value = .8;
    g.gain.setValueAtTime(hit * .5, t); g.gain.setTargetAtTime(0, t, 0.0025);
    s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + 0.03);
  }
  /* Every tile is nearly, but not exactly, the same note: at most 1% either side. */
  const LEAN = [0, .6, -.7, .3, 1, -.4, .8, -1, -.2];
  const note = (i = 0) => 2250 * (1 + LEAN[i % LEAN.length] * .01 * feel.variety / 100);
  let last = 0, busy = 0;
  return {
    get on() { return on; },
    toggle() { on = !on; wake(); try { localStorage.setItem("sound", on ? "on" : "off"); } catch {} this.press(); },
    wake,
    hover(i) {                                      // brushing across many tiles gets quieter, not louder
      const now = performance.now();
      if (!on || !ctx || ctx.state !== "running" || now - last < 70) return;
      busy = busy * Math.exp((last - now) / 900) + 1; last = now;
      strike(note(i), 0.02 * feel.hover / 100 / Math.sqrt(busy), .7);
    },
    press(i = 0) { return play(() => strike(note(i), 0.06)); },
    land(i)  { last = performance.now() + feel.time * feel.closing / 100 + 150; play(() => strike(note(i) * .97, 0.06)); }                          // set back down
  };
})();

/* ---------- The gallery ---------- */
const still = matchMedia("(prefers-reduced-motion: reduce)");
const grid = $("#tiles"), panel = $("#panel");
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);

const tubeId = url => (String(url).match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/) || [])[1];
const thumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
/* Everything a tile opens to, cover first. */
function slidesOf(t) {
  const rest = [...(t.video ? [{ video: t.video }] : []), ...(t.media || [])].map(x => typeof x === "string" ? { image: x } : x).filter(x => x.image || x.model || tubeId(x.video));
  return t.image ? [{ image: t.image, alt: t.alt }, ...rest] : rest;
}
const coverOf = t => { const s = slidesOf(t)[0]; return s ? s.image || (s.video && thumb(tubeId(s.video))) || "" : ""; };
const when = d => { const [y, m, day] = d.split("-").map(Number); return new Date(y, (m || 1) - 1, day || 1).toLocaleDateString("en-US", { year: "numeric", month: m ? "short" : undefined }); };

const tiles = TILES.map((t, i) => {
  const item = el("div", { className: "item" }), tile = el(t.link ? "a" : "button", { className: "tile", id: "tile-" + t.id });
  if (t.link) tile.href = t.link; else { tile.type = "button"; tile.setAttribute("aria-haspopup", "dialog"); }
  tile.setAttribute("aria-label", t.title);
  item.dataset.type = t.type;
  const cap = el("span", { className: "cap" }), cover = coverOf(t), name = t.title + (t.link ? " ↗" : "");
  if (cover) cap.append(el("img", { alt: "", draggable: false, decoding: "sync", loading: i > 7 ? "lazy" : "eager", src: cover }));
  else {
    const label = el("span", { className: "label" });
    label.append(el("b", { textContent: name })); cap.append(label);
  }
  if (t.color === "blue") tile.classList.add("blue");
  tile.style.setProperty("--phase", (-(i * 1.7 % 6)).toFixed(1) + "s");             // so they never drift in step
  tile.style.setProperty("--lean", (i % 2 ? -.16 : .16) + "deg");
  tile.append(cap); item.append(tile);
  if (cover) {                                       // the words under a picture
    const words = el("div", { className: "under" });
    words.append(el("b", { textContent: name })); if (t.date) words.append(el("time", { dateTime: t.date, textContent: when(t.date) }));
    if (t.note) words.append(el("p", { textContent: t.note }));
    item.append(words);
  }
  grid.append(item);
  tile.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") sound.hover(i); });
  tile.addEventListener("focus", () => { if (tile.matches(":focus-visible")) sound.hover(i); });
  if (!t.link) tile.addEventListener("click", () => openTile(t, tile));
  return tile;
});

/* ---------- Pictures, videos and models side by side: swipe, arrows, or thumbnails ---------- */
let viewer = false;
function slide(x) {
  const id = tubeId(x.video);
  if (id) {                                          // the player is only loaded once it's asked for
    const box = el("div", { className: "film" });
    const go = el("button", { type: "button", className: "key play", textContent: "Play" });
    go.setAttribute("aria-label", "Play the video");
    go.addEventListener("click", () => box.append(el("iframe", { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`, title: x.alt || "Video", allow: "autoplay; encrypted-media; picture-in-picture; fullscreen", allowFullscreen: true, referrerPolicy: "strict-origin-when-cross-origin" })));
    box.append(el("img", { src: x.image || thumb(id), alt: x.alt || "", decoding: "sync" }), go);
    return box;
  }
  if (x.model) {
    if (!viewer) { viewer = true; document.head.append(el("script", { type: "module", src: "https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js" })); }
    const m = document.createElement("model-viewer");
    for (const [k, v] of Object.entries({ src: x.model, alt: x.alt || "", "camera-controls": "", "auto-rotate": "", "disable-zoom": "", "interaction-prompt": "none", "touch-action": "pan-y", "shadow-intensity": "0", "tone-mapping": "neutral" })) m.setAttribute(k, v);
    return m;
  }
  return el("img", { src: x.image, alt: x.alt || "", decoding: "sync" });
}
/* Fills a box with slides. Returns { at, go } to read and change which one is showing. */
function reelOf(box, slides, moved = () => {}) {
  const reel = el("div", { className: "reel", tabIndex: -1 }), n = slides.length;
  reel.append(...slides.map(slide)); box.replaceChildren(reel);
  let now = 0;
  const go = to => { now = (to + n) % n; reel.scrollTo({ left: now * reel.clientWidth, behavior: still.matches ? "auto" : "smooth" }); moved(now); };
  if (n > 1) for (const [way, sign, name] of [[-1, "←", "Previous"], [1, "→", "Next"]]) {
    const b = el("button", { type: "button", className: "key turn " + (way < 0 ? "back" : "on"), textContent: sign });
    b.setAttribute("aria-label", name); b.addEventListener("click", () => go(now + way)); box.append(b);
  }
  let rest = 0;
  reel.addEventListener("scroll", () => { clearTimeout(rest); rest = setTimeout(() => {
    now = Math.round(reel.scrollLeft / reel.clientWidth) || 0; moved(now);
    [...reel.children].forEach((s, i) => { if (i !== now) s.querySelector?.("iframe")?.remove(); });      // a video left behind stops
  }, 120); }, { passive: true });
  return { at: () => now, go, reel };
}

/* ---------- The space above the tiles ---------- */
const showcase = $("#showcase");
showcase.hidden = !SHOWCASE.length;
SHOWCASE.forEach(f => {
  const frame = el("div", { className: "frame " + (f.size === "wide" ? "broad" : "slim") });
  if (f.items.length) reelOf(frame, f.items.map(x => typeof x === "string" ? { image: x } : x));
  showcase.append(frame);
});

/* A tap on a tile. On touch it waits a moment, so scrolling past doesn't count. */
for (const type of ["pointerdown", "pointerup", "touchend", "click", "keydown"])
  document.addEventListener(type, e => { if (type !== "pointerdown" || e.pointerType !== "touch") sound.wake(); }, true);

let pressed = null, downAt = 0, timer = 0;
function goDown(k) { k.classList.add("down"); downAt = performance.now(); }
function goUp(k) { setTimeout(() => k.classList.remove("down"), Math.max(0, 50 - (performance.now() - downAt))); }
document.addEventListener("pointerdown", e => {
  const k = e.target.closest(".tile, .key");
  if (!k || e.button) return;
  pressed = k; clearTimeout(timer);
  if (e.pointerType === "touch") timer = setTimeout(goDown, 60, k); else goDown(k);
});
for (const type of ["pointerup", "pointercancel"]) document.addEventListener(type, () => {
  clearTimeout(timer);
  if (pressed) goUp(pressed);
  pressed = null;
});
document.addEventListener("click", e => {           // the tink and the movement start together, here
  const k = e.target.closest(".tile, .key");
  if (!k) return;
  if (k.id !== "close") sound.press(tiles.indexOf(k) + 1);
  if (sound.on) buzz();
}, true);
document.addEventListener("contextmenu", e => { if (touch.matches && e.target.closest("button.tile")) e.preventDefault(); });

/* A small tap you can feel. Android has vibrate(); some iPhones tick when a switch control flips. */
const touch = matchMedia("(hover: none)");
const flip = el("label"), flipper = el("input", { type: "checkbox" });
flipper.setAttribute("switch", ""); flip.style.display = "none"; flip.append(flipper); document.head.append(flip);
function buzz() {
  if (!touch.matches) return;
  if (navigator.vibrate) navigator.vibrate(5); else flip.click();
}

/* ---------- Opening and closing ---------- */
let from = null, closing = false;
const setHash = h => { try { history.replaceState(null, "", h || location.pathname + location.search); } catch {} };

/* Speed over time is  t^a * (1 - t)^b : zero at both ends, peaking early. Adding it up gives the position. */
let path = [];
const speed = t => {
  const a = feel.kick <= 10 ? 1.5 - feel.kick * .1 : .5 * .85 ** (feel.kick - 10);       // always above 0, so it never starts already moving
  return t ** a * (1 - t) ** (1 + feel.settle * .8);
};
function shape() {
  const N = 800; let sum = 0; path = [0];
  for (let i = 0; i < N; i++) { for (let k = .5; k < 4; k++) sum += speed((i + k / 4) / N); path.push(sum); }
  path = path.map(v => v / sum);
}
const weigh = t => { const x = t * (path.length - 1), i = Math.floor(x); return i >= path.length - 1 ? 1 : path[i] + (path[i + 1] - path[i]) * (x - i); };
shape();
const clamp = x => Math.min(1, Math.max(0, x)), mix = (a, b, p) => a + (b - a) * p;

/* Picking a tile up. For the trip, a stand-in made of ready-painted layers (.flight) takes over.
   Those layers only slide, scale and fade, which the graphics chip does by itself at the screen's
   full frame rate; nothing is laid out or painted on the way. p = 0 in the grid, p = 1 in front of you. */
const mover = $("#mover"), sheet = $("#sheet"), veil = $("#veil"), artBox = $("#panel-art");
let flight = null, tilt = [0, 0];

function build() {
  const cap = from.querySelector(".cap"), pic = cap.querySelector("img"), art = pic && artBox.querySelector("img"), box = cap.getBoundingClientRect();
  const turn = new DOMMatrix(getComputedStyle(from).transform), size = new DOMMatrix(getComputedStyle(cap).transform).a;
  const W = sheet.offsetWidth, H = sheet.offsetHeight, w = cap.offsetWidth * size, h = cap.offsetHeight * size, s0 = w / W;
  const blue = from.classList.contains("blue"), tall = Math.max(H, h / s0) + 2, round = feel.corner / s0;
  const f = { W, H, w, h, s0, tall, cx: box.x + box.width / 2, cy: box.y + box.height / 2, scroll: -$("#panel-scroll").scrollTop,
              angle: Math.atan2(turn.b, turn.a) * 57.2958, parts: {}, anims: [], held: 0 };
  sheet.style.borderRadius = round + "px";
  const layer = (name, into, css) => { const e = el("div", { className: "layer " + name }); e.style.cssText = css; into.append(e); return f.parts[name] = e; };
  const root = f.root = el("div", { className: "flight" + (blue ? " blue" : "") }); root.setAttribute("aria-hidden", "true");
  const body = layer("body", root, `width:${W}px;height:${tall}px`);
  const top = layer("top", body, `height:${tall}px;border-radius:${round}px`);         // rounds the top corners
  const end = layer("end", top, `height:${tall}px;border-radius:${round}px`);          // rounds the bottom ones, wherever the bottom is
  const inside = layer("inside", end, `height:${tall}px`);
  if (art) {
    f.ph = pic.offsetHeight * size; f.ah = artBox.offsetHeight;
    const nw = pic.naturalWidth || 4, nh = pic.naturalHeight || 3;
    f.zoom = Math.max(w / nw, f.ph / nh) / (Math.max(W / nw, f.ah / nh) * s0);
const shot = pic.cloneNode(); shot.className = "layer shot"; shot.style.cssText = `width:${W}px;height:${f.ah}px`; inside.append(shot); f.parts.shot = shot;
    const at = shown?.at() || 0;
    if (at) {                                        // closing from another picture: it gives way to the cover on the way down
      const other = shown.reel.children[at], still2 = other.tagName === "IMG" ? other : other.querySelector("img");
      const over = layer("over", inside, `height:${f.ah}px`);
      if (still2) over.append(still2.cloneNode());
    }
  }
  const words = layer("words", inside, `height:${tall}px`), real = $("#panel-text"), text = real.cloneNode(true);
  text.classList.add("layer"); text.style.padding = getComputedStyle(real).padding; words.append(text); f.parts.text = text;
  const label = cap.querySelector(".label");
  if (label) {
    const tag = label.cloneNode(true); layer("tag", words, "").append(tag);
    tag.style.cssText = `width:${cap.offsetWidth}px;height:${cap.offsetHeight}px;transform:scale(${size / s0})`;
  }
  const shut = $("#close").cloneNode(true), look = getComputedStyle($("#close"));
  shut.style.cssText = `background:${look.backgroundColor};color:${look.color}`; top.append(shut); f.parts.shut = shut;
  panel.append(root);
  return f;
}
/* Where every layer belongs at p. */
function pose(f, p) {
  const { W, H, tall, s0 } = f, w = mix(f.w, W, p), h = mix(f.h, H, p), s = w / W, long = h / s, from0 = feel.words / 100, seen = clamp((p - from0) / (1 - from0));
  const cx = mix(f.cx, innerWidth / 2, p), cy = mix(f.cy, panel.clientHeight / 2, p), y = v => `translate3d(0px, ${v}px, 0px)`;
  const o = {
    root: { transform: `rotateX(${tilt[0] * p}deg) rotateY(${tilt[1] * p}deg)` },
    body: { transform: `translate3d(${cx}px, ${cy}px, 0px) rotate(${f.angle * (1 - p)}deg) scale(${s}) translate(${-W / 2}px, ${-long / 2}px)` },
    end: { transform: y(long - tall) }, inside: { transform: y(tall - long) },
    text: { opacity: seen, transform: y(f.ah ? 0 : f.scroll) }, shut: { opacity: seen },
    tag: { opacity: 1 - clamp(p / .35), transform: y(f.ah ? 0 : (long - f.h / s0) / 2) }
  };
  if (f.ah) {                                                        // the picture keeps its middle; the plain part slides over its lower edge
    const mid = mix(f.cy - f.h / 2 + f.ph / 2, panel.clientHeight / 2 - H / 2 + f.scroll + f.ah / 2, p) - (cy - h / 2);
    o.shot = { transform: `translate3d(0px, ${mid / s - f.ah / 2}px, 0px) scale(${mix(f.zoom, 1, p)})` };
    if (f.parts.over) o.over = { transform: `translate3d(0px, ${mid / s - f.ah / 2}px, 0px)`, opacity: clamp((p - .35) / .5) };
    o.words = { transform: y(mix(f.ph, f.ah + f.scroll, p) / s) };
  }
  return o;
}
function carry(up, done) {
  if (!flight) { flight = build(); flight.held = up ? 0 : 1; }
  else flight.held = mix(flight.first, flight.last, weigh(clamp((performance.now() - flight.begin) / flight.ms) * flight.cut));   // turned around mid-air
  const f = flight, full = feel.time * (feel.slow || 1) * (up ? 1 : feel.closing / 100);
  let cut = 1;                                       // the last sliver of the settle is under a quarter pixel: stop there so the page is ready sooner
  while (cut > .1 && 1 - weigh(cut - .01) < .0003) cut -= .01;
  f.cut = cut;
  const ms = still.matches ? 1 : full * cut, N = Math.min(260, Math.max(24, Math.round(ms / 4)));
  f.first = f.held; f.last = up ? 1 : 0; f.ms = ms;
  const frames = {}, veils = [];
  for (let i = 0; i <= N; i++) {
    const p = i === N ? f.last : mix(f.first, f.last, weigh(i / N * cut)), o = pose(f, p);
    for (const name in o) (frames[name] ||= []).push(o[name]);
    veils.push({ opacity: p });
  }
  const how = { duration: ms, fill: "both", easing: "linear" }, old = f.anims;
  f.anims = [veil.animate(veils, how)];
  for (const name in frames) if (name === "root" || f.parts[name]) f.anims.push((name === "root" ? f.root : f.parts[name]).animate(frames[name], how));
  old.forEach(a => a.cancel());
  sheet.style.opacity = 0; document.body.classList.add("busy");
  f.begin = performance.now();
  const mine = f.anims[0];
  mine.finished.then(() => { if (flight === f && f.anims[0] === mine) done(f); }, () => {});
}
const later = fn => requestAnimationFrame(() => requestAnimationFrame(fn));
function putAway(f) { f.anims.forEach(a => a.cancel()); f.root.remove(); }

let shown = null;
function openTile(t, tile) {
  if (panel.open) return;
  const text = $("#panel-text"), slides = slidesOf(t), pic = tile.querySelector("img");
  artBox.replaceChildren(); text.replaceChildren(); shown = null;
  if (slides.length) {
    const ratio = slides[0].image && pic?.naturalWidth ? pic.naturalWidth / pic.naturalHeight : slides[0].video ? 16 / 9 : 4 / 3;
    panel.style.setProperty("--ratio", Math.min(2.4, Math.max(.6, ratio)));
    const thumbs = el("div", { className: "thumbs" });
    shown = reelOf(artBox, slides, at => [...thumbs.children].forEach((b, i) => b.setAttribute("aria-current", i === at)));
    if (slides.length > 1) {
      slides.forEach((x, i) => {
        const b = el("button", { type: "button", className: "key" }), src = x.image || (x.video && thumb(tubeId(x.video)));
        b.setAttribute("aria-label", `Show ${i + 1} of ${slides.length}`); b.setAttribute("aria-current", !i);
        b.append(src ? el("img", { src, alt: "" }) : "3D"); b.addEventListener("click", () => shown.go(i)); thumbs.append(b);
      });
      text.append(thumbs);
    }
  } else panel.style.removeProperty("--ratio");
  text.append(el("h2", { id: "panel-title", textContent: t.title }));
  if (t.note || t.date) {
    const p = el("p", { className: "sub", textContent: t.note || "" });
    if (t.date) p.append(t.note ? " · " : "", el("time", { dateTime: t.date, textContent: when(t.date) }));
    text.append(p);
  }
  (t.body || []).forEach(b => text.append(typeof b === "string" ? el("p", { textContent: b }) : el("img", { src: b.image, alt: b.alt || "", loading: "lazy" })));
  from = tile;
  panel.showModal(); $("#panel-scroll").scrollTop = 0;
  sheet.classList.toggle("blue", t.color === "blue");
  setHash("#" + t.id);
  tilt = [0, 0]; mover.style.transform = "";
  carry(true, f => {                                 // hand over to the real card, then clear the stand-in away
    sheet.style.opacity = ""; flight = null; later(() => putAway(f));
  });
  tile.classList.add("held");
}
function closeTile() {
  if (!panel.open || closing) return;
  closing = true; sound.land(tiles.indexOf(from));
  carry(false, f => {
    from.classList.remove("held");                   // the real tile is back first, then the stand-in goes
    later(() => {
      panel.close(); putAway(f); flight = null; shown = null; artBox.replaceChildren();
      sheet.style.opacity = ""; mover.style.transform = ""; document.body.classList.remove("busy");
      setHash(""); closing = false;
    });
  });
}
$("#close").addEventListener("click", closeTile);
panel.addEventListener("cancel", e => { e.preventDefault(); closeTile(); });
panel.addEventListener("click", e => { if (e.target === panel || e.target === veil) closeTile(); });
/* The held tile tips a little toward the mouse. */
panel.addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse" || still.matches || closing || $("#panel-art iframe, #panel-art model-viewer")) return;
  if (flight) return;
  tilt = [(.5 - e.clientY / innerHeight) * feel.tilt, (e.clientX / innerWidth - .5) * feel.tilt];
  mover.style.transform = `rotateX(${tilt[0]}deg) rotateY(${tilt[1]}deg)`;

});
panel.addEventListener("keydown", e => {
  if (!shown || flight || !["ArrowLeft", "ArrowRight"].includes(e.key) || e.target.closest("model-viewer")) return;
  e.preventDefault(); if (shown.reel.children.length > 1) { sound.press(0); shown.go(shown.at() + (e.key === "ArrowLeft" ? -1 : 1)); }
});
/* The page behind stays put while a tile is up. */
for (const type of ["wheel", "touchmove"]) panel.addEventListener(type, e => {
  const s = $("#panel-scroll");
  if (e.target.closest?.(".reel, .thumbs")) return;
  if (!(e.touches?.length > 1) && (!s.contains(e.target) || s.scrollHeight <= s.clientHeight)) e.preventDefault();
}, { passive: false });

/* ---------- Filters and the sound switch ---------- */
$("#filters").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  document.querySelectorAll("#filters button").forEach(x => x.setAttribute("aria-pressed", x === b));
  showcase.hidden = b.dataset.type !== "all" || !SHOWCASE.length;
  document.querySelectorAll(".item").forEach(t => t.hidden = b.dataset.type !== "all" && t.dataset.type !== b.dataset.type);
  scrollTo({ top: 0 });
});
const soundKey = $("#sound");
function showSound() { soundKey.textContent = sound.on ? "Sound on" : "Sound off"; soundKey.setAttribute("aria-pressed", sound.on); }
soundKey.addEventListener("click", () => { sound.toggle(); showSound(); });
document.addEventListener("keydown", e => {
  if (e.key.toLowerCase() === "m" && !e.metaKey && !e.ctrlKey && !e.altKey) { sound.toggle(); showSound(); }
});
showSound();
document.querySelectorAll("#filters button").forEach(b => b.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") sound.hover(0); }));

/* A link such as benhaimturner.com/#project-1 opens that tile. */
function fromHash() {
  if (location.hash === "#tune" && !window.tuner) {
    window.tuner = { FEEL, feel, shape, weigh, speed, dress, tink: soft => { sound.wake(); soft ? sound.hover(0) : sound.press(1); },
      open: () => $("#tile-project-1").click(), close: closeTile, isOpen: () => panel.open };
    document.body.append(el("script", { src: "tune.js?v=18" }));
  }
  const t = TILES.find(t => "#" + t.id === location.hash);
  if (t && !t.link) openTile(t, $("#tile-" + t.id));
}
fromHash(); addEventListener("hashchange", fromHash);
}
