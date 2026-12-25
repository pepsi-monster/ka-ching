// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "machine-add" (Apache License 2.0), changed.
function statusColor(t, status, fallback) {
  if (status === "done") return t.ansi2 ?? t.done ?? t.accent;
  if (status === "blocked") return t.blocked ?? fallback;
  if (status === "working") return t.working ?? fallback;
  return fallback;
}

export { statusColor };
