// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
function jumpKey(e) {
  const m = e?.modifiers ?? {};
  if (m.control || m.alt) return null;
  if ((e.key === "home" || e.key === "end") && !m.platform) return e.key === "home" ? "first" : "last";
  if ((e.key === "up" || e.key === "down") && m.platform && !m.shift) return e.key === "up" ? "first" : "last";
  return null;
}

export { jumpKey };
