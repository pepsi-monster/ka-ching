// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const ACCOUNTS = [
  { machine: "local", key: "claude", agent: "claude", label: "Claude Code" },
  { machine: "local", key: "codex", agent: "codex", label: "Codex" },
  { machine: "local", from: "agy", key: "gemini", agent: "agy", label: "Antigravity", of: "Gemini models" },
  { machine: "local", from: "agy", key: "3p", agent: "agy", label: "Claude, GPT", of: "Claude and GPT models in Antigravity", calm: true, quiet: true },
] ;
const STALE = 7 * 86400;
const WARN = 75;
const USAGE = { head: 32, row: 24};

const pctAt = (v, reset, now) => (reset && reset < now ? 0 : Math.round(Number(v) || 0));

function shownWindow(x, now) {
  if (x?.h5 != null) return { pct: pctAt(x.h5, x.h5_reset, now), win: "5h" };
  return { pct: pctAt(x?.wk, x?.wk_reset, now), win: "wk" };
}

function liveAccounts(data, now) {
  const out = [];
  for (const a of ACCOUNTS) {
    const x = data?.[a.from ?? a.machine]?.[a.key];
    if (!x || (x.at && now - x.at > STALE)) continue;
    if (x.note) { out.push({ ...a, x, note: x.note, h5: null, wk: null, glance: null }); continue; }
    const h5 = x.h5 == null ? null : pctAt(x.h5, x.h5_reset, now), wk = x.wk == null ? null : pctAt(x.wk, x.wk_reset, now);
    if (a.quiet && !h5 && !wk) continue;
    const shown = shownWindow(x, now), hot = wk > (h5 ?? -1) ? { pct: wk, win: "wk" } : { pct: h5, win: "5h" };
    const named = a.model ? { label: x.name ?? a.label, of: `${x.name ?? "one model"} alone` } : {};
    out.push({ ...a, ...named, x, h5, wk, shown, glance: a.calm ? (hot.pct >= WARN ? hot : null) : shown });
  }
  return out;
}
const HOUR = 3600;
function shownReading(reading) {
  if (!reading) return reading ?? null;
  const out = {};
  for (const [key, x] of Object.entries(reading)) {
    if (!x) continue;
    if (x.note) { out[key] = { note: x.note }; continue; }
    const whole = (v) => (v == null ? null : Math.round(Number(v) || 0));
    out[key] = { h5: whole(x.h5), h5_reset: x.h5_reset ?? null, wk: whole(x.wk),
      wk_reset: x.wk_reset ?? null, at: Number.isFinite(x.at) ? Math.floor(x.at / HOUR) * HOUR : null,
      ...(typeof x.name === "string" ? { name: x.name } : {}) };
  }
  return out;
}
function steadyWindow(prev, next) {
  if (!prev || prev.v == null || next.v == null) return next;
  if (prev.reset && next.reset && next.reset < prev.reset) return prev;
  if (prev.reset === next.reset && prev.v > next.v) return prev;
  return next;
}
function steady(before, shown, raw = null) {
  if (!before || !shown) return shown;
  const out = {};
  for (const [k, x] of Object.entries(shown)) {
    const b = before[k];
    if (!b || raw?.[k]?.asof != null || (x.note)) { out[k] = x; continue; }
    const h = steadyWindow({ v: b.h5, reset: b.h5_reset }, { v: x.h5, reset: x.h5_reset });
    const w = steadyWindow({ v: b.wk, reset: b.wk_reset }, { v: x.wk, reset: x.wk_reset });
    out[k] = { ...x, h5: h.v, h5_reset: h.reset, wk: w.v, wk_reset: w.reset };
  }
  return out;
}
function nextLimits(limits, key, reading) {
  const shown = steady(limits?.[key] ?? null, shownReading(reading), reading);
  if (JSON.stringify(shown) === JSON.stringify(limits?.[key] ?? null)) return null;
  return { ...limits, [key]: shown };
}
const usageHeight = (n) => USAGE.head + Math.max(1, n) * USAGE.row + 4;
function usageLines(accounts) {
  return (accounts ?? []).map((a, i, all) => ({ kind: "one", a, dot: all[i - 1]?.agent !== a.agent }));
}

async function watchLoop({ watch, wait, onChange, stop = () => false }) {
  while (!stop()) {
    let changed;
    try { changed = await watch(); } catch (_e) { await wait(60000); continue; }
    if (!changed || changed.length === 0) { await wait(5000); continue; }
    onChange(changed);
  }
}

function pacedRead({ gap, can, run, miss, after, now = Date.now }) {
  let at = -Infinity, due = false;
  const go = (cx) => {
    due = false;
    if (!can()) { miss(); return; }
    at = now();
    run(cx);
  };
  const ask = (cx) => {
    const since = now() - at;
    if (since >= gap) go(cx);
    else if (!due) { due = true; after(gap - since, go, cx); }
  };
  return { go, ask };
}

export { ACCOUNTS, STALE, USAGE, WARN, liveAccounts, nextLimits, pacedRead, pctAt, shownReading, shownWindow, steadyWindow, usageHeight, usageLines, watchLoop };
