// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const awayOf = (list) => new Set((list ?? []).filter((m) => m.layout === "unavailable").map((m) => m.name ?? null));

export { awayOf };
