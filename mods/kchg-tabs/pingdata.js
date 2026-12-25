// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
const PINGS = "kchg-chat.pings";

function pingBlocked(status, addresses, pings) {
  return (addresses ?? []).some((a) => pings?.[a]) ? "blocked" : status;
}

function livePings(pings, isAgent) {
  return Object.fromEntries(Object.entries(pings ?? {}).filter(([a]) => isAgent(a)));
}

export { PINGS, livePings, pingBlocked };
