// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { subAgentStatusesOf } from './status.js';

function paneOf(address, byAddress, panes, hops = 8) {
  let k = byAddress.get(address);
  for (let i = 0; k && i < hops; i++) {
    const p = panes.find((x) => x.terminal === k.address);
    if (p) return p;
    k = byAddress.get(k.parent);
  }
  return null;
}

function peekFacts(address, { terminals, panes, pings = {}, away }, tabName = () => null) {
  const byAddress = new Map(terminals.map((k) => [k.address, k]));
  const k = byAddress.get(address);
  const home = panes.some((p) => p.terminal === address);
  const status = home ? null : subAgentStatusesOf({ panes, terminals, pings, away }).get(address) ?? null;
  let parent = null;
  if (k?.parent) {
    const p = paneOf(k.parent, byAddress, panes);
    parent = { address: k.parent, name: (p && tabName(p.tab)) || k.parent };
  }
  return { name: k?.name || k?.title || address || "", status, home, parent, program: k?.program ?? null, app: k?.status?.app ?? null };
}

export { peekFacts };
