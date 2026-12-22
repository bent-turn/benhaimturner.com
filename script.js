{
const $ = s => document.querySelector(s);

/* ---------- Pixel pictures:  # white   o yellow   k navy   . clear ---------- */
const wheel = Array.from({ length: 15 }, (_, y) => Array.from({ length: 15 }, (_, x) => {
  const r = Math.hypot(x - 7, y - 7);
  return r < 1.8 ? "o" : r > 5.2 && r < 7.5 ? "#" : r < 5.3 && (x === 7 || y === 7) ? "#" : ".";
}).join(""));
const ART = {
  wheel,
  face: ["...kkkkkk...", "..kkkkkkkk..", ".kkkkkkkkkk.", ".kk######kk.", ".k########k.", ".oooooooooo.",
         ".o#ko##ok#o.", ".oooo##oooo.", ".##########.", ".###k##k###.", "..###kk###..", "...######..."],
  chip: ["..#..#..#..#..", "..#..#..#..#..", ".############.", ".#kkkkkkkkkk#.", ".#kokkkkkkkk#.", ".#kkkkkkkkkk#.",
         ".#kkkkkkkkkk#.", ".############.", "..#..#..#..#..", "..#..#..#..#.."],
  printer: ["##############", "#............#", "#....####....#", "#.....##.....#", "#.....oo.....#", "#............#",
            "#....oooo....#", "#...oooooo...#", "#...oooooo...#", "#..oooooooo..#", "##############", "##############"],
  play: [".############.", "##############", "####kk########", "####kkkk######", "####kkkkkk####", "####kkkkkk####",
         "####kkkk######", "####kk########", "##############", ".############."],
  page: ["##########...", "##########.oo", "##kkkkk##.ooo", "########.ooo.", "##kkkk#.ooo..", "######.ooo...",
         "##kkk#koo.#..", "######k###...", "##########...", "##kkkkkk##...", "##########..."].map(r => r.slice(0, 13)),
  handheld: ["..############..", ".##############.", "###kkkkkkkkkk###", "#k#kkokkkkokk#o#", "kkkkkkokkokkk###",
             "#k#kkkkookkkk#o#", "###kkkkkkkkkk###", ".##############.", "..############.."],
  sawfish: [".............##.......", "............###.......", "#.#.#.#..########....#", "########k##########.##",
            "#.#.#.#.#k###########.", ".........########...##", "...........##........#"]
};
const COLOR = { "#": "#fff", o: "#ffe600", k: "#00005c" };
function drawing(name) {
  const rows = ART[name] || ART.chip, w = Math.max(...rows.map(r => r.length));
  let rects = "";
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {              // merge runs of one colour
      let n = 1;
      while (row[x + n] === row[x]) n++;
      if (COLOR[row[x]]) rects += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${COLOR[row[x]]}"/>`;
      x += n;
    }
  });
  return `<svg viewBox="0 0 ${w} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true"><g class="${name === "wheel" ? "spin" : ""}">${rects}</g></svg>`;
}

/* ---------- Sound: made in the browser, no audio files ----------
   VOLUME turns everything up or down together (0 to 2). */
const VOLUME = 1;
const sound = (() => {
  let ctx, out, hiss, on = true;
  try { on = localStorage.getItem("sound") !== "off"; } catch {}

  // Browsers keep a page silent until the first click or key press.
  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return Promise.reject();
      ctx = new AC();
      out = ctx.createGain(); out.gain.value = VOLUME; out.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx.state === "running" ? Promise.resolve() : ctx.resume();
  }
  function tone(f, at, dur, type, vol, to) {        // the flashcard voice
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  function snap(freq, dur, vol) {                   // the plastic "click" on top
    const t = ctx.currentTime, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = hiss; b.type = "bandpass"; b.frequency.value = freq; b.Q.value = 1.2;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + dur);
  }
  const play = fn => { if (on) unlock().then(fn).catch(() => {}); };
  const NOTES = [523, 587, 659, 784, 880];          // each tile ticks at its own pitch
  let last = 0;
  return {
    get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem("sound", on ? "on" : "off"); } catch {} this.press(); },
    wake() { if (on) unlock().catch(() => {}); },
    hover(i) {
      const now = performance.now();
      if (!on || !ctx || ctx.state !== "running" || now - last < 45) return;
      last = now;
      const f = NOTES[i % NOTES.length];
      tone(f, 0, 0.06, "triangle", 0.05, f * 0.7); snap(3200, 0.012, 0.03);
    },
    press()   { play(() => { snap(1900, 0.03, 0.22); tone(190, 0, 0.09, "sine", 0.26, 80); }); },
    release() { play(() => { snap(3400, 0.018, 0.12); tone(420, 0, 0.05, "triangle", 0.07, 620); }); },
    open()    { play(() => { snap(3400, 0.018, 0.1); tone(523.25, 0.02, 0.14, "triangle", 0.13); tone(784, 0.1, 0.24, "triangle", 0.13); }); },
    close()   { play(() => { tone(784, 0, 0.1, "triangle", 0.09); tone(523.25, 0.07, 0.18, "triangle", 0.1); }); }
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
  if (t.image) cap.append(el("img", { src: t.image, alt: "", draggable: false })); else cap.innerHTML = drawing(t.icon);
  const label = el("span", { className: "label" });
  label.append(el("b", { textContent: t.title + (t.link ? " ↗" : "") }));
  if (t.note) label.append(el("i", { textContent: t.note }));
  cap.append(label); tile.append(cap); grid.append(tile);

  tile.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") sound.hover(i); });
  tile.addEventListener("focus", () => { if (tile.matches(":focus-visible")) sound.hover(i); });
  if (!t.link) tile.addEventListener("click", () => setTimeout(openTile, touch.matches ? 130 : 0, t, tile));
});

/* Every key goes down with a thunk and comes up with a click.
   On touch the key waits a moment before going down, so scrolling doesn't press it. */
let pressed = null, sounded = false, downAt = 0, timer = 0;
function goDown(k) { k.classList.add("down"); downAt = performance.now(); sound.press(); sounded = true; }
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
  if (k.matches(".key") && !["sound", "close"].includes(k.id)) sound.release();
}, true);
document.addEventListener("contextmenu", e => { if (touch.matches && e.target.closest("button.tile")) e.preventDefault(); });

/* A small tap you can feel. Android has vibrate(); some iPhones tick when a switch control flips. */
const touch = matchMedia("(hover: none)");
const flip = el("label"), flipper = el("input", { type: "checkbox" });
flipper.setAttribute("switch", ""); flip.style.display = "none"; flip.append(flipper); document.head.append(flip);
function buzz() {
  if (!touch.matches) return;
  if (navigator.vibrate) navigator.vibrate(10); else flip.click();
}

/* Phones have no hover, so tiles lift and tick as they scroll past the middle of the screen. */
let scrolled = false;
addEventListener("scroll", () => scrolled = true, { passive: true, once: true });
const middle = new IntersectionObserver(list => list.forEach(x => {
  const lift = x.isIntersecting && touch.matches;
  x.target.classList.toggle("near", lift);
  if (lift && scrolled && !panel.open) sound.hover([...grid.children].indexOf(x.target));
}), { rootMargin: "-45% 0px -54% 0px" });
document.querySelectorAll(".tile").forEach(t => middle.observe(t));

document.addEventListener("keydown", () => sound.wake(), { once: true });

/* ---------- Opening and closing ---------- */
const still = matchMedia("(prefers-reduced-motion: reduce)");
let from = null, closing = false;
const setHash = h => { try { history.replaceState(null, "", h || location.pathname + location.search); } catch {} };

function grow(backwards) {                          // the tile itself becomes the panel
  const a = from.getBoundingClientRect(), b = panel.getBoundingClientRect();
  const small = { transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px, ${a.y + a.height / 2 - b.y - b.height / 2}px)`,
                  clipPath: `inset(${Math.max(0, (b.height - a.height) / 2)}px ${Math.max(0, (b.width - a.width) / 2)}px round 24px)` };
  const big = { transform: "none", clipPath: "inset(0px 0px round 24px)" };
  return panel.animate(backwards ? [big, small] : [small, big],
    { duration: still.matches ? 0 : backwards ? 220 : 340, easing: "cubic-bezier(.2, .9, .3, 1)" }).finished;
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
  else art.innerHTML = drawing(t.icon);
  text.append(el("h2", { id: "panel-title", textContent: t.title }));
  if (t.date) {
    const p = el("p");
    p.append(el("time", { dateTime: t.date, textContent: new Date(t.date + "T12:00").toLocaleDateString("en-US", { dateStyle: "long" }) }));
    text.append(p);
  }
  (t.body || []).forEach(b => text.append(typeof b === "string" ? el("p", { textContent: b }) : el("img", { src: b.image, alt: b.alt || "", loading: "lazy" })));
  from = tile;
  panel.showModal(); $("#panel-scroll").scrollTop = 0;
  document.documentElement.style.overflow = "hidden";
  sound.open(); setHash("#" + t.id); grow(false);
}
async function closeTile() {
  if (!panel.open || closing) return;
  closing = true; sound.close();
  try { await grow(true); } catch {}
  panel.close(); $("#panel-art").replaceChildren();  // also stops a playing video
  document.documentElement.style.overflow = "";
  setHash(""); closing = false;
}
$("#close").addEventListener("click", closeTile);
panel.addEventListener("cancel", e => { e.preventDefault(); closeTile(); });
panel.addEventListener("click", e => {              // a click outside the panel closes it
  const r = panel.getBoundingClientRect();
  if (e.target === panel && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) closeTile();
});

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
  const t = TILES.find(t => "#" + t.id === location.hash);
  if (t && !t.link) openTile(t, $("#tile-" + t.id));
}
fromHash(); addEventListener("hashchange", fromHash);
}
