{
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
     Every strike lands slightly differently, so repeats never sound copied. */
  function strike(pitch, level, ring = 1, at = 0) {
    const t = ctx.currentTime + at, f = pitch * (0.975 + Math.random() * 0.05), hit = level * (0.8 + Math.random() * 0.4);
    for (const [ratio, loud, decay] of [[1, 1, .11], [1.73, .5, .075], [2.41, .3, .05], [3.27, .13, .03]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), d = decay * ring;
      o.frequency.value = f * ratio * (0.994 + Math.random() * 0.012);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(hit * loud * (0.7 + Math.random() * 0.6), t + 0.0015);
      g.gain.setTargetAtTime(0, t + 0.0015, d / 3);
      o.connect(g).connect(out); o.start(t); o.stop(t + d * 2.5);
    }
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();   // the touch itself
    s.buffer = hiss; b.type = "bandpass"; b.frequency.value = pitch * 1.6; b.Q.value = .8;
    g.gain.setValueAtTime(hit * .5, t); g.gain.setTargetAtTime(0, t, 0.0025);
    s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + 0.03);
  }
  const PITCH = [2150, 2420, 1930, 2290, 2560, 2040, 2680, 2180, 2480];   // no two tiles are fired alike
  let last = 0, busy = 0;
  return {
    get on() { return on; },
    toggle() { on = !on; wake(); try { localStorage.setItem("sound", on ? "on" : "off"); } catch {} this.press(); },
    wake,
    hover(i) {                                      // brushing across many tiles gets quieter, not louder
      const now = performance.now();
      if (!on || !ctx || ctx.state !== "running" || now - last < 70) return;
      busy = busy * Math.exp((last - now) / 900) + 1; last = now;
      strike(PITCH[i % PITCH.length] * 1.12, 0.02 / Math.sqrt(busy), .7);
    },
    press(i = 0) { return play(() => strike(PITCH[i % PITCH.length], 0.06)); },
    open(i)  { play(() => strike(PITCH[i % PITCH.length] * 1.34, 0.022, 1.7, 0.09)); },          // free of the wall, it rings a little longer
    land(i)  { play(() => { strike(PITCH[i % PITCH.length] * .8, 0.06, .8); strike(PITCH[i % PITCH.length] * .93, 0.026, .6, 0.055); }); }   // set down: clink, then settle
  };
})();

/* ---------- Tiles ---------- */
const grid = $("#tiles"), panel = $("#panel");
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);

TILES.forEach((t, i) => {
  const tile = el(t.link ? "a" : "button", { className: "tile " + (t.size === "wide" ? "wide" : "small"), id: "tile-" + t.id });
  if (t.link) tile.href = t.link; else { tile.type = "button"; tile.setAttribute("aria-haspopup", "dialog"); }
  tile.dataset.type = t.type;
  const cap = el("span", { className: "cap" });
  if (t.image) cap.append(el("img", { src: t.image, alt: "", draggable: false }));
  const label = el("span", { className: "label" });
  label.append(el("b", { textContent: t.title + (t.link ? " ↗" : "") }));
  if (t.note) label.append(el("i", { textContent: t.note }));
  cap.style.setProperty("--at", `${-(i * 337 % 900)}px ${-(i * 211 % 900)}px`);   // each tile cut from a different patch of glaze
  cap.append(label); tile.append(cap); grid.append(tile);

  tile.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") sound.hover(i); });
  tile.addEventListener("focus", () => { if (tile.matches(":focus-visible")) sound.hover(i); });
  if (!t.link) tile.addEventListener("click", () => openTile(t, tile));
});

/* A tap on a tile. On touch it waits a moment, so scrolling past doesn't count. */
for (const type of ["pointerdown", "pointerup", "touchend", "click", "keydown"])
  document.addEventListener(type, e => { if (type !== "pointerdown" || e.pointerType !== "touch") sound.wake(); }, true);

let pressed = null, sounded = false, downAt = 0, timer = 0;
function goDown(k) { k.classList.add("down"); downAt = performance.now(); sounded = sound.press([...grid.children].indexOf(k) + 1); }
function goUp(k) {                                  // stay down long enough to be seen
  setTimeout(() => k.classList.remove("down"), Math.max(0, 110 - (performance.now() - downAt)));
}
document.addEventListener("pointerdown", e => {
  const k = e.target.closest(".tile, .key");
  if (!k || e.button) return;
  pressed = k; sounded = false; clearTimeout(timer);
  if (e.pointerType === "touch") timer = setTimeout(() => goDown(k), 60); else goDown(k);
});
for (const type of ["pointerup", "pointercancel"]) document.addEventListener(type, () => {
  clearTimeout(timer);
  if (pressed) goUp(pressed);
});
document.addEventListener("click", e => {
  const k = e.target.closest(".tile, .key");
  if (!k) return;
  if (pressed !== k || !sounded) { goDown(k); goUp(k); }   // a quick tap, or the keyboard
  pressed = null;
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

/* The light in the glaze: reflections slide as you scroll or move the mouse. */
let mouse = .5, queued = false;
function shine() {
  queued = false;
  const caps = [...document.querySelectorAll(".tile:not([hidden]) .cap")], spots = caps.map(c => c.getBoundingClientRect());
  caps.forEach((c, i) => {
    const s = spots[i];
    if (s.bottom < -100 || s.top > innerHeight + 100) return;
    const v = (s.left + s.width / 2) / innerWidth * -14 + (s.top / innerHeight - .4) * 34 + (mouse - .5) * 22;
    c.style.setProperty("--light", v.toFixed(2) + "%");
  });
}
const relight = () => { if (!queued) { queued = true; requestAnimationFrame(shine); } };
addEventListener("scroll", relight, { passive: true }); addEventListener("resize", relight);
addEventListener("pointermove", e => { if (e.pointerType === "mouse" && !panel.open) { mouse = e.clientX / innerWidth; relight(); } });
relight();

/* ---------- Opening and closing ---------- */
const still = matchMedia("(prefers-reduced-motion: reduce)");
let from = null, closing = false;
const setHash = h => { try { history.replaceState(null, "", h || location.pathname + location.search); } catch {} };

/* Picking a tile up. Only position, size and fade change, which phones can animate smoothly.
   p = 0 lying in the grid, p = 1 held in front of you. */
const mover = $("#mover"), sheet = $("#sheet"), veil = $("#veil");
const clamp = x => Math.min(1, Math.max(0, x));
const spring = t => (1 - Math.exp(-7 * t) * (1 + 7 * t)) / (1 - Math.exp(-7) * 8);          // rigid and weighty: no bounce
const settle = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;                       // lowered back into place
let ghost = null, running = [], pathP = null, start = 0;

function carry(up) {
  const ms = still.matches ? 1 : up ? 620 : 420;
  let first = up ? 0 : 1;
  if (!up && pathP) first = clamp(pathP(clamp((performance.now() - start) / 620)));       // closed while still rising
  running.forEach(a => a.cancel());
  const a = from.querySelector(".cap").getBoundingClientRect(), b = mover.getBoundingClientRect();
  const art = $("#panel-art").getBoundingClientRect(), hold = art.height ? art : b;           // photo stays lined up with photo
  const ax = a.x + a.width / 2, ay = a.y + a.height / 2, bx = b.x + b.width / 2, by = hold.y + hold.height / 2;
  mover.style.transformOrigin = `50% ${by - b.y}px`;
  if (!ghost) { ghost = from.querySelector(".cap").cloneNode(true); ghost.classList.add("ghost"); panel.insertBefore(ghost, mover); }
  Object.assign(ghost.style, { left: a.x + "px", top: a.y + "px", right: "auto", bottom: "auto", width: a.width + "px", height: a.height + "px" });
  const lean = Math.max(-1, Math.min(1, (bx - ax) / 300)) * 1.4 || .7;
  const g = [], m = [], v = [], words = [], N = 36;
  pathP = up ? spring : null;
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = i === N ? (up ? 1 : 0) : up ? spring(t) : first * (1 - settle(t)), q = clamp(p);
    const w = a.width + (b.width - a.width) * p, arc = Math.sin(Math.PI * q);
    const x = ax + (bx - ax) * p, y = ay + (by - ay) * p - 14 * arc, turn = `rotate(${(lean * arc).toFixed(3)}deg)`;
    g.push({ transform: `translate(${x - ax}px, ${y - ay}px) ${turn} scale(${w / a.width})`, opacity: 1 - clamp((q - .45) / .35) });
    m.push({ transform: `translate(${x - bx}px, ${y - by}px) ${turn} scale(${w / b.width})`, opacity: clamp((q - .12) / .4) });
    v.push({ opacity: q });
    words.push({ opacity: clamp((q - .6) / .4) });                                           // words arrive last
  }
  const how = { duration: ms, easing: "linear", fill: "both" };
  running = [ghost.animate(g, how), mover.animate(m, how), veil.animate(v, how), $("#panel-text").animate(words, how), $("#close").animate(words, how)];
  start = performance.now();
  return running[1].finished;
}
function youtube(url) {
  const m = String(url).match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/);
  return m && "https://www.youtube-nocookie.com/embed/" + m[1];
}
function openTile(t, tile) {
  if (panel.open) return;
  const art = $("#panel-art"), text = $("#panel-text"), film = t.video && youtube(t.video);
  art.replaceChildren(); text.replaceChildren();
  if (film) art.append(el("iframe", { src: film, title: t.title, allowFullscreen: true, referrerPolicy: "strict-origin-when-cross-origin" }));
  else if (t.image) art.append(el("img", { src: t.image, alt: t.alt || "" }));
  text.append(el("h2", { id: "panel-title", textContent: t.title }));
  if (t.date) {
    const p = el("p");
    p.append(el("time", { dateTime: t.date, textContent: new Date(t.date + "T12:00").toLocaleDateString("en-US", { dateStyle: "long" }) }));
    text.append(p);
  }
  (t.body || []).forEach(b => text.append(typeof b === "string" ? el("p", { textContent: b }) : el("img", { src: b.image, alt: b.alt || "", loading: "lazy" })));
  from = tile;
  panel.showModal(); $("#panel-scroll").scrollTop = 0;
  sheet.style.transform = "";
  sound.open(TILES.indexOf(t)); setHash("#" + t.id);
  carry(true).then(() => { if (!closing) { running.forEach(a => a.cancel()); running = []; pathP = null; ghost?.remove(); ghost = null; } }, () => {});
  tile.classList.add("held");
}
async function closeTile() {
  if (!panel.open || closing) return;
  closing = true; sheet.style.transform = "";
  try { await carry(false); } catch {}
  from.classList.remove("held");
  panel.close(); $("#panel-art").replaceChildren();  // also stops a playing video
  running.forEach(a => a.cancel()); running = []; pathP = null; ghost?.remove(); ghost = null;
  const landed = from; sound.land([...grid.children].indexOf(landed)); landed.classList.add("down"); setTimeout(() => landed.classList.remove("down"), 90);
  setHash(""); closing = false;
}
$("#close").addEventListener("click", closeTile);
panel.addEventListener("cancel", e => { e.preventDefault(); closeTile(); });
panel.addEventListener("click", e => { if (e.target === panel || e.target === veil) closeTile(); });
/* The held tile tips a little toward the mouse. */
panel.addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse" || still.matches || closing || $("#panel-art iframe")) return;
  sheet.style.transform = `rotateX(${(.5 - e.clientY / innerHeight) * 3}deg) rotateY(${(e.clientX / innerWidth - .5) * 3}deg)`;
  sheet.style.setProperty("--light", (e.clientX / innerWidth - .5) * 16 + "%");
});
/* The page behind stays put while a tile is up. */
for (const type of ["wheel", "touchmove"]) panel.addEventListener(type, e => {
  const s = $("#panel-scroll");
  if (!(e.touches?.length > 1) && (!s.contains(e.target) || s.scrollHeight <= s.clientHeight)) e.preventDefault();
}, { passive: false });

/* ---------- Filters and the sound switch ---------- */
$("#filters").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  document.querySelectorAll("#filters button").forEach(x => x.setAttribute("aria-pressed", x === b));
  document.querySelectorAll(".tile").forEach(t => t.hidden = b.dataset.type !== "all" && t.dataset.type !== b.dataset.type);
  relight();
});
const soundKey = $("#sound");
function showSound() { soundKey.textContent = sound.on ? "Sound on" : "Sound off"; soundKey.setAttribute("aria-pressed", sound.on); }
soundKey.addEventListener("click", () => { sound.toggle(); showSound(); });
document.addEventListener("keydown", e => {
  if (e.key.toLowerCase() === "m" && !e.metaKey && !e.ctrlKey && !e.altKey) { sound.toggle(); showSound(); }
});
showSound();

/* A link such as benhaimturner.com/#flywheel opens that tile. */
function fromHash() {
  const t = TILES.find(t => "#" + t.id === location.hash);
  if (t && !t.link) openTile(t, $("#tile-" + t.id));
}
fromHash(); addEventListener("hashchange", fromHash);
}
