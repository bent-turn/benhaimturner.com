/* The tuning panel at benhaimturner.com/#tune. Visitors never load this file.
   Changes here are kept in this browser only; to change the site, edit FEEL in script.js. */
{
const { FEEL, feel, shape, weigh, speed, open, close, isOpen } = window.tuner;
const box = document.createElement("section");
box.id = "tuner"; box.setAttribute("aria-label", "Tune the motion");
box.innerHTML = `
<style>
#tuner { position: fixed; z-index: 5; left: 50%; bottom: 12px; bottom: calc(12px + env(safe-area-inset-bottom)); transform: translateX(-50%); width: min(460px, calc(100vw - 20px)); padding: 14px 16px;
  background: #fff; border-radius: 10px; box-shadow: 0 0 0 1px var(--rule), 0 24px 60px -20px rgb(24 32 58 / .5); font-size: 15px; }
#tuner svg { display: block; width: 100%; height: 92px; overflow: visible; }
#tuner p { margin: 6px 0 4px; color: var(--quiet); font-size: 14px; line-height: 1.35; }
#tuner .row { display: grid; grid-template-columns: 52px minmax(0, 1fr) 70px; align-items: center; gap: 10px; min-height: 42px; }
#tuner input[type=range] { width: 100%; height: 36px; margin: 0; accent-color: var(--blue); }
#tuner input[type=number] { width: 100%; height: 36px; font: inherit; font-size: 16px; text-align: center; border: 1px solid var(--rule); border-radius: 6px; background: none; color: inherit; }
#tuner .acts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
#tuner button { flex: 1 1 auto; min-height: 42px; padding: 0 10px; border: 1px solid var(--rule); border-radius: 6px; background: #fff; color: var(--ink); cursor: pointer; touch-action: manipulation; }
#tuner button.go, #tuner button[aria-pressed=true] { background: var(--ink); color: #fff; }
body { padding-bottom: 420px !important; }
</style>
<svg viewBox="0 0 400 92" preserveAspectRatio="none" role="img" aria-label="Position and speed over time">
  <rect x="200" width="200" height="92" fill="#f3f4f1"/>
  <path id="t-speed" fill="rgb(20 56 224 / .13)"/>
  <path id="t-pos" fill="none" stroke="#1438e0" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
</svg>
<p id="t-say" aria-live="polite"></p>
<div class="row"><label for="t-time">Time</label><input type="range" id="t-time" min="80" max="800" step="10"><input type="number" id="n-time" min="80" max="800" step="10" aria-label="Time in milliseconds"></div>
<div class="row"><label for="t-kick">Kick</label><input type="range" id="t-kick" min="1" max="10" step="0.5"><input type="number" id="n-kick" min="1" max="10" step="0.5" aria-label="Kick"></div>
<div class="row"><label for="t-settle">Settle</label><input type="range" id="t-settle" min="1" max="10" step="0.5"><input type="number" id="n-settle" min="1" max="10" step="0.5" aria-label="Settle"></div>
<div class="acts"><button class="go" id="t-play">Play</button><button id="t-slow" aria-pressed="false">Slow motion</button><button id="t-copy">Copy values</button><button id="t-reset">Reset</button><button id="t-done">Done</button></div>`;
document.body.append(box);
const q = s => box.querySelector(s), KEYS = ["time", "kick", "settle"];

function draw() {
  shape();
  const pos = [], sp = []; let top = 0, at = 0;
  for (let i = 0; i <= 100; i++) { const v = speed(i / 100) || 0; if (v > top) { top = v; at = i / 100; } }
  for (let i = 0; i <= 100; i++) { const t = i / 100; pos.push(`${t * 400},${90 - weigh(t) * 86}`); sp.push(`${t * 400},${90 - (speed(t) || 0) / top * 70}`); }
  q("#t-pos").setAttribute("d", "M" + pos.join("L"));
  q("#t-speed").setAttribute("d", "M0,90L" + sp.join("L") + "L400,90Z");
  q("#t-say").textContent = `Line is position, shading is speed. Top speed at ${Math.round(at * feel.time)} ms. ${Math.round(weigh(.5) * 100)}% of the way there at halftime; the rest is settle.`;
  for (const k of KEYS) { q("#t-" + k).value = feel[k]; if (document.activeElement !== q("#n-" + k)) q("#n-" + k).value = feel[k]; }
}
function save() { try { localStorage.setItem("feel", JSON.stringify(Object.fromEntries(KEYS.map(k => [k, feel[k]])))); } catch {} }
for (const k of KEYS) for (const p of ["#t-", "#n-"]) q(p + k).addEventListener("input", e => {
  const v = parseFloat(e.target.value);
  if (!(v >= +e.target.min && v <= +e.target.max)) return;
  feel[k] = v; save(); draw();
});
for (const k of KEYS) q("#n-" + k).addEventListener("blur", draw);

let playing = false;
q("#t-play").addEventListener("click", () => {
  if (playing || isOpen()) return;
  playing = true; scrollTo({ top: 0 });
  const wait = feel.time * (feel.slow || 1) + 450;
  open(); setTimeout(() => { close(); setTimeout(() => playing = false, wait); }, wait);
});
q("#t-slow").addEventListener("click", e => { feel.slow = feel.slow ? 0 : 8; e.target.setAttribute("aria-pressed", !!feel.slow); });
q("#t-reset").addEventListener("click", () => { Object.assign(feel, FEEL); try { localStorage.removeItem("feel"); } catch {} document.activeElement.blur(); draw(); });
q("#t-copy").addEventListener("click", async e => {
  const text = `time: ${feel.time}, kick: ${feel.kick}, settle: ${feel.settle}`;
  try { await navigator.clipboard.writeText(text); e.target.textContent = "Copied"; } catch { e.target.textContent = text; }
  setTimeout(() => e.target.textContent = "Copy values", 2500);
});
q("#t-done").addEventListener("click", () => { feel.slow = 0; box.remove(); window.tuner = null; try { history.replaceState(null, "", location.pathname); } catch {} });
draw();
}
