// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const AGY = /antigravity|(^|[^a-z0-9])agy([^a-z0-9]|$)/;
function dotKind(app) {
  const k = String(app ?? "").toLowerCase();
  return /codex/.test(k) ? "codex" : /claude/.test(k) ? "claude" : AGY.test(k) ? "agy" : null;
}

export { dotKind };
