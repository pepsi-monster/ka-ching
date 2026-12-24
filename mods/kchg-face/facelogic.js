// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
function shapeName(v) {
  if (!v) return "None";
  const m = /^([a-z]+?)(\d+)$/.exec(v);
  if (!m) return v;
  const word = m[1] === "variant" ? "Style" : m[1][0].toUpperCase() + m[1].slice(1);
  return `${word} ${Number(m[2])}`;
}
const cycle = (list, cur, d) => list[(Math.max(0, list.indexOf(cur)) + d + list.length) % list.length];

const MARK_FROM = 24;
const kindAt = (kind, size) => (kind && kind !== "face" && size >= MARK_FROM ? `${kind}-mark` : kind);
function facePathAt(path, kind, size) {
  const k = kindAt(kind, size);
  return path && k !== kind && /-v\d+-[0-9a-f]{6}\.svg$/.test(path) ? path.replace(`-${kind}-`, `-${k}-`) : path;
}

export { MARK_FROM, cycle, facePathAt, kindAt, shapeName };
