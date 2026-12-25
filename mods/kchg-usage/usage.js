// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { left } from './time.js';

const ACCOUNTS = [
  { machine: "local", key: "claude", agent: "claude", label: "Claude Code" },
  { machine: "local", key: "codex", agent: "codex", label: "Codex" },
  { machine: "local", from: "agy", key: "gemini", agent: "agy", label: "Antigravity", of: "Gemini models" },
  { machine: "local", from: "agy", key: "3p", agent: "agy", label: "Claude, GPT", of: "Claude and GPT models in Antigravity", calm: true, quiet: true },
] ;
const STALE = 7 * 86400;
const WARN = 75;
const USAGE = { head: 32, row: 24, num: 28 };

const pctAt = (v, reset, now) => (reset && reset < now ? 0 : Math.round(Number(v) || 0));
const resetsIn = (reset, now) => (!reset || reset < now ? "reset" : `in ${left(reset * 1000, now * 1000)}`);
const resetNote = (reset, now) => (!reset || reset < now ? "" : ` (resets ${resetsIn(reset, now)})`);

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
function usageLines(accounts) {
  return (accounts ?? []).map((a, i, all) => ({ kind: "one", a, dot: all[i - 1]?.agent !== a.agent }));
}

export { ACCOUNTS, STALE, USAGE, WARN, liveAccounts, pctAt, resetNote, resetsIn, shownWindow, usageLines };
