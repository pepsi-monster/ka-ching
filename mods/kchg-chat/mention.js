// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const MENTION_ROWS = 7;
const QUERY_MAX = 40;
const ADDRESS = "(?:[A-Za-z0-9._-]+\\/)?t[0-9a-z]+";
const FULL = new RegExp(`@([^\\n@()]+?) \\((?:([^\\n()]+?), )?(${ADDRESS})\\)`, "g");

function mentionText({ name, space, address }) {
  const n = String(name ?? "").trim();
  return space ? `@${n} (${space}, ${address})` : `@${n} (${address})`;
}
const mentionLabel = ({ name }) => `@${String(name ?? "").trim()}`;

function mentionsIn(text) {
  const s = String(text ?? ""), out = [];
  for (const m of s.matchAll(FULL)) out.push({ start: m.index, end: m.index + m[0].length, name: m[1], space: m[2] ?? null, address: m[3], text: m[0] });
  return out;
}

const mdEscape = (s) => s.replace(/([\\`*_~[\]<>])/g, "\\$1");
function shortMentions(text, { markdown = true } = {}) {
  const s = String(text ?? "");
  if (!s.includes("@")) return s;
  return s.replace(FULL, (_m, name) => (markdown ? `**@${mdEscape(name)}**` : `@${name}`));
}

function atQuery(text, caret, skip = []) {
  const s = String(text ?? "");
  const c = Math.max(0, Math.min(Number.isFinite(caret) ? caret : s.length, s.length));
  const lineStart = s.lastIndexOf("\n", c - 1) + 1;
  const at = s.lastIndexOf("@", c - 1);
  if (at < lineStart) return null;
  if (at > 0 && !/[\s(\[{"'“‘]/.test(s[at - 1])) return null;
  const query = s.slice(at + 1, c);
  if (query.length > QUERY_MAX || /^\s/.test(query)) return null;
  if (mentionsIn(s).some((m) => at >= m.start && at < m.end)) return null;
  if ((skip ?? []).some((r) => r && at >= r.start && at < r.end)) return null;
  return { start: at, end: c, query };
}

function mentionRows(rooms, query, { self = null, space = null } = {}) {
  const q = String(query ?? "").toLocaleLowerCase();
  const all = (rooms ?? []).filter((r) => r && r.address && r.address !== self && r.name);
  const same = new Map();
  for (const r of all) { const k = `${r.space ?? ""}\u0000${r.name}`; same.set(k, (same.get(k) ?? 0) + 1); }
  const hit = (r) => !q || String(r.name).toLocaleLowerCase().includes(q) || String(r.space ?? "").toLocaleLowerCase().includes(q);
  const mine = (r) => (space != null && r.space === space ? 0 : 1);
  return all.filter(hit)
    .sort((a, b) => (mine(a) - mine(b)) || ((b.at || 0) - (a.at || 0)) || String(a.name).localeCompare(String(b.name)) || String(a.address).localeCompare(String(b.address)))
    .map((r) => ({ ...r, showAddress: (same.get(`${r.space ?? ""}\u0000${r.name}`) ?? 0) > 1 }));
}

function mentionKey({ key, open = false, rows = 0 }) {
  if (!open) return key === "enter" ? "send" : null;
  if (key === "up" || key === "down" || key === "first" || key === "last") return rows ? key : null;
  if (key === "tab" || key === "enter") return rows ? "pick" : "close";
  if (key === "escape") return "close";
  return null;
}
const mentionStep = (at, dir, n) => (n ? (dir === "down" ? (at >= n - 1 ? 0 : at + 1) : (at <= 0 ? n - 1 : at - 1)) : 0);
function mentionTop(top, at, n, rows = MENTION_ROWS) {
  const most = Math.max(0, n - rows);
  let t = Math.max(0, Math.min(top ?? 0, most));
  if (at < t) t = at;
  if (at >= t + rows) t = at - rows + 1;
  return Math.max(0, Math.min(t, most));
}

function putMention(text, q, room) {
  const s = String(text ?? ""), full = mentionText(room);
  const after = s.slice(q.end), gap = after.startsWith(" ") ? "" : " ";
  return { text: s.slice(0, q.start) + full + gap + after, caret: q.start + full.length + 1 };
}

function draftContent(text) {
  const s = String(text ?? "");
  return { text: s, tokens: mentionsIn(s).map((m, i) => ({ range: { start: m.start, end: m.end },
    token: { id: `kc-m-${i}-${m.address}`, text: m.text, label: mentionLabel(m) } })) };
}
function expandContent(content) {
  const s = String(content?.text ?? "");
  const spans = [...(content?.tokens ?? [])].filter((x) => x?.range && x?.token).sort((a, b) => b.range.start - a.range.start);
  let out = s;
  for (const { range, token } of spans) {
    const full = String(token.text ?? token.label ?? "");
    if (out.slice(range.start, range.end) === full) continue;
    out = out.slice(0, range.start) + full + out.slice(range.end);
  }
  return out;
}

function mentionSpans(md) {
  const s = String(md ?? ""), out = [];
  if (!s.includes("**@")) return out;
  const re = /\*\*@(?:\\.|[^*\\\n])+\*\*/g;
  let m;
  while ((m = re.exec(s)) && out.length < 20) out.push([m.index, m.index + m[0].length]);
  return out;
}
const tokenAddress = (token) => String(token?.id ?? "").match(/^kc-m-\d+-(.+)$/)?.[1] ?? null;

export { MENTION_ROWS, atQuery, draftContent, expandContent, mentionKey, mentionLabel, mentionRows, mentionSpans, mentionStep, mentionText, mentionTop, mentionsIn, putMention, shortMentions, tokenAddress };
