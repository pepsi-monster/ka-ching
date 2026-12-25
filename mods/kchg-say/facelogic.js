// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const faceKey = { tab: (id) => `tab:${id}`, term: (address) => `term:${address}` };

const AGY = /antigravity|(^|[^a-z0-9])agy([^a-z0-9]|$)/;
function faceKind(app, program) {
  for (const v of [app, program?.key, program?.name]) {
    const k = String(v ?? "").toLowerCase();
    if (/claude/.test(k) && !/codex/.test(k)) return "claude";
    if (/codex/.test(k) && !/claude/.test(k)) return "codex";
    if (AGY.test(k) && !/claude|codex/.test(k)) return "agy";
  }
  const k = `${app ?? ""} ${program?.key ?? ""} ${program?.name ?? ""}`.toLowerCase();
  return /claude/.test(k) ? "claude" : /codex/.test(k) ? "codex" : AGY.test(k) ? "agy" : null;
}

const MARK_FROM = 24;
const kindAt = (kind, size) => (kind && kind !== "face" && size >= MARK_FROM ? `${kind}-mark` : kind);
function facePathAt(path, kind, size) {
  const k = kindAt(kind, size);
  return path && k !== kind && /-v\d+-[0-9a-f]{6}\.svg$/.test(path) ? path.replace(`-${kind}-`, `-${k}-`) : path;
}

export { MARK_FROM, faceKey, faceKind, facePathAt, kindAt };
