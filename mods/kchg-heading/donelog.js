// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { localDay } from './time.js';

function nextDoneLog({ spaces, statuses, log = {}, now = Date.now() }) {
  const today = localDay(now), out = {};
  for (const [tab, at] of Object.entries(log ?? {})) if (Number.isFinite(at) && localDay(at) === today) out[tab] = at;
  for (const s of spaces) for (const tab of s.tabs ?? []) {
    if (statuses.get(tab.id) !== "done") continue;
    const changed = Number.isFinite(tab.changed_at) && localDay(tab.changed_at) === today ? tab.changed_at : null;
    if (changed && !(out[tab.id] >= changed)) out[tab.id] = changed;
  }
  return out;
}

function sameLog(a = {}, b = {}) {
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => a[k] === b[k]);
}

export { nextDoneLog, sameLog };
