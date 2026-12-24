// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
function bestKeys(bindings) {
  const rank = (k) => (/(^|-)cmd-/.test(k) ? 0 : /-/.test(k) ? 1 : 2);
  return [...(bindings ?? [])].map((b) => (typeof b === "string" ? b : b?.keys)).filter(Boolean).sort((a, b) => rank(a) - rank(b))[0] ?? "";
}

export { bestKeys };
