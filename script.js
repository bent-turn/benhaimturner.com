{
/* ============================================================
   HOW TILES MOVE. Try values live at benhaimturner.com/#tune, then put them here.
   time    how long the whole move takes, in milliseconds
   kick    1 to 10: how hard it accelerates at the very start (speed always begins at zero)
   settle  1 to 10: how much of the move is spent slowing into place
   ============================================================ */
const FEEL = { time: 240, kick: 7, settle: 5 };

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
    for (const [ratio, loud, decay] of [[1, 1, .045], [1.73, .5, .032], [2.41, .3, .022], [3.27, .13, .014]]) {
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
    land(i)  { last = performance.now() + feel.time + 150; play(() => strike(PITCH[i % PITCH.length] * .88, 0.06)); }                          // set back down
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
  if (t.image) cap.append(el("img", { src: t.image, alt: "", draggable: false, decoding: "sync" }));
  const label = el("span", { className: "label" });
  label.append(el("b", { textContent: t.title + (t.link ? " ↗" : "") }));
  if (t.note) label.append(el("i", { textContent: t.note }));
  tile.style.setProperty("--phase", (-(i * 1.7 % 6)).toFixed(1) + "s");             // so they never drift in step
  tile.style.setProperty("--lean", (i % 2 ? -1 : 1) * (t.size === "wide" ? .1 : .18) + "deg");
  if (t.color === "blue") tile.classList.add("blue");
  cap.append(label); tile.append(cap); grid.append(tile);

  tile.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") sound.hover(i); });
  tile.addEventListener("focus", () => { if (tile.matches(":focus-visible")) sound.hover(i); });
  if (!t.link) tile.addEventListener("click", () => openTile(t, tile));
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
  if (k.id !== "close") sound.press([...grid.children].indexOf(k) + 1);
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
const still = matchMedia("(prefers-reduced-motion: reduce)");
let from = null, closing = false;
const setHash = h => { try { history.replaceState(null, "", h || location.pathname + location.search); } catch {} };

/* Picking a tile up. One solid plate changes size and place; the picture rides on it and
   nothing is ever see-through. Everything is set together, once per frame, so no part can lag.
   p = 0 lying in the grid, p = 1 held in front of you. */
const mover = $("#mover"), plate = $("#plate"), sheet = $("#sheet"), veil = $("#veil"), artBox = $("#panel-art");
/* Speed over time is  t^a * (1 - t)^b : zero at both ends, peaking early. Adding it up gives the position. */
const feel = { ...FEEL };
try { Object.assign(feel, JSON.parse(localStorage.getItem("feel") || "{}")); } catch {}
let path = [];
const speed = t => t ** (1.5 - feel.kick * .1) * (1 - t) ** (1 + feel.settle * .8);
function shape() {
  const N = 240; let sum = 0; path = [0];
  for (let i = 0; i < N; i++) { for (let k = .5; k < 4; k++) sum += speed((i + k / 4) / N); path.push(sum); }
  path = path.map(v => v / sum);
}
const weigh = t => { const x = t * (path.length - 1), i = Math.floor(x); return i >= path.length - 1 ? 1 : path[i] + (path[i + 1] - path[i]) * (x - i); };
shape();
const clamp = x => Math.min(1, Math.max(0, x)), mix = (a, b, p) => a + (b - a) * p;
let ghost = null, frame = 0, held = 0, plan = null;

function measure() {
  const cap = from.querySelector(".cap"), pic = cap.querySelector("img"), box = cap.getBoundingClientRect();
  const turn = new DOMMatrix(getComputedStyle(from).transform), size = new DOMMatrix(getComputedStyle(cap).transform).a;
  const w = cap.offsetWidth * size, h = cap.offsetHeight * size;
  const a = { w, h, x: box.x + box.width / 2 - w / 2, y: box.y + box.height / 2 - h / 2 };
  const art = pic && artBox.querySelector("img");
  const b = { x: innerWidth / 2 - sheet.offsetWidth / 2, y: panel.clientHeight / 2 - sheet.offsetHeight / 2, w: sheet.offsetWidth, h: sheet.offsetHeight };
  plan = { a, b, art, angle: Math.atan2(turn.b, turn.a) * 57.2958, blue: from.classList.contains("blue") };
  if (art) {
    const ph = pic.offsetHeight * size, ah = artBox.offsetHeight, nw = art.naturalWidth || 4, nh = art.naturalHeight || 3;
    Object.assign(plan, { ph, ah, top: -$("#panel-scroll").scrollTop,
      zoom: Math.max(w / nw, ph / nh) / (Math.max(b.w / nw, ah / nh) * w / b.w) });
  }
}
function pose(p) {
  held = p;
  const { a, b, art, angle, blue } = plan;
  const x = mix(a.x, b.x, p), y = mix(a.y, b.y, p), w = mix(a.w, b.w, p), h = mix(a.h, b.h, p), s = w / b.w;
  let sy = y;
  if (art) {                                                         // keep the middle of the picture on the middle of the picture
    const half = mix(plan.ph, plan.ah, p) / 2, mid = mix(a.y + plan.ph / 2, b.y + plan.top + plan.ah / 2, p);
    sy = mid - (plan.top + plan.ah / 2) * s;
    const trim = Math.max(0, plan.ah / 2 - half / s);
    artBox.style.clipPath = `inset(${trim}px 0px)`;
    art.style.transform = `scale(${mix(plan.zoom, 1, p)})`;
  }
  const round = mix(8, 10, p);
  mover.style.transformOrigin = `${x + w / 2}px ${y + h / 2}px`;
  mover.style.transform = `rotate(${angle * (1 - p)}deg)`;
  plate.style.cssText = `display:block;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${round}px;` +
    `box-shadow:${blue ? "" : "inset 0 0 0 1px var(--rule),"} 0 ${mix(12, 40, p)}px ${mix(28, 70, p)}px ${mix(-18, -34, p)}px rgb(24 32 58 / ${mix(.34, .5, p)})`;
  sheet.style.transform = `translate(${x - b.x}px, ${sy - b.y}px) scale(${s})`;
  const cutTop = (y - sy) / s, cutEnd = b.h - (y + h - sy) / s;
  sheet.style.clipPath = `inset(${Math.max(0, cutTop)}px 0px ${Math.max(0, cutEnd)}px round ${round / s}px)`;
  ghost.style.transform = `translate(${x}px, ${art ? y + mix(0, h - a.h * w / a.w, p) : y + (h - a.h * w / a.w) / 2}px) scale(${w / a.w})`;
  ghost.style.opacity = 1 - clamp(p / .35);
  $("#panel-text").style.opacity = $("#close").style.opacity = clamp((p - .6) / .4);
  veil.style.opacity = p;
}
function atRest() {                                                  // hand over to the plain, scrollable card
  for (const x of [mover, plate, sheet, artBox, $("#panel-text"), $("#close"), veil]) x.style.cssText = "";
  if (plan?.art) plan.art.style.transform = "";
  sheet.classList.remove("moving"); ghost?.remove(); ghost = null; plan = null;
}
function carry(up, done) {
  cancelAnimationFrame(frame);
  mover.style.transform = "";
  if (!plan) {                                                       // starting from rest
    measure();
    ghost = from.querySelector(".label").cloneNode(true);
    const wrap = el("div", { className: "ghost" + (plan.blue ? " blue" : "") });
    const inner = from.querySelector(".cap").cloneNode(false);
    inner.append(ghost); wrap.append(inner); ghost = wrap;
    if (plan.art) ghost.classList.add("pictured");
    const k = plan.a.w / from.offsetWidth;                           // the tile may be swollen by hover
    ghost.style.width = from.offsetWidth + "px"; ghost.style.height = from.offsetHeight + "px";
    plan.k = k; ghost.firstChild.style.cssText = `transform:scale(${k});transform-origin:0 0`;
    mover.append(ghost); sheet.classList.add("moving"); plate.className = plan.blue ? "blue" : "";
  }
  const first = held, last = up ? 1 : 0, begin = performance.now(), ms = still.matches ? 1 : feel.time * (feel.slow || 1);
  pose(first);
  const step = now => {
    const t = clamp((now - begin) / ms);
    if (t < 1) { pose(mix(first, last, weigh(t))); frame = requestAnimationFrame(step); } else { pose(last); done(); }
  };
  frame = requestAnimationFrame(step);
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
  else if (t.image) art.append(el("img", { src: t.image, alt: t.alt || "", decoding: "sync" }));
  text.append(el("h2", { id: "panel-title", textContent: t.title }));
  if (t.date) {
    const p = el("p");
    p.append(el("time", { dateTime: t.date, textContent: new Date(t.date + "T12:00").toLocaleDateString("en-US", { dateStyle: "long" }) }));
    text.append(p);
  }
  (t.body || []).forEach(b => text.append(typeof b === "string" ? el("p", { textContent: b }) : el("img", { src: b.image, alt: b.alt || "", loading: "lazy" })));
  from = tile;
  panel.showModal(); $("#panel-scroll").scrollTop = 0;
  sheet.classList.toggle("blue", t.color === "blue");
  setHash("#" + t.id);
  held = 0;
  carry(true, atRest);
  tile.classList.add("held");
}
function closeTile() {
  if (!panel.open || closing) return;
  closing = true; sound.land([...grid.children].indexOf(from));
  if (!plan) held = 1;
  carry(false, () => {
    from.classList.remove("held");                   // the real tile is back before the moving one goes, in the same frame
    panel.close(); atRest(); artBox.replaceChildren();
    setHash(""); closing = false;
  });
}
$("#close").addEventListener("click", closeTile);
panel.addEventListener("cancel", e => { e.preventDefault(); closeTile(); });
panel.addEventListener("click", e => { if (e.target === panel || e.target === veil) closeTile(); });
/* The held tile tips a little toward the mouse. */
panel.addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse" || still.matches || closing || $("#panel-art iframe")) return;
  if (!plan) mover.style.transform = `rotateX(${(.5 - e.clientY / innerHeight) * 3}deg) rotateY(${(e.clientX / innerWidth - .5) * 3}deg)`;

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
  if (location.hash === "#tune" && !window.tuner) {
    window.tuner = { FEEL, feel, shape, weigh, speed, open: () => $("#tile-ball-drop").click(), close: closeTile, isOpen: () => panel.open };
    document.body.append(el("script", { src: "tune.js?v=11" }));
  }
  const t = TILES.find(t => "#" + t.id === location.hash);
  if (t && !t.link) openTile(t, $("#tile-" + t.id));
}
fromHash(); addEventListener("hashchange", fromHash);
}
