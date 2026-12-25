// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "machine-add" (Apache License 2.0), changed.
const TRIES = 3, RETRY_MS = 16;
const LATER_MS = [500, 2000, 5000];
const retryIn = (tries) => (tries < TRIES ? RETRY_MS : LATER_MS[tries - TRIES] ?? null);

function collections() {
  const g = (globalThis.kchgGc ??= { ref: null, runs: 0 });
  if (typeof WeakRef !== "function") return g.runs;
  if (g.ref && g.ref.deref() !== undefined) return g.runs;
  if (g.ref) g.runs += 1;
  const a = {}, b = { a };
  a.b = b;
  g.ref = new WeakRef(a);
  return g.runs;
}

function drawStart(view, cx, name, { now = Date.now(), write = null, gc = collections } = {}) {
  const d = (view.drawn ??= { name, open: null, tries: 0 });
  d.name = name;
  const runs = 0;
  if (d.open) {
    d.tries += 1;
  }
  const mine = (d.open = { at: now, laps: [], gc0: runs });
  const wait = retryIn(d.tries);
  if (wait != null) cx?.timer?.after?.(wait, (tcx) => { if (d.open === mine) tcx?.notify?.(); });
}
function drawThrew(view, cx, e, { now = Date.now(), write = null } = {}) {
  const d = view.drawn, open = d?.open;
  if (!open || open.threw) return;
  open.threw = true;
}

function drawEnd(view, cx, n = null, { now = Date.now(), write = null, gc = collections } = {}) {
  const d = view.drawn, open = d?.open;
  if (!open) return;
  now - open.at; d.tries;
  d.open = null;
  d.tries = 0;
  return;
}

function guarded(view, cx, name, draw) {
  drawStart(view, cx, name);
  let el;
  try {
    el = draw();
  } catch (e) {
    drawThrew(view);
    throw e;
  }
  drawEnd(view, cx, view.drawRows ?? null);
  return el;
}

function guard(View, name) {
  const draw = View.prototype.render;
  if (draw.guarded) return View;
  View.prototype.render = function (cx) { return guarded(this, cx, name, () => draw.call(this, cx)); };
  View.prototype.render.guarded = true;
  return View;
}

export { LATER_MS, RETRY_MS, TRIES, collections, drawEnd, drawStart, drawThrew, guard, guarded, retryIn };
