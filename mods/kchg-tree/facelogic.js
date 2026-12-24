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

function tabFaceAgent(tabId, all, terms) {
  const born = (x) => terms.find((k) => k.address === x.address)?.created_ms ?? Infinity;
  return all.filter((x) => x.tab === tabId && faceKind(x.app, x.program)).reduce((m, x) => (!m || born(x) < born(m) ? x : m), null);
}

function faceIndex(all, terms, panes = []) {
  const born = new Map(terms.map((k) => [k.address, k.created_ms ?? Infinity]));
  const first = new Map(), byTab = new Map(), byPane = new Map();
  for (const x of all) {
    if (x.pane && !byPane.has(x.pane)) byPane.set(x.pane, x);
    if (!x.tab || !faceKind(x.app, x.program)) continue;
    const m = first.get(x.tab);
    if (!m || (born.get(x.address) ?? Infinity) < (born.get(m.address) ?? Infinity)) first.set(x.tab, x);
  }
  for (const p of panes) { const l = byTab.get(p.tab); if (l) l.push(p); else byTab.set(p.tab, [p]); }
  return { first, byTab, byPane };
}

function agentKeyOf(a, all, terms, index = null) {
  if (!a?.tab) return faceKey.term(a?.address);
  const first = index ? index.first.get(a.tab) ?? null : tabFaceAgent(a.tab, all, terms);
  return first && first.address !== a.address ? faceKey.term(a.address) : faceKey.tab(a.tab);
}

const macOfAddress = (address) => (String(address).includes("/") ? String(address).split("/")[0] : null);
function aliveNow({ spaces = [], terminals = [], machines = [] } = {}) {
  const listed = {};
  for (const s of spaces ?? []) for (const c of s?.tabs ?? []) if (c?.id) listed[faceKey.tab(c.id)] = s.machine ?? null;
  for (const k of terminals ?? []) if (k?.address && k.state === "live") listed[faceKey.term(k.address)] = macOfAddress(k.address);
  return { listed, machines: (machines ?? []).map((m) => ({ name: m?.name ?? null, ready: m?.layout === "ready" })) };
}

const MARK_FROM = 24;
const kindAt = (kind, size) => (kind && kind !== "face" && size >= MARK_FROM ? `${kind}-mark` : kind);
function facePathAt(path, kind, size) {
  const k = kindAt(kind, size);
  return path && k !== kind && /-v\d+-[0-9a-f]{6}\.svg$/.test(path) ? path.replace(`-${kind}-`, `-${k}-`) : path;
}

export { MARK_FROM, agentKeyOf, aliveNow, faceIndex, faceKey, faceKind, facePathAt, kindAt, tabFaceAgent };
