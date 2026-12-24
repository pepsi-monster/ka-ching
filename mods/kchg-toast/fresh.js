// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "toast" (Apache License 2.0), changed.
const FRESH_MS = 60000;

const isFresh = (since, now = Date.now()) => Number.isFinite(since) && since > 0 && now - since < FRESH_MS;

export { FRESH_MS, isFresh };
