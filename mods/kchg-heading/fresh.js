// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const FRESH_MS = 60000;

const isFresh = (since, now = Date.now()) => Number.isFinite(since) && since > 0 && now - since < FRESH_MS;
const freshUntil = (since, now = Date.now()) => (isFresh(since, now) ? since + FRESH_MS : null);
function nextRest(sinces, now = Date.now()) {
  const ends = sinces.map((s) => freshUntil(s, now)).filter((x) => x !== null);
  return ends.length ? Math.min(...ends) : null;
}
function restsDue(log = {}, statuses = new Map(), now = Date.now()) {
  const busy = (tab) => statuses.get(tab) === "working" || statuses.get(tab) === "blocked";
  return nextRest(Object.entries(log ?? {}).filter(([tab]) => !busy(tab)).map(([, at]) => at), now);
}

export { FRESH_MS, freshUntil, isFresh, nextRest, restsDue };
