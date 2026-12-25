// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const PINGS = "kchg-chat.pings";

function pingBlocked(status, addresses, pings) {
  return (addresses ?? []).some((a) => pings?.[a]) ? "blocked" : status;
}

function livePings(pings, isAgent) {
  return Object.fromEntries(Object.entries(pings ?? {}).filter(([a]) => isAgent(a)));
}

const sameAsk = (file, at) => Boolean(file) && (at == null || Number(file.at) === Number(at));

export { PINGS, livePings, pingBlocked, sameAsk };
