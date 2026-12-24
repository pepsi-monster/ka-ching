// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const FRESH_MS = 60000;

const isFresh = (since, now = Date.now()) => Number.isFinite(since) && since > 0 && now - since < FRESH_MS;

export { FRESH_MS, isFresh };
