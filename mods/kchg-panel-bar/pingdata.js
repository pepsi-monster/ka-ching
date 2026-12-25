// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const PINGS = "kchg-chat.pings";

function livePings(pings, isAgent) {
  return Object.fromEntries(Object.entries(pings ?? {}).filter(([a]) => isAgent(a)));
}

export { PINGS, livePings };
