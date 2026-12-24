// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { livePings } from './pingdata.js';

function subAgentStatusesOf({ panes: ps, terminals: terms, pings = {} }) {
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

export { subAgentStatusesOf };
