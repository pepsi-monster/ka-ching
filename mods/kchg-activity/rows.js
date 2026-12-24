// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { tabFaceAgent } from './facelogic.js';
import { isAgent } from './status.js';
import { HEAD_H } from './heading.js';

const NAV = { head: HEAD_H, row: 40 };

function tabRowsOf({ spaces, agents, panes, terminals, sessions }) {
  return spaces.flatMap((s) => (s.tabs ?? []).filter((tab) => sessions.get(tab.id)).map((tab) => {
    const rep = tabFaceAgent(tab.id, agents, terminals) ?? agents.find((a) => a.tab === tab.id);
    if (rep) return { ...rep, focused: agents.some((a) => a.tab === tab.id && a.focused) };
    const p = panes.find((x) => x.tab === tab.id && x.terminal);
    return p ? { address: p.terminal, tab: tab.id, space: s.id, space_name: s.name, title: p.title, tab_name: tab.name,
      app: p.app, program: p.program, focused: p.focused, seq: 0 } : null;
  })).filter(Boolean);
}

function subRowsOf({ spaces, panes, terminals, kidStatus }) {
  const paned = new Map(panes.filter((p) => p.terminal).map((p) => [p.terminal, p]));
  const out = [];
  for (const k of terminals) {
    if (!k.parent || k.state !== "live" || paned.has(k.address) || !isAgent(k)) continue;
    const w = kidStatus.get(k.address) ?? null;
    if (w !== "working" && w !== "blocked") continue;
    let top = k, hops = 0;
    while (top.parent && !paned.has(top.parent) && hops++ < 8) top = terminals.find((x) => x.address === top.parent) ?? { parent: null };
    const home = paned.get(top.parent);
    const space = home ? spaces.find((s) => s.tabs.some((x) => x.id === home.tab)) : null;
    if (!home || !space) continue;
    const parent = terminals.find((x) => x.address === k.parent), tabRow = space.tabs.find((x) => x.id === home.tab);
    const from = paned.has(k.parent) ? (tabRow?.name || parent?.name || k.parent) : (parent?.name || parent?.title || k.parent);
    out.push({ sub: true, root: top.parent, address: k.address, space: space.id, space_name: space.name, tab: home.tab, status: w,
      app: k.status?.app ?? null, program: k.program, title: k.name || k.title || k.address, from, since: null, focused: false, seq: 0 });
  }
  return out;
}

export { NAV, subRowsOf, tabRowsOf };
