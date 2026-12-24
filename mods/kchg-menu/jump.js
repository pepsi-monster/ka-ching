// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "menu" (Apache License 2.0), changed.
function jumpKey(e) {
  const m = e?.modifiers ?? {};
  if (m.control || m.alt) return null;
  if ((e.key === "home" || e.key === "end") && !m.platform) return e.key === "home" ? "first" : "last";
  if ((e.key === "up" || e.key === "down") && m.platform && !m.shift) return e.key === "up" ? "first" : "last";
  return null;
}

function jumpTo(e, n) {
  const j = jumpKey(e);
  if (!j || !(n > 0)) return -1;
  return j === "first" ? 0 : n - 1;
}

export { jumpKey, jumpTo };
