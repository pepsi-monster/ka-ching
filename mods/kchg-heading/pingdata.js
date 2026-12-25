// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const PINGS = "kchg-chat.pings";

function parsePings(files) {
  const out = {};
  for (const f of files ?? []) {
    if (!String(f.name).endsWith(".json")) continue;
    try {
      const p = JSON.parse(f.text);
      if (!p?.address || !p.text) continue;
      const options = (Array.isArray(p.options) ? p.options : []).filter((o) => typeof o === "string" && o.trim()).slice(0, 4).map((o) => o.trim().slice(0, 60));
      out[p.address] = { text: String(p.text), at: Number(p.at) || 0, ...(options.length ? { options } : {}) };
    } catch (_e) { }
  }
  return out;
}

function newPings(was, now) {
  return Object.entries(now ?? {}).filter(([a, p]) => !was?.[a] || was[a].at !== p.at).map(([address, p]) => ({ address, ...p }));
}

function pingBlocked(status, addresses, pings) {
  return (addresses ?? []).some((a) => pings?.[a]) ? "blocked" : status;
}

function livePings(pings, isAgent) {
  return Object.fromEntries(Object.entries(pings ?? {}).filter(([a]) => isAgent(a)));
}
const PING_MAX_AGE = 24 * 3600 * 1000;
function staleOnes(pings, terminals, now = Date.now()) {
  const state = new Map((terminals ?? []).map((k) => [k.address, k.state]));
  return Object.entries(pings ?? {}).filter(([a, p]) => (state.has(a) && state.get(a) !== "live") || now - (p.at ?? 0) > PING_MAX_AGE).map(([a]) => a);
}

const askName = (ag, tab, address) => (tab?.named ? tab.name : ag?.title || ag?.program?.name) || ag?.tab_name || address;

export { PINGS, PING_MAX_AGE, askName, livePings, newPings, parsePings, pingBlocked, staleOnes };
