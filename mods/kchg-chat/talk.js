// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { sidOf } from './sessionguard.js';

const withoutNote = (text) => (String(text ?? ""));
function promptText(d) {
  if (d.isMeta || d.isCompactSummary || d.isSidechain || d.isVisibleInTranscriptOnly) return null;
  const kind = d.origin?.kind;
  if (kind && kind !== "human") return null;
  const c = d.message?.content;
  const parts = typeof c === "string" ? [c] : Array.isArray(c) ? c.filter((x) => x?.type === "text").map((x) => x.text) : [];
  const text = parts.filter((x) => !/^\[Image: (source|original)\b/.test(String(x).trim())).join("\n");
  const s = text.replace(/<\/?pasted_content[^>]*>/g, "").trim();
  if (!s || /^\[Request interrupted/.test(s) || /^<(command-|local-command|system-reminder|task-notification|bash-)/.test(s)) return null;
  return s;
}

function prompt(s, ts, owner = null) {
  const hcm = s.match(/^<hc from="([^"]+)">([\s\S]*?)(<\/hc>)?$/);
  if (hcm) return { who: "hc", from: hcm[1].split(" ")[0], text: hcm[2].trim(), ts };
  const bare = s.replace(/^(?:\[Image #\d+\]\s*)+/, "");
  const kc = bare.match(/^\[Ka-Chat!\] (?:\([^()]* is reading this in Ka-Chat![^)]*\) )?([\s\S]*)$/);
  const words = kc ? withoutNote(kc[1]) : bare;
  return { who: "you", text: words.replace(/\[Image #\d+\]\s*/g, "").trim(), ts, kachat: Boolean(kc) };
}

const PIC_PATH = /^\s*(?:\/|~\/)[^\n]*\.(?:png|jpe?g|gif|webp|heic|tiff?)\s*$/i;
function wholeWords(text) {
  return withoutNote(text).split("\n").filter((l) => !PIC_PATH.test(l)).join(" ")
    .replace(/\[Ka-Chat!\]\s*/g, "").replace(/\([^()]* is reading this in Ka-Chat![^)]*\)\s*/g, "")
    .replace(/\[(Image #\d+|Image: [^\]]*|Pasted text #\d+[^\]]*)\]/g, "").replace(/\s+/g, " ").trim();
}
const picLines = (text) => String(text ?? "").split("\n").filter((l) => PIC_PATH.test(l)).map((l) => l.trim());
const names = (paths) => new Set(paths.map((p) => p.normalize("NFC")));
const sentPics = (s) => names(s.there ?? picLines(s.text));
const itemPics = (y) => names([...(y.paths ?? []), ...picLines(y.text)]);
function sameLine(sent, item, part = false) {
  const s = typeof sent === "string" ? { text: sent } : sent, w = wholeWords(s.text), mine = sentPics(s), its = itemPics(item);
  if (mine.size !== its.size || [...mine].some((p) => !its.has(p)) || (item.pics?.length ?? 0) > its.size) return false;
  const text = String(item.text ?? ""), cut = part && text.endsWith(CUT_NOTE.trim()) ? wholeWords(text.slice(0, -CUT_NOTE.trim().length)) : "";
  return w ? w === wholeWords(text) || (cut.length > LINE_CAP / 2 && w.startsWith(cut)) : mine.size > 0 && !wholeWords(text);
}

const ANSWER_CAP = 200;
async function talkOfInPieces(lines, owner = null, offs = null, pause = NO_PAUSE, opts = {}) {
  const st = talkStart(owner, offs);
  await inPieces(lines.length, (li) => stepSafely(st, lines[li], li), pause, opts);
  return talkEnd(st);
}
const talkStart = (owner, offs) => ({ owner, offs, items: [], reply: null });
const talkEnd = (st) => { if (st.reply) st.items.push(st.reply); st.reply = null; return st.items; };
function stepSafely(st, l, li) { try { talkStep(st, l, li); } catch (_e) { } }
function talkStep(st, l, li) {
  const { owner, offs, items } = st;
  const flush = () => { if (st.reply) items.push(st.reply); st.reply = null; };
  {
    if (!l.startsWith("{")) return;
    let d;
    try { d = JSON.parse(l); } catch (_e) { return; }
    if (d.type === "attachment" && d.attachment?.type === "queued_command") {
      const q = d.attachment;
      if (q.commandMode && q.commandMode !== "prompt") return;
      d = { type: "user", timestamp: q.timestamp ?? d.timestamp, origin: typeof q.origin === "object" ? q.origin : undefined, message: { content: q.prompt },
        paths: Array.isArray(q.inlinedImagePaths) ? q.inlinedImagePaths.filter((p) => typeof p === "string") : null };
    }
    const ts = Date.parse(d.timestamp ?? "") || 0;
    if (d.type === "user") {
      if (d.isMeta) {
        const paths = (Array.isArray(d.message?.content) ? d.message.content : []).map((x) => (typeof x?.text === "string" ? x.text.trim().match(/^\[Image: source: ([\s\S]+)\]$/)?.[1] : null)).filter(Boolean);
        if (paths.length && st.pic && (st.pic.id == null || d.promptId == null || st.pic.id === d.promptId)) st.pic.item.paths = [...(st.pic.item.paths ?? []), ...paths];
      }
      const s = promptText(d);
      if (!s) { if (!d.isMeta && d.origin?.kind && d.origin.kind !== "human") flush(); return; }
      flush();
      const c = d.message?.content, pics = Array.isArray(c) ? c.filter((x) => x?.type === "image" && x.at != null).map((x) => ({ at: x.at, n: x.n, media: x.media_type })) : [];
      const item = pics.length ? { ...prompt(s, ts, owner), pics } : prompt(s, ts, owner);
      if (d.paths?.length) item.paths = d.paths;
      st.pic = pics.length && !item.paths ? { item, id: d.promptId ?? null } : null;
      if (offs?.[li] != null) item.off = offs[li];
      items.push(item);
    } else if (d.type === "tool-result") {
      for (const id of Array.isArray(d.ids) ? d.ids : []) {
        const q = st.asks?.get(id);
        if (q == null) continue;
        st.asks.delete(id);
        flush();
        const answer = typeof d.answer === "string" ? d.answer.slice(0, ANSWER_CAP) : "";
        items.push({ who: "answer", question: q, text: d.error || !answer ? "" : answer, declined: Boolean(d.error) || !answer, ts });
      }
    } else if (d.type === "assistant" && !d.isSidechain && !d.isApiErrorMessage) {
      if (Array.isArray(d.message?.content)) for (const x of d.message.content) {
        if (x?.type === "tool_use" && x.name === "AskUserQuestion" && typeof x.id === "string") {
          (st.asks ??= new Map()).set(x.id, String(x.input?.questions?.[0]?.question ?? "").replace(/\s+/g, " ").trim().slice(0, ANSWER_CAP));
          if (st.asks.size > 16) st.asks.delete(st.asks.keys().next().value);
        }
      }
      const c = d.message?.content, parts = typeof c === "string" ? (c.trim() ? [{ type: "text", text: c }] : []) : Array.isArray(c) ? c.filter((x) => x?.type === "text" && typeof x.text === "string" && x.text.trim()) : [];
      if (parts.length) st.reply = { who: "it", text: parts.map((x) => x.text.trim()).join("\n\n"), ts };
    }
  }
}
const STEP_LINES = 400;
function lastStep(lines) {
  for (let i = (lines?.length ?? 0) - 1, n = 0; i >= 0 && n < STEP_LINES; i--, n++) {
    const l = lines[i];
    if (!l?.startsWith("{")) continue;
    let d;
    try { d = JSON.parse(l); } catch (_e) { continue; }
    if (d.type === "attachment" && d.attachment?.type === "queued_command") return null;
    if (d.type === "user") { if (promptText(d)) return null; continue; }
    if (d.type !== "assistant" || d.isSidechain || d.isApiErrorMessage) continue;
    const ts = Date.parse(d.timestamp ?? "") || 0, c = d.message?.content;
    const parts = typeof c === "string" ? [{ type: "text", text: c }] : Array.isArray(c) ? c : [];
    for (let k = parts.length - 1; k >= 0; k--) {
      const x = parts[k];
      if (x?.type === "tool_use") return { kind: "tool", text: toolWords(x.name, x.input), ts };
      if (x?.type === "text" && x.text?.trim()) return { kind: "words", text: x.text.trim(), ts };
    }
  }
  return null;
}
const fileName = (p) => { const s = String(p ?? "").split("/").filter(Boolean).pop() ?? ""; return s.length > 40 ? `${s.slice(0, 39)}…` : s; };
function toolWords(name, input = {}) {
  const f = fileName(input?.file_path ?? input?.notebook_path ?? input?.path);
  const n = String(name ?? "");
  if (n === "Read") return f ? `Reading ${f}` : "Reading a file";
  if (n === "Edit" || n === "MultiEdit" || n === "NotebookEdit") return f ? `Editing ${f}` : "Editing a file";
  if (n === "Write") return f ? `Writing ${f}` : "Writing a file";
  if (n === "Bash" || n === "BashOutput" || n === "KillShell") return "Running a command";
  if (n === "Grep" || n === "Glob" || n === "LS") return "Searching";
  if (n === "WebSearch") return "Searching the web";
  if (n === "WebFetch") return "Reading a web page";
  if (n === "Task" || n === "Agent") return "Asking a helper";
  if (n === "TodoWrite") return "Updating its plan";
  if (n === "Skill") return "Using a skill";
  if (n === "ToolSearch") return "Looking for a tool";
  const mcp = n.match(/^mcp__([^_]+(?:_[^_]+)*?)__/);
  if (mcp) return `Using ${mcp[1].replace(/^claude_ai_/, "").replace(/_/g, " ")}`;
  return n ? `Using ${n}` : "Working";
}

const NO_PAUSE = async () => {};
async function inPieces(n, fn, pause = NO_PAUSE, { budget = 8, now = Date.now } = {}) {
  let t = now();
  for (let i = 0; i < n; i++) {
    fn(i);
    if (i + 1 < n && now() - t >= budget) { pieces.note(now() - t); await pause(0); t = now(); }
  }
  pieces.note(now() - t);
}
const pieces = { longest: 0, count: 0, note(ms) { this.count++; if (ms > this.longest) this.longest = ms; },
  take() { const r = { longest: this.longest, count: this.count }; this.longest = 0; this.count = 0; return r; } };

const GIVE_UP = 10 * 60000;
function settle(sent, address, items, { path = null, mark = null, now = Date.now(), size = null } = {}) {
  if (!mark || mark.path !== path) mark = { path, off: -1, base: size ?? Infinity };
  let readTs = null;
  const from = (s) => (s.born ? (sidOf(path) === s.born ? 0 : null) : s.after == null ? null : s.path && s.path === path ? s.after : mark.base);
  sent = sent.map((s) => (s.key !== address || now - s.ts <= GIVE_UP ? s
    : s.state === "delivered" || s.state === "queued" ? { ...s, state: "sent" }
    : s.state === "unconfirmed" ? { ...s, state: "unsure" } : s));
  const mine = items.filter((y) => y.who === "you" && !y.room && y.off != null).sort((a, b) => a.off - b.off);
  const arrived = new Set();
  let last = null, rest = [];
  const taken = new Set(), first = mark.off;
  for (const s of [...sent].filter((x) => x.key === address && from(x) != null && x.state !== "failed").sort((a, b) => a.ts - b.ts)) {
    const at = from(s), one = (y) => sendsOf(y).findIndex((p) => sameLine(s, p));
    const k = last && last.off >= at ? rest.findIndex((p) => sameLine(s, p)) : -1;
    if (k >= 0) { arrived.add(s); rest.splice(k, 1); continue; }
    const x = mine.find((y) => y.off > mark.off && y.off >= at && (sameLine(s, y, true) || one(y) >= 0));
    if (!x) continue;
    arrived.add(s); taken.add(x); mark = { path, off: x.off }; readTs = x.ts; last = x;
    rest = sendsOf(x);
    const j = one(x);
    if (j >= 0) rest.splice(j, 1); else rest = [];
  }
  for (const s of sent.filter((x) => x.key === address && from(x) != null && x.state === "failed" && (x.born || (x.path && x.path === path)))) {
    const x = mine.find((y) => y.off > first && y.off >= from(s) && y.kachat && !taken.has(y) && sameLine(s, y));
    if (!x) continue;
    arrived.add(s); taken.add(x);
    if (x.off > mark.off) { mark = { path, off: x.off }; readTs = x.ts; }
  }
  return { sent: sent.filter((s) => !arrived.has(s)), readTs, mark, arrived: [...arrived] };
}
function sendsOf(y) {
  const parts = String(y.text ?? "").split(/\n+(?=\[Ka-Chat!\])/);
  return parts.length > 1 && !y.pics?.length ? parts.map((text) => ({ text })) : [];
}

function mergeHeld(c, got) {
  if (c && c.path === got.path && got.size >= c.end) {
    if (got.start === c.end) return { ...c, size: got.size, end: got.end, lines: [...c.lines, ...got.lines], offs: [...c.offs, ...got.offs] };
    if (got.end === c.start) return { ...c, size: got.size, start: got.start, lines: [...got.lines, ...c.lines], offs: [...got.offs, ...c.offs] };
    if (got.start >= c.start && got.end <= c.end) return { ...c, size: got.size };
  }
  return { ...got };
}
const isPrompt = (l) => (l.includes('"type":"user"') || l.includes('"type":"queued_command"')) && !l.includes('"isMeta":true');
const prompts = (lines) => lines.reduce((n, l) => n + (isPrompt(l) ? 1 : 0), 0);
function nextHeld(was, got, max, reading = false) {
  const next = mergeHeld(was, got);
  const same = was && next.path === was.path;
  next.paged = Boolean(same && (next.start < was.start || (was.paged && next.start <= was.start) || (reading && prompts(next.lines) > max)));
  return next.paged ? next : trimHeld(next, max);
}
function trimHeld(c, max) {
  if (prompts(c.lines) <= max) return c;
  let keep = Math.floor(max * 0.75), i = c.lines.length;
  while (i > 0 && keep > 0) { i--; if (isPrompt(c.lines[i])) keep--; }
  return { ...c, start: c.offs[i], lines: c.lines.slice(i), offs: c.offs.slice(i) };
}

const LINE_CAP = 8000;
const CUT_NOTE = "\n\n[Cut in Ka-Chat!: the rest is in the terminal.]";
function capLine(line, cap = LINE_CAP) {
  if (line.length <= cap) return line;
  let d;
  try { d = JSON.parse(line); } catch (_e) { return "{}"; }
  const cut = (t) => (typeof t === "string" && t.length > cap ? (t.endsWith(CUT_NOTE) ? t.slice(0, -CUT_NOTE.length) : t).slice(0, cap) + CUT_NOTE : t);
  const c = d.message?.content;
  if (typeof c === "string") d.message.content = cut(c);
  else if (Array.isArray(c)) d.message.content = c.map((x) => (x?.type === "text" ? { ...x, text: cut(x.text) } : x));
  if (typeof d.attachment?.prompt === "string") d.attachment.prompt = cut(d.attachment.prompt);
  return JSON.stringify(d);
}
const unpaged = (c, max) => (c?.paged ? trimHeld({ ...c, paged: false }, max) : c);
const heldBytes = (c) => 2 * (c?.lines ?? []).reduce((n, l) => n + l.length, 0);
function heldToDrop(entries, { open = null, recent = 4, ceiling = 4 * 1024 * 1024 } = {}) {
  const keep = entries.filter((e) => e.address !== open && e.opened > 0).sort((a, b) => b.opened - a.opened).slice(0, recent);
  let total = entries.filter((e) => e.address === open).reduce((n, e) => n + e.bytes, 0);
  const kept = new Set(open != null ? [open] : []);
  for (const e of keep) { if (total + e.bytes > ceiling) break; total += e.bytes; kept.add(e.address); }
  return entries.filter((e) => !kept.has(e.address)).map((e) => e.address);
}

const TAIL_ITEMS = 24, TAIL_BYTES = 64 * 1024;
function tailOf(talk) {
  if (!talk || !Array.isArray(talk.items) || !talk.items.length) return null;
  let items = talk.items.slice(-TAIL_ITEMS), filled = false;
  while (items.length > 1 && 2 * JSON.stringify(items).length > TAIL_BYTES) { items = items.slice(1); filled = true; }
  return { items, cut: Boolean(talk.cut) || items.length < talk.items.length, filled };
}
const tailDraws = (tail, page = TAIL_ITEMS) => Boolean(tail) && (tail.items.length >= page || !tail.cut || Boolean(tail.filled));

export { ANSWER_CAP, CUT_NOTE, GIVE_UP, LINE_CAP, NO_PAUSE, TAIL_BYTES, TAIL_ITEMS, capLine, heldBytes, heldToDrop, inPieces, lastStep, mergeHeld, nextHeld, pieces, prompts, sameLine, settle, tailDraws, tailOf, talkOfInPieces, toolWords, trimHeld, unpaged, wholeWords };
