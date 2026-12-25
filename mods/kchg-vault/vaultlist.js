// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { localDay } from './time.js';

function finishedOf({ spaces, agents, sessions, kept = {}, away = new Set(), now = Date.now() }) {
  const today = localDay(now), out = [];
  for (const s of spaces) {
    if (away.has(s.machine ?? null)) continue;
    for (const tab of s.tabs ?? []) {
      if (tab.status !== "done" && tab.status !== "idle") continue;
      const st = sessions.get(tab.id);
      if (st === "working" || st === "blocked") continue;
      const keptAt = kept[tab.id] && localDay(kept[tab.id]) === today ? kept[tab.id] : null;
      const at = Math.max(keptAt ?? 0, tab.status === "done" ? tab.changed_at ?? 0 : 0) || null;
      if (!at || localDay(at) !== today) continue;
      const ag = agents.find((a) => a.tab === tab.id);
      if (!ag) continue;
      out.push({ space: s.id, tab: tab.id, where: s.name, machine: s.machine, at, changed: tab.changed_at, done: tab.status === "done",
        fresh: st === "done", name: tab.named ? tab.name : (ag.title || tab.name), ag });
    }
  }
  return out.sort((a, b) => b.at - a.at);
}

function nextBrief(list, briefs = {}, reading = new Set()) {
  if (reading.size) return null;
  return list.find((it) => briefs[it.ag.address]?.at !== it.at) ?? null;
}

export { finishedOf, nextBrief };
