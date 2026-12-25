// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { shortMentions } from './mention.js';

const PIC_LINE = /^\s*((?:\/|~\/)[^\n]*\.(?:png|jpe?g|gif|webp|heic|tiff?))\s*$/i;
const PICS_A_LINE = 12;
function picsToShow(text, { mine = false, folder = null, home = null } = {}) {
  const dir = String(folder ?? "").replace(/\/+$/, ""), own = dir.split("/").filter(Boolean).length >= 3;
  const out = [];
  for (const path of picPaths(text)) {
    const at = home ?? dir.match(/^\/Users\/[^/]+/)?.[0] ?? null;
    const full = path.startsWith("~/") ? (at ? `${at}${path.slice(1)}` : null) : path;
    if (!full || full.split("/").includes("..") || !(mine || (own && full.startsWith(`${dir}/`)))) continue;
    out.push({ path, full });
    if (out.length >= PICS_A_LINE) break;
  }
  return out;
}
function wordsBeside(text, shown) {
  if (!shown?.length) return String(text ?? "");
  const gone = new Set(shown.map((p) => p.path));
  return String(text ?? "").split("\n").filter((l) => !gone.has(l.match(PIC_LINE)?.[1])).join("\n").trim();
}
const opensLink = (url) => /^https?:\/\/[^\s/@\\]+(?:[/?#][^\s]*)?$/i.test(String(url ?? ""));
const picPaths = (text) => String(text ?? "").split("\n").map((l) => l.match(PIC_LINE)?.[1]).filter(Boolean);
const withoutPicPaths = (text) => String(text ?? "").split("\n").filter((l) => !PIC_LINE.test(l)).join("\n").trim();

function plainHeadings(text) {
  const H = "\u0000";
  return String(text ?? "").split(/(```[\s\S]*?(?:```|$))/).map((part, i) => (i % 2 ? part : part
    .replace(/^ {0,3}#{1,6}[ \t]+(.+?)[ \t#]*$/gm, `${H}**$1**${H}`)
    .replace(/^(?![ \t]*$)(?![ \t]*([-*+>]|\d+[.)])[ \t])(.+)\n[ \t]*(=+|-+)[ \t]*$/gm, `${H}**$2**${H}`)
    .replace(/([^\n])\n?\u0000/g, "$1\n\n").replace(/\u0000\n?(?=[^\n])/g, "\n\n").replace(/\u0000/g, "").replace(/\n{3,}/g, "\n\n")))
    .join("").replace(/^\n+/, "");
}

function namesForAddresses(text, members) {
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  const by = new Map(members.map((m) => [m.to, m.name]));
  if (!by.size) return text;
  const re = new RegExp(`(?<![\\w/@-])@?(${[...by.keys()].sort((a, b) => b.length - a.length).map(esc).join("|")})(?![\\w/-])`, "g");
  return String(text ?? "").split(/(```[\s\S]*?(?:```|$)|`[^`\n]*`)/).map((part, i) => (i % 2 ? part : part.replace(re, (_a, addr) => `@${by.get(addr)}`))).join("");
}

function mdParts(text) {
  const out = [], lines = text.split("\n");
  let md = [];
  const flush = () => { if (md.join("\n").trim()) out.push({ kind: "md", text: md.join("\n") }); md = []; };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^\s*```/.test(l)) {
      const body = [];
      while (++i < lines.length && !/^\s*```/.test(lines[i])) body.push(lines[i]);
      flush(); out.push({ kind: "code", text: body.join("\n") });
      continue;
    }
    if (/^\s*\|.*\|\s*$/.test(l) && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1] ?? "")) {
      const rows = [];
      for (; i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i]); i++) {
        if (/^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i])) continue;
        rows.push(lines[i].trim().replace(/^\||\|$/g, "").split("|"));
      }
      i--; flush(); out.push({ kind: "table", rows });
      continue;
    }
    md.push(l);
  }
  flush();
  return out.length ? out : [{ kind: "md", text }];
}

function rankRooms(rooms, q, rest) {
  q = String(q ?? "").trim().toLowerCase();
  if (!q) return rooms;
  const byName = rooms.filter((it) => String(it.name).toLowerCase().includes(q));
  return [...byName, ...rooms.filter((it) => !byName.includes(it) && String(rest(it) ?? "").toLowerCase().includes(q))];
}

const day = (ts) => new Date(ts).toDateString();
const apartOne = (a, b) => !a || !b || a.who !== b.who || a.from !== b.from || a.room !== b.room || b.ts - a.ts > 10 * 60000 || day(a.ts) !== day(b.ts);

function workingSplit(items, working, asking) {
  const askedAt = asking ? items.length : items.reduce((k, x, j) => (x.who !== "it" ? j : k), -1);
  const progress = working ? items.slice(askedAt + 1).filter((x) => x.who === "it").pop() ?? null : null;
  const shown = working ? items.filter((x, j) => !(j > askedAt && x.who === "it")) : items;
  return { askedAt, progress, shown };
}

function hardBreaks(text) {
  const lines = String(text ?? "").split("\n");
  let fence = false;
  return lines.map((l, i) => {
    if (/^\s*```/.test(l)) { fence = !fence; return l; }
    const next = lines[i + 1];
    return !fence && l.trim() && next != null && next.trim() && !/^\s*```/.test(next) ? `${l.replace(/\s+$/, "")}  ` : l;
  }).join("\n");
}

const PINNED = 1;
const maxFromBottom = (viewH, contentH) => Math.max(0, (contentH ?? 0) - (viewH ?? 0));
function wheel(fromBottom, dy, viewH, contentH) {
  return Math.min(maxFromBottom(viewH, contentH), Math.max(0, (fromBottom ?? 0) + (dy ?? 0)));
}

function mergeState(disk, mem) {
  const out = { ...(disk ?? {}), ...(mem ?? {}) };
  for (const k of ["drafts", "seen", "hinted", "places"]) if (disk?.[k] || mem?.[k]) out[k] = { ...(disk?.[k] ?? {}), ...(mem?.[k] ?? {}) };
  return out;
}
const pagedAfter = (older, before, after) => Boolean(older && after > before);
const leftRoom = (sent, key) => sent.filter((x) => x.key !== key || ["failed", "sending", "unconfirmed", "unsure"].includes(x.state));
const LINES_KEPT = 7 * 24 * 3600 * 1000;
function linesBack(lines, now = Date.now()) {
  return (Array.isArray(lines) ? lines : []).filter((x) => x && typeof x.key === "string" && typeof x.text === "string" && Number.isFinite(x.ts) && now - x.ts < LINES_KEPT)
    .map((x) => ({ ...x, pics: Array.isArray(x.pics) ? x.pics.filter((p) => typeof p === "string") : [], state: x.state === "sending" ? "unconfirmed" : x.state,
      back: Boolean(x.back) && !x.pics?.length }));
}
const SENT_LABEL = { sending: "Sending…", delivered: "Delivered", queued: "Waits · it's working", sent: "Sent", unconfirmed: "Not confirmed",
  unsure: "Not confirmed" };
const onItsWay = (s) => ["sending", "delivered", "queued", "unconfirmed"].includes(s.state);

const markOf = (held) => (held ? { after: held.end, path: held.path } : {});
function newSent(key, text, pics, held, now = Date.now()) {
  return { key, text, pics, ts: now, state: "sending", ...markOf(held) };
}
function sendOutcome(r, busy) {
  if (!r || r.unknown) return "unconfirmed";
  if (r.code !== 0) return "failed";
  return busy ? "queued" : "delivered";
}

const RELAY = "kchg-chat.relay", RELAY_DONE = "kchg-chat.relay-done", RELAY_MS = 2000;
const LOCAL = new Set(["focus", "preview-send", "test-where"]);
const passOn = ({ command, preview, onScreen }) => !preview && !LOCAL.has(command) && !onScreen;
const takesRelay = (relay, { done, taken, bornAt, now = Date.now() }) =>
  Boolean(relay?.id) && relay.id !== taken && relay.id !== done?.id && now - relay.at <= RELAY_MS && relay.at >= bornAt;

function endedNow(known, live, since, now, graceMs = 60000) {
  const next = new Map(), gone = [];
  for (const a of known) {
    if (live.has(a)) continue;
    const t = since.get(a) ?? now;
    if (now - t >= graceMs) gone.push(a); else next.set(a, t);
  }
  return { gone, since: next };
}
function realEndLive(keys, { alive, machineOf, ready }) {
  const here = new Set();
  for (const k of keys) {
    const m = machineOf(k);
    if (alive.has(k) || !ready.has(m ?? null)) here.add(k);
  }
  return here;
}
function capMap(map, n) {
  while (map.size > n) map.delete(map.keys().next().value);
  return map;
}
const slimItem = (x, n = 600) => (x ? { ...x, text: String(x.text ?? "").slice(0, n), pics: undefined } : x);
function cached(fn, size = 600, key = (x) => x, chars = 250000) {
  const kept = new Map(), len = (k, v) => String(k).length + (typeof v === "string" ? v.length : 0);
  let total = 0;
  return (...args) => {
    const k = key(...args);
    if (kept.has(k)) { const v = kept.get(k); kept.delete(k); kept.set(k, v); return v; }
    const v = fn(...args);
    kept.set(k, v); total += len(k, v);
    while (kept.size > 1 && (kept.size > size || total > chars)) { const [k0, v0] = kept.entries().next().value; kept.delete(k0); total -= len(k0, v0); }
    return v;
  };
}
const WIN_PAGE = 24;
const WIN_MAX = 2 * WIN_PAGE;
const winStart = () => ({ to: null, n: WIN_PAGE });
const winN = (win) => Math.min(WIN_MAX, Math.max(WIN_PAGE, win?.n ?? WIN_PAGE));
function winRange(win, total) {
  const to = win?.to == null ? total : Math.max(0, Math.min(win.to, total));
  return { from: Math.max(0, to - winN(win)), to };
}
function winUp(win, total) {
  const { from, to } = winRange(win, total), n = winN(win);
  if (from === 0) return { win, added: null, dropped: null };
  if (n < WIN_MAX) {
    const n2 = Math.min(WIN_MAX, n + WIN_PAGE);
    return { win: { to: win?.to ?? null, n: n2 }, added: [Math.max(0, to - n2), from], dropped: null };
  }
  const from2 = Math.max(0, from - WIN_PAGE), to2 = from2 + WIN_MAX;
  return { win: { to: to2, n: WIN_MAX }, added: [from2, from], dropped: [to2, to] };
}
function winDown(win, total) {
  if (win?.to == null || win.to >= total) return { win: win?.to == null ? win : { to: null, n: winN(win) }, added: null, dropped: null };
  const { from, to } = winRange(win, total), n = winN(win);
  const to2 = Math.min(total, to + WIN_PAGE), from2 = Math.max(0, to2 - n);
  return { win: { to: to2 >= total ? null : to2, n }, added: [to, to2], dropped: from2 > from ? [from, from2] : null };
}
function winArrive(win, before, after, reading) {
  if (after - before <= 0 || win?.to != null || !reading) return win;
  return { to: before, n: winN(win) };
}
const fromBottomOf = (fromTop, viewH, contentH) => Math.max(0, (contentH ?? 0) - (viewH ?? 0) - (fromTop ?? 0));
const fromTopOf = (fromBottom, viewH, contentH) => Math.max(0, maxFromBottom(viewH, contentH) - (fromBottom ?? 0));
const winPrepend = (win, k) => (win?.to == null || !(k > 0) ? win : { to: win.to + k, n: winN(win) });
function winEdge({ fromBottom, dy, viewH, contentH, from, to, total }, margin = 80) {
  if (dy > 0 && from > 0 && maxFromBottom(viewH, contentH) - (fromBottom ?? 0) <= margin) return "up";
  if (dy < 0 && to < total && (fromBottom ?? 0) <= margin) return "down";
  return null;
}
function rowsHeight(range, rowH) {
  if (!range) return 0;
  let h = 0;
  for (let i = range[0]; i < range[1]; i++) { const r = rowH(i); if (r == null) return null; h += r; }
  return h;
}
const belowFrom = (total, belowItems) => Math.max(0, total - Math.max(0, belowItems ?? 0));
function readingAfterBelow(fromBottom, dBelow) {
  if ((fromBottom ?? 0) <= PINNED) return 0;
  return Math.max(0, fromBottom + dBelow);
}

const PIC_EXT = /\.(png|jpe?g|gif|webp|heic)$/i;
function picturesInText(text) {
  const paths = [], rest = [];
  for (const line of String(text ?? "").split("\n")) {
    let p = line.trim();
    if ((p.startsWith("'") && p.endsWith("'")) || (p.startsWith('"') && p.endsWith('"'))) p = p.slice(1, -1);
    p = p.replace(/\\ /g, " ");
    if ((p.startsWith("/") || p.startsWith("~/")) && PIC_EXT.test(p)) paths.push(p); else rest.push(line);
  }
  return { text: rest.join("\n").replace(/^\n+|\n+$/g, ""), paths };
}

const STICKERS = [
  { id: "good", name: "Good", words: "Good. Go on." },
  { id: "done", name: "Done", words: "Done. Accepted." },
  { id: "thanks", name: "Thanks", words: "Thanks." },
  { id: "huh", name: "Huh?", words: "I don't follow. Say it shorter." },
  { id: "stop", name: "Stop", words: "Stop. Wait for me." },
  { id: "seen", name: "Seen", words: "Seen. Looking at it." },
];
const stickerPath = (id, size) => `mods/kchg-icons/px/kc2-sticker-${id}${id === "done" && size < 64 ? "-s" : ""}.svg`;
const stickerLine = (id) => { const s = STICKERS.find((x) => x.id === id); return s ? `[sticker:${s.id}] ${s.words}` : null; };
function stickerOf(text) {
  const line = String(text ?? "").trim().replace(/^You: /, "").replace(/\s+/g, " ");
  return STICKERS.find((x) => line === `[sticker:${x.id}] ${x.words}` || line === `[sticker:${x.id}]`) ?? null;
}

function pictureBox(px, py, scale = 1, maxW = 240, maxH = 320) {
  const s = scale > 1 ? scale : 1, w0 = px / s, h0 = py / s;
  const k = Math.min(1, maxW / w0, maxH / h0);
  const w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
  return { w, h, boxW: Math.max(40, w), boxH: Math.max(40, h) };
}

const WIDE_CHAR = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\ufe30-\ufe4f\uff00-\uffef]/;
function textWidth(s, ch, wideCh = ch * 2) {
  let most = 0;
  for (const line of String(s ?? "").split("\n")) {
    let w = 0;
    for (const c of line) w += WIDE_CHAR.test(c) ? wideCh : ch;
    most = Math.max(most, w);
  }
  return most;
}
const LABEL_FORMS = ["Sending…", "Delivered", "Waits · it's working", "Sent", "Not confirmed · Copy", "Read · 00:00"];
function statePlace({ roomW, face, bubbleMax, contentW }) {
  const room = roomW - 40 - 12 - (face ? 40 : 0);
  const bubble = Math.min(bubbleMax, room, contentW);
  const label = Math.max(...LABEL_FORMS.map((l) => textWidth(l, 7)));
  return room - bubble - 6 >= label ? "beside" : "under";
}
const bubbleWidth = (words) => textWidth(words, 9, 15) + 24;

function readError(code, far = null) {
  return {
    "no-process": "Nothing is running in this terminal.",
    "no-session": "This session keeps no conversation Ka-Chat! can read.",
    "no-transcript": "No conversation yet: it starts with the first line.",
    behind: "Ka-Chat! can't follow this conversation: the terminal has moved on from what it can read.",
    codex: "Codex: not readable yet",
    unreachable: `${far ?? "The other machine"} didn't answer. Trying again.`,
  }[code] ?? "Couldn't read the conversation";
}

function loneTildes(text) {
  let fence = false;
  return String(text ?? "").split("\n").map((line) => {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; return line; }
    if (fence) return line;
    return line.split(/(`[^`]*`|https?:\/\/\S+)/).map((part, i) => (i % 2
      ? part
      : part.replace(/(\\)?(~+)/g, (all, esc, run) => (esc || run.length > 1 ? all : "\\~")))).join("");
  }).join("\n");
}

function plainLinks(text) {
  let fence = false;
  return String(text ?? "").split("\n").map((line) => {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; return line; }
    if (fence) return line;
    return line.split(/(`[^`]*`)/).map((part, i) => (i % 2 ? part : part.replace(/\b(https?):\/\//g, "$1\\://"))).join("");
  }).join("\n");
}

function talkNote(talk, { items = 0, sent = false, since = 0, heldMs = 0 } = {}) {
  if (!talk) return since >= heldMs ? "reading" : null;
  if (talk.error && !items) return "error";
  if (!items && !sent) return "empty";
  return null;
}

const retryWait = (tries) => Math.min(5 * 60000, 15000 * 2 ** Math.max(0, (tries ?? 1) - 1));
const talkIsFor = (talk, address) => Boolean(talk) && address != null && talk.address === address;

const byRecent = (a, b) => (b.at - a.at) || (b.seq - a.seq);

const HELD_TEXT = 300;
const cutText = (x) => (x && typeof x.text === "string" && x.text.length > HELD_TEXT ? { ...x, text: x.text.slice(0, HELD_TEXT) } : x);
function holdRows({ rooms, seen, since }) {
  const ones = {};
  for (const [a, r] of rooms ?? []) if (r && ("last" in r || r.error)) ones[a] = { last: cutText(r.last ?? null), at: r.at ?? 0, error: r.error ?? null };
  return { ones, seen: seen ?? {}, since: since ?? 0 };
}
function heldRows(held) {
  const rooms = new Map();
  if (!held || typeof held !== "object") return { rooms, seen: {}, since: 0 };
  for (const [a, r] of Object.entries(held.ones ?? {})) if (r) rooms.set(a, { last: r.last ?? null, at: Number(r.at) || 0, error: r.error ?? null, held: true });
  return { rooms, seen: held.seen ?? {}, since: Number(held.since) || 0 };
}

const pocketMode = (pocketShared) => pocketShared === true;
const twoPanes = (pocket, width, twoAt) => Boolean(pocket) && !(width && width < twoAt);

function roomRecord(it, spaceOfTab) {
  if (!it) return null;
  const ag = it.ag ?? {};
  return { key: it.key, kind: "one", members: [ag.address], terminal: ag.address ?? null, pane: ag.pane ?? null,
    tab: ag.tab ?? null, space: ag.space ?? (ag.tab != null ? spaceOfTab?.(ag.tab) : null) ?? null };
}
function chatOnScreen(n) {
  if (!n || n.hidden) return false;
  return n.content?.mod === "kchg-chat" || (n.children ?? []).some((c) => chatOnScreen(c));
}
const seesTurn = ({ preview, held, error, status, onScreen, stale = null, atNewest = true, last = null, reads = 0 }) =>
  !preview && Boolean(held) && !error && !stale && status !== "working" && Boolean(onScreen) && Boolean(atNewest) && (last?.who === "it" ? reads > 0 : reads > 1);

const bubbleMax = (talkW) => Math.round(Math.min(560, Math.max(280, 0.66 * (Number(talkW) || 0))));
const TIME_SIDE = 6 + textWidth("00:00", 7);
function bubbleCaps(roomW, { face = true } = {}) {
  const w = Number(roomW) > 0 ? Number(roomW) : 376, most = bubbleMax(w);
  const fit = (room) => Math.max(0, Math.min(most, Math.floor(room)));
  const col = w - 12 - 32 - 8 - 12;
  return { theirs: fit(col - TIME_SIDE), working: fit(col), mine: fit(w - 40 - 12 - (face ? 40 : 0)), note: fit(w - 24) };
}

const START_MS = 20000;
const stepAfter = (step, ts) => (step && (ts == null || step.ts >= ts) ? step : null);
function bubbleStage({ working, pending = null, step = null, last = null, endedAt = null, now = Date.now() }) {
  const fresh = pending && pending.state !== "queued" ? pending.ts : null;
  if (working) return { word: "Working", step: stepAfter(step, fresh), until: null };
  if (pending && onItsWay(pending)) {
    const from = pending.state === "queued" ? Math.max(pending.ts, endedAt ?? 0) : pending.ts, until = from + START_MS;
    return now < until ? { word: pending.state === "sending" ? "Sending" : "Starting", step: null, until } : null;
  }
  if (last && (last.who === "you" || last.who === "hc") && !last.pending && !last.room && !(endedAt && endedAt > last.ts)) {
    const until = (last.ts || 0) + START_MS;
    if (now < until) return { word: "Working", step: stepAfter(step, last.ts), until };
  }
  return null;
}
const STEP_CHARS = 120;
const stepLine = (step) => {
  const s = String(step?.text ?? "").replace(/```[\s\S]*?```/g, "[code]").replace(/[*_`#>|]/g, "").replace(/\s+/g, " ").trim();
  return s.length > STEP_CHARS ? `${s.slice(0, STEP_CHARS - 1).trimEnd()}…` : s;
};

const REVEAL_MS = 1200, REVEAL_STEPS = 10;
const balanced = (p) => (p.match(/`/g)?.length ?? 0) % 2 === 0 && (p.match(/\*\*/g)?.length ?? 0) % 2 === 0
  && (p.match(/\[/g)?.length ?? 0) === (p.match(/\]/g)?.length ?? 0) && (p.match(/\(/g)?.length ?? 0) === (p.match(/\)/g)?.length ?? 0);
function revealSteps(text, max = REVEAL_STEPS) {
  const s = String(text ?? "");
  if (!s.trim()) return [s.length];
  const lines = s.split("\n"), ends = [];
  const blocks = lines.length > 3 || /^\s*(```|~~~|\|)/m.test(s);
  if (!blocks) {
    const re = /\S+\s*/g;
    let m;
    while ((m = re.exec(s))) { const end = m.index + m[0].length; if (balanced(s.slice(0, end))) ends.push(end); }
  } else {
    let pos = 0, fence = false;
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      pos += l.length + (i < lines.length - 1 ? 1 : 0);
      if (/^\s*(```|~~~)/.test(l)) fence = !fence;
      if (fence || (/^\s*\|/.test(l) && /^\s*\|/.test(lines[i + 1] ?? ""))) continue;
      if (l.trim()) ends.push(pos);
    }
  }
  if (ends[ends.length - 1] !== s.length) ends.push(s.length);
  if (ends.length <= max) return ends;
  const out = [];
  for (let k = 1; k <= max; k++) out.push(ends[Math.ceil((k * ends.length) / max) - 1]);
  return out;
}
const revealEvery = (n) => Math.floor(REVEAL_MS / Math.max(1, n));
const reveals = ({ onScreen, atNewest, was, now, sameRoom }) => Boolean(onScreen && atNewest && sameRoom && was != null && now != null && now !== was);
const cutsOf = (s, byWords) => {
  const ends = [];
  if (byWords) {
    const re = /\S+\s*/g;
    let m;
    while ((m = re.exec(s))) { const end = m.index + m[0].length; if (balanced(s.slice(0, end))) ends.push(end); }
  } else {
    let pos = 0;
    const lines = s.split("\n");
    for (let i = 0; i < lines.length; i++) {
      pos += lines[i].length + (i < lines.length - 1 ? 1 : 0);
      if (lines[i].trim() && balanced(s.slice(0, pos))) ends.push(pos);
    }
  }
  if (ends[ends.length - 1] !== s.length) ends.push(s.length);
  return ends;
};
const mdFix = (text) => hardBreaks(plainHeadings(loneTildes(text)));
function revealPlan(text, max = REVEAL_STEPS) {
  const s = String(text ?? "");
  if (!s.trim()) return null;
  const raw = mdParts(s);
  const parts = raw.map((p) => (p.kind === "md" ? { kind: "md", text: mdFix(shortMentions(p.text)) } : p));
  const byWords = raw.length === 1 && raw[0].kind === "md" && s.split("\n").length <= 3;
  const units = [];
  parts.forEach((p, part) => {
    if (p.kind !== "md") units.push({ part, len: null });
    else for (const len of cutsOf(p.text, byWords)) units.push({ part, len: len === p.text.length ? null : len });
  });
  const steps = units.length <= max ? units : Array.from({ length: max }, (_, k) => units[Math.ceil(((k + 1) * units.length) / max) - 1]);
  return steps.length > 1 ? { parts, steps } : null;
}
function revealShown(plan, k) {
  const st = plan.steps[Math.min(Math.max(0, k), plan.steps.length - 1)];
  const cut = plan.parts[st.part];
  return [...plan.parts.slice(0, st.part), st.len == null ? cut : { ...cut, text: cut.text.slice(0, st.len) }];
}

function chatKeyRoute({ key, plain = true, cmdF = false, mode, two = false, find = false, say = false, panel = false, findText = false, jump = null }) {
  const listUp = mode === "list" || (two && mode === "room");
  if (jump) return find && listUp ? "find-jump" : null;
  if (find && listUp) {
    if (key === "escape") return findText ? "find-clear" : "find-leave";
    if ((key === "down" || key === "up") && plain) return "find-move";
  }
  if (key === "escape" && mode !== "list") return "back";
  if (key === "escape" && findText) return "clear";
  if (mode === "room") {
    if (!two || find) return null;
    if ((plain && key === "/" && panel && !say) || cmdF) return "to-find";
    return null;
  }
  if (find || say) return null;
  if (plain && key === "/" && panel) return "to-find";
  return "list";
}
const findHint = ({ two = false, mode, say = false }) => (two && mode === "room" && say ? ["⌘", "F"] : ["/"]);

const LIST_TABS = ["all", "unread"];
function inListTab(rooms, tab, { unread, asking, keep = null } = {}) {
  if (tab !== "unread") return rooms;
  return (rooms ?? []).filter((it) => unread?.(it) || Boolean(asking?.(it)) || Boolean(keep?.has?.(it.key)));
}
const unreadCount = (rooms, { unread, asking } = {}) => (rooms ?? []).filter((it) => unread?.(it) || Boolean(asking?.(it))).length;
const listTabOf = (saved) => (LIST_TABS.includes(saved) ? saved : "all");

export { HELD_TEXT, LABEL_FORMS, LINES_KEPT, LIST_TABS, PICS_A_LINE, PINNED, RELAY, RELAY_DONE, RELAY_MS, REVEAL_MS, REVEAL_STEPS, SENT_LABEL, START_MS, STEP_CHARS, STICKERS, TIME_SIDE, WIN_MAX, WIN_PAGE, apartOne, belowFrom, bubbleCaps, bubbleMax, bubbleStage, bubbleWidth, byRecent, cached, capMap, chatKeyRoute, chatOnScreen, endedNow, findHint, fromBottomOf, fromTopOf, hardBreaks, heldRows, holdRows, inListTab, leftRoom, linesBack, listTabOf, loneTildes, markOf, maxFromBottom, mdFix, mdParts, mergeState, namesForAddresses, newSent, onItsWay, opensLink, pagedAfter, passOn, picPaths, picsToShow, pictureBox, picturesInText, plainHeadings, plainLinks, pocketMode, rankRooms, readError, readingAfterBelow, realEndLive, retryWait, revealEvery, revealPlan, revealShown, revealSteps, reveals, roomRecord, rowsHeight, seesTurn, sendOutcome, slimItem, statePlace, stepLine, stickerLine, stickerOf, stickerPath, takesRelay, talkIsFor, talkNote, textWidth, twoPanes, unreadCount, wheel, winArrive, winDown, winEdge, winPrepend, winRange, winStart, winUp, withoutPicPaths, wordsBeside, workingSplit };
