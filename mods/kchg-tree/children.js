// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { agentKids } from './status.js';

function tabSubs({ paneTerminals, terminals, kidStatus, showAll = false }) {
  const paned = new Set(paneTerminals);
  const unpaned = terminals.filter((x) => !paned.has(x.address));
  const when = (k) => k.status_ms ?? k.created_ms ?? 0;
  const subs = paneTerminals.flatMap((addr) => agentKids(unpaned, addr)).sort((x, y) => when(y) - when(x));
  const busy = subs.filter((k) => (kidStatus.get(k.address) ?? null) !== null);
  const quiet = subs.filter((k) => !busy.includes(k));
  const quietShown = showAll ? quiet : quiet.slice(0, 2);
  return { busy, quiet, quietShown, hidden: quiet.length - quietShown.length };
}

const nameLoud = (status) => status === "blocked" || status === "done";

const subLight = (kidStatus, k) => kidStatus.get(k.address) ?? null;

const rowKey = {
  machine: (key) => `m:${key}`,
  space: (id) => `s:${id}`,
  tab: (id) => `t:${id}`,
  more: (tabId) => `f:${tabId}`,
  sub: (address) => `k:${address}`,
};

const rowMenu = (tab, target) => ({ mod: "kchg-menu", kind: "popup", frame: "none", at: "pointer", width: 220, props: { tab, target } });

export { nameLoud, rowKey, rowMenu, subLight, tabSubs };
