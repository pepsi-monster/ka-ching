// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
const awayOf = (list) => new Set((list ?? []).filter((m) => m.layout === "unavailable").map((m) => m.name ?? null));
const onAway = (away, address) => away.size > 0 && away.has(String(address).includes("/") ? String(address).split("/")[0] : null);

export { awayOf, onAway };
