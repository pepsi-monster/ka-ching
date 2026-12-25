// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { livePings, pingBlocked } from './pingdata.js';
import { onAway } from './away.js';

const isAgent = (k) => k.status != null || Boolean(k.program?.agent);

function agentKids(all, addr, seen = new Set()) {
  return (kidsOf(all).get(addr) ?? []).filter((k) => !seen.has(k.address))
    .flatMap((k) => isAgent(k) ? [k] : (seen.add(k.address), agentKids(all, k.address, seen)));
}

let KIDS = { all: null, by: null };
function kidsOf(all) {
  if (KIDS.all === all && KIDS.by) return KIDS.by;
  const by = new Map();
  for (const k of all) {
    if (k.state !== "live" || k.parent == null) continue;
    const kids = by.get(k.parent);
    if (kids) kids.push(k); else by.set(k.parent, [k]);
  }
  KIDS = { all, by };
  return by;
}

function subAgentStatusesOf({ panes: ps, terminals: every, pings = {}, away = new Set() }) {
  const terms = reached(every, away);
  const paned = new Set(ps.map((p) => p.terminal).filter(Boolean));
  const word = (k) => (typeof k?.status === "string" ? k.status : k?.status?.state) ?? null;
  const kids = terms.filter((x) => x.parent && x.state === "live" && !paned.has(x.address));
  const agentAt = new Set(terms.filter((k) => k.status && (typeof k.status === "string" || k.status.app)).map((k) => k.address));
  const pinged = livePings(pings ?? {}, (a) => agentAt.has(a));
  const out = new Map();
  const of = (k, seen) => {
    if (out.has(k.address)) return out.get(k.address);
    if (seen.has(k.address)) return null;
    seen.add(k.address);
    const w = word(k), own = w === "error" || w === "blocked" || pinged[k.address] ? "blocked" : w === "working" ? "working" : null;
    const below = kids.filter((x) => x.parent === k.address).map((x) => of(x, seen));
    const st = own === "blocked" || below.includes("blocked") ? "blocked" : own === "working" || below.includes("working") ? "working" : null;
    out.set(k.address, st);
    return st;
  };
  for (const k of kids) of(k, new Set());
  return out;
}

const reached = (terms, away) => (away.size ? terms.filter((k) => !onAway(away, k.address)) : terms);

function sessionStatusesOf({ spaces: sp, panes: ps, terminals: every, chatSeen = {}, pings = {}, modWords = new Map(), away = new Set() }) {
  const terms = reached(every, away);
  const paned = new Set(ps.map((p) => p.terminal).filter(Boolean));
  const byAddress = new Map(terms.map((k) => [k.address, k]));
  const word = (k) => (typeof k?.status === "string" ? k.status : k?.status?.state) ?? null;
  const seenInChat = (addrs) => {
    const done = addrs.filter((a) => word(byAddress.get(a)) === "done");
    return done.length > 0 && done.every((a) => (chatSeen[a] ?? -1) >= (byAddress.get(a).turn ?? 0));
  };
  const kids = terms.filter((x) => x.parent && x.state === "live" && !paned.has(x.address));
  const kidsOf = new Map();
  for (const k of kids) { const l = kidsOf.get(k.parent); if (l) l.push(k); else kidsOf.set(k.parent, [k]); }
  const termsOf = new Map();
  for (const p of ps) if (p.terminal) { const l = termsOf.get(p.tab); if (l) l.push(p.terminal); else termsOf.set(p.tab, [p.terminal]); }
  const under = (addrs) => {
    let found = null;
    const seen = new Set(), all = [], walk = (addr) => {
      for (const k of kidsOf.get(addr) ?? []) if (!seen.has(k.address)) {
        seen.add(k.address);
        all.push(k.address);
        const w = word(k);
        if (w === "blocked" || w === "error") found = "blocked"; else if (w === "working" && found !== "blocked") found = "working";
        walk(k.address);
      }
    };
    addrs.forEach(walk);
    return { word: found, addresses: all };
  };
  const agentAt = new Set(terms.filter((k) => k.status && (typeof k.status === "string" || k.status.app)).map((k) => k.address));
  const out = new Map(), pinged = livePings(pings ?? {}, (a) => agentAt.has(a));
  for (const s of sp) for (const tab of s.tabs ?? []) {
    if (away.has(s.machine ?? null)) { out.set(tab.id, null); continue; }
    const here = termsOf.get(tab.id) ?? [];
    const sub = under(here);
    const mods = modWords.get(tab.id) ?? [];
    const parts = [tab.status ?? null, ...here.map((a) => { const w = word(byAddress.get(a)); return w === "error" ? "blocked" : w; }), sub.word, ...mods];
    const loud = parts.includes("blocked") ? "blocked" : parts.includes("working") ? "working" : mods.includes("done") ? "done" : tab.status ?? null;
    const st = pingBlocked(loud, [...here, ...sub.addresses], pinged);
    const quiet = st === "done" && seenInChat(here);
    out.set(tab.id, !quiet && (st === "blocked" || st === "working" || st === "done") ? st : null);
  }
  return out;
}

export { agentKids, isAgent, sessionStatusesOf, subAgentStatusesOf };
