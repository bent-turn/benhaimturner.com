/* The tuning board at benhaimturner.com/#tune. Visitors never load this file.
   Changes are kept in this browser only. To change the site for everyone, press Copy
   and paste over FEEL in script.js. Every dial's middle is the site's own setting. */
{
const { FEEL, feel, shape, weigh, speed, dress, tink, open, close, isOpen } = window.tuner;
/* key: [label, lowest, highest, step, unit, what it does] */
const TABS = {
  Motion: {
    time: ["Time", 100, 1500, 10, "ms", "Length of the whole move"],
    kick: ["Kick", 1, 19, .5, "", "How hard it accelerates at the start"],
    settle: ["Settle", 1, 19, .5, "", "Higher: nearly there sooner, finer slowdown"],
    closing: ["Closing", 20, 180, 5, "%", "Closing time compared with opening"],
    words: ["Words", 25, 95, 5, "%", "How far up before the words appear"]
  },
  Touch: {
    swell: ["Swell", 0, 4.4, .1, "%", "Growth under the mouse (computers)"],
    press: ["Press", 0, 2.4, .1, "%", "Shrink while a tile is held down"],
    quick: ["Speed", 20, 260, 10, "ms", "Time for swell and press"],
    tilt: ["Tilt", 0, 6, .5, "°", "Open tile leans to the mouse (computers)"]
  },
  Drift: {
    drift: ["Distance", 0, 200, 10, "%", "How far tiles float when idle; 0 is still"],
    sway: ["Period", .5, 5.5, .1, "s", "Seconds from one side to the other"]
  },
  Look: {
    corner: ["Corners", 0, 16, 1, "px", "How round the squares are"],
    size: ["Size", 160, 340, 5, "px", "Bigger squares, fewer per row (computers)"],
    gap: ["Gap", 0, 56, 1, "px", "Space between the squares"],
    stage: ["Space", 0, 960, 10, "px", "Height of the space above the tiles"],
    line: ["Outline", 0, 200, 10, "%", "Strength of the thin edge"],
    fade: ["Fade", 68, 100, 1, "%", "How much the page fades behind an open tile"]
  },
  Sound: {
    volume: ["Volume", 0, 200, 5, "%", "Every tink"],
    pitch: ["Pitch", 50, 150, 2, "%", "Lower is deeper"],
    ring: ["Ring", 20, 180, 5, "%", "How long each tink rings"],
    hover: ["Hover", 0, 200, 10, "%", "Volume of the hover tinks (computers)"],
    variety: ["Variety", 0, 200, 10, "%", "How much tinks differ; 0 is identical"]
  }
};
const KEYS = Object.keys(FEEL);
const box = document.createElement("section");
box.id = "tuner"; box.setAttribute("aria-label", "Tuning board");
box.innerHTML = `
<style>
#tuner { position: fixed; z-index: 5; right: 16px; bottom: 16px; width: 400px; max-width: calc(100vw - 20px); max-height: calc(100dvh - 32px); overflow-y: auto; overscroll-behavior: contain;
  background: #fff; border: 1px solid #c4c8d0; border-radius: 10px; padding: 10px 14px 12px; font-size: 15px; line-height: 1.3; }
@media (max-width: 600px) { #tuner { right: 10px; left: 10px; width: auto; bottom: calc(8px + env(safe-area-inset-bottom)); max-height: 62dvh; } }
#tuner button { font: inherit; min-height: 40px; padding: 0 10px; border: 1px solid #d5d8dd; border-radius: 6px; background: #fff; color: var(--ink); cursor: pointer; touch-action: manipulation; }
#tuner .bar { display: flex; gap: 6px; }
#tuner .bar button { flex: 1 1 auto; }
#tuner .tabs { margin: 0 -4px 8px; gap: 0; border-bottom: 1px solid #e3e5e8; }
#tuner .tabs button { border: 0; border-radius: 0; padding: 0 4px; color: var(--quiet); }
#tuner .tabs [aria-selected=true] { color: var(--ink); border-bottom: 2px solid var(--blue); }
#tuner .acts { position: sticky; bottom: -12px; background: #fff; padding: 8px 0 12px; margin-bottom: -12px; }
#tuner .acts button:first-child, #tuner [aria-pressed=true] { background: var(--ink); color: #fff; border-color: var(--ink); }
#tuner svg { display: block; width: 100%; height: 76px; }
#tuner #t-say { margin: 5px 0 4px; color: var(--quiet); font-size: 13px; }
#tuner .row { display: grid; grid-template-columns: 62px minmax(0, 1fr) 84px 30px; align-items: center; column-gap: 8px; padding: 3px 0; }
#tuner .row small { grid-column: 1 / -1; color: var(--quiet); font-size: 13px; margin-top: 1px; }
#tuner input[type=range] { width: 100%; height: 36px; margin: 0; accent-color: var(--blue); background: linear-gradient(#aeb4c0, #aeb4c0) center / 1.5px 20px no-repeat; }
#tuner .num { display: flex; align-items: center; border: 1px solid #d5d8dd; border-radius: 6px; height: 34px; padding-right: 6px; color: var(--quiet); font-size: 13px; }
#tuner .num input { width: 100%; min-width: 0; height: 100%; font: inherit; font-size: 16px; color: var(--ink); text-align: center; border: 0; background: none; appearance: textfield; -moz-appearance: textfield; }
#tuner .num input::-webkit-inner-spin-button { display: none; }
#tuner .undo { min-height: 34px; padding: 0; border: 0; font-size: 18px; color: var(--quiet); }
#tuner .undo:disabled { visibility: hidden; }
#tuner.small .most { display: none; }
body { padding-bottom: 60vh !important; }
</style>
<div class="bar tabs" role="tablist">${Object.keys(TABS).map((t, i) => `<button role="tab" data-tab="${t}" aria-selected="${!i}">${t}</button>`).join("")}<button id="t-small" aria-label="Shrink or expand the board" aria-expanded="true">▾</button></div>
<div class="most">${Object.entries(TABS).map(([t, rows], i) => `<div role="tabpanel" data-page="${t}" ${i ? "hidden" : ""}>
${i ? "" : `<svg viewBox="0 0 400 76" preserveAspectRatio="none" role="img" aria-label="Position and speed over time"><rect x="200" width="200" height="76" fill="#f3f4f1"/><path id="t-speed" fill="rgb(20 56 224 / .14)"/><path id="t-pos" fill="none" stroke="#1438e0" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><p id="t-say"></p>`}
${Object.entries(rows).map(([k, [name, lo, hi, step, unit, help]]) => `<div class="row"><label for="t-${k}">${name}</label><input type="range" id="t-${k}" data-k="${k}" min="${lo}" max="${hi}" step="${step}"><span class="num"><input type="number" inputmode="decimal" id="n-${k}" data-k="${k}" min="${lo}" max="${hi}" step="${step}" aria-label="${name}">${unit}</span><button class="undo" data-undo="${k}" aria-label="Reset ${name}">↺</button><small>${help}</small></div>`).join("")}</div>`).join("")}</div>
<div class="bar acts"><button id="t-play">Play</button><button id="t-slow" aria-pressed="false">Slow</button><button id="t-copy">Copy</button><button id="t-reset">Reset all</button><button id="t-done">Done</button></div>`;
document.body.append(box);
const q = s => box.querySelector(s), all = s => box.querySelectorAll(s);

function draw() {
  shape(); dress();
  const pos = [], sp = []; let top = 0, at = 0;
  for (let i = 0; i <= 400; i++) { const v = speed(i / 400) || 0; if (v > top) { top = v; at = i / 400; } }
  for (let i = 0; i <= 200; i++) { const t = i / 200; pos.push(`${t * 400},${74 - weigh(t) * 71}`); sp.push(`${t * 400},${74 - (speed(t) || 0) / top * 60}`); }
  q("#t-pos").setAttribute("d", "M" + pos.join("L")); q("#t-speed").setAttribute("d", "M0,74L" + sp.join("L") + "L400,74Z");
  let near = 0; while (near < 1 && weigh(near) < .95) near += .005;
  q("#t-say").textContent = `Line: position. Shading: speed. Top speed at ${Math.round(at * feel.time)} ms, 95% there at ${Math.round(near * feel.time)} ms, then it settles.`;
  for (const k of KEYS) {
    const n = q("#n-" + k); q("#t-" + k).value = feel[k];
    if (document.activeElement !== n) n.value = feel[k];
    q(`[data-undo="${k}"]`).disabled = feel[k] === FEEL[k];
  }
}
function save() { try { localStorage.setItem("feel", JSON.stringify(Object.fromEntries(KEYS.filter(k => feel[k] !== FEEL[k]).map(k => [k, feel[k]])))); } catch {} }
box.addEventListener("input", e => {
  const k = e.target.dataset.k, v = parseFloat(e.target.value);
  if (!k || !(v >= +e.target.min && v <= +e.target.max)) return;
  feel[k] = v; save(); draw();
});
box.addEventListener("change", e => { const k = e.target.dataset.k; if (k in TABS.Sound) tink(k === "hover"); if (e.target.type === "number") { e.target.blur(); draw(); } });

let playing = false;
box.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.tab) {
    all("[data-tab]").forEach(x => x.setAttribute("aria-selected", x === b)); all("[data-page]").forEach(x => x.hidden = x.dataset.page !== b.dataset.tab);
    box.classList.remove("small"); q("#t-small").textContent = "▾"; q("#t-small").setAttribute("aria-expanded", true);
  } else if (b.dataset.undo) { feel[b.dataset.undo] = FEEL[b.dataset.undo]; save(); draw(); }
  else if (b.id === "t-small") { const s = box.classList.toggle("small"); b.textContent = s ? "▴" : "▾"; b.setAttribute("aria-expanded", !s); }
  else if (b.id === "t-play") {
    if (playing || isOpen()) return;
    playing = true; scrollTo({ top: 0 });
    const up = feel.time * (feel.slow || 1) + 350;
    open(); setTimeout(() => { close(); setTimeout(() => playing = false, up * feel.closing / 100); }, up);
  }
  else if (b.id === "t-slow") { feel.slow = feel.slow ? 0 : 6; b.setAttribute("aria-pressed", !!feel.slow); }
  else if (b.id === "t-reset") { Object.assign(feel, FEEL); try { localStorage.removeItem("feel"); } catch {} draw(); }
  else if (b.id === "t-copy") {
    const text = "const FEEL = { " + KEYS.map(k => `${k}: ${feel[k]}`).join(", ") + " };";
    try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; setTimeout(() => b.textContent = "Copy", 1800); }
    catch { prompt("Copy these values:", text); }
  }
  else if (b.id === "t-done") { feel.slow = 0; box.remove(); window.tuner = null; try { history.replaceState(null, "", location.pathname); } catch {} }
});
draw();
}
