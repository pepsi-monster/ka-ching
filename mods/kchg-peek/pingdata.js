// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
function livePings(pings, isAgent) {
  return Object.fromEntries(Object.entries(pings ?? {}).filter(([a]) => isAgent(a)));
}

export { livePings };
