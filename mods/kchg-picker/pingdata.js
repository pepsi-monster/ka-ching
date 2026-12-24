// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
function pingBlocked(status, addresses, pings) {
  return (addresses ?? []).some((a) => pings?.[a]) ? "blocked" : status;
}

function livePings(pings, isAgent) {
  return Object.fromEntries(Object.entries(pings ?? {}).filter(([a]) => isAgent(a)));
}

export { livePings, pingBlocked };
