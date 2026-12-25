// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { watchFolder, exec, appHome, shared } from 'herdr';
import * as fs from 'fs/promises';
import { pendingQuestion } from './question.js';
import { NO_PAUSE, prompts, unpaged, lastStep, talkOfInPieces, heldBytes, heldToDrop, inPieces, nextHeld, tailOf, capLine } from './talk.js';
export { sameLine } from './talk.js';
import { WAIT, RUN, READ } from './reader.js';

const ROOM_TURNS = 30, LIST_TURNS = 2;
const WATCH_MS = 15000;

const RECENT = 4, HELD_CEILING = 4 * 1024 * 1024;
const held = new Map();
const opened = new Map();
let openNow = null;
const cacheDir = () => `${appHome()}/data/kchg-chat/talk`;
const safe = (address) => address.replace(/[^\w.-]/g, "_");
const cacheFile = (address) => `${cacheDir()}/${safe(address)}.talk`;
const oldFile = (address) => `${cacheDir()}/${safe(address)}.json`;
function heldText(c) {
  const rows = c.lines.map((l, i) => `${c.offs[i]}\t${l}`).join("\n");
  const head = JSON.stringify({ path: c.path, size: c.size, start: c.start, end: c.end, paged: Boolean(c.paged), chars: rows.length });
  return c.lines.length ? `${head}\n${rows}` : head;
}
async function heldFromText(text, pause = NO_PAUSE) {
  const rows = String(text ?? "").split("\n");
  let c;
  try { c = JSON.parse(rows[0]); } catch (_e) { return null; }
  if (!c || typeof c.path !== "string" || !Number.isFinite(c.end) || "lines" in c) return null;
  if (c.chars !== undefined && c.chars !== Math.max(0, text.length - rows[0].length - 1)) return null;
  delete c.chars;
  c.lines = []; c.offs = [];
  let bad = false;
  await inPieces(rows.length - 1, (i) => {
    const r = rows[i + 1], tab = r.indexOf("\t"), off = Number(r.slice(0, tab));
    if (tab < 0 || !Number.isFinite(off)) { bad = true; return; }
    c.offs.push(off); c.lines.push(r.slice(tab + 1));
  }, pause);
  return bad ? null : c;
}
async function onDisk(address, pause = NO_PAUSE) {
  const text = await fs.readFile(cacheFile(address), "utf8").catch(() => null);
  return text == null ? null : heldFromText(text, pause);
}
async function holding(address, pause = NO_PAUSE) {
  if (held.has(address)) return held.get(address);
  const c = await onDisk(address, pause);
  if (held.has(address)) return held.get(address);
  if (c) { held.set(address, c); prune(); }
  return c;
}
function prune() {
  const entries = [...held].map(([address, c]) => ({ address, bytes: heldBytes(c), opened: opened.get(address) ?? 0 }));
  for (const a of heldToDrop(entries, { open: openNow, recent: RECENT, ceiling: HELD_CEILING })) held.delete(a);
}
let openSeq = 0;
let openBack = null;
function roomOpened(address, back = null) { opened.set(address, ++openSeq); openNow = address; openBack = back; }
async function roomSettled(address, left = false) {
  if (left && openNow === address) { openNow = null; openBack = null; }
  const c = held.get(address) ?? (left ? null : await onDisk(address));
  if (c?.paged) await keepHeld(address, unpaged(c, ROOM_TURNS * 2), true);
  prune();
}
function forgetEnded(gone) {
  for (const a of gone) { held.delete(a); opened.delete(a); tails.delete(a); joined.delete(a); if (openNow === a) openNow = null; }
}
const TALK_DAYS = 7;
async function sweepTalk(alive, { ready = new Set() } = {}) {
  const r = await exec("find", [cacheDir(), "-maxdepth", "1", "-type", "f", "(", "-name", "*.talk", "-o", "-name", "*.json", ")",
    "-mmin", `+${TALK_DAYS * 24 * 60}`], { timeout: 10000 }).catch(() => null);
  if (r?.code !== 0) return [];
  const keep = new Set([...alive, ...held.keys()].map(safe)), here = [...ready].filter(Boolean).map((m) => `${safe(m)}_`);
  const out = [];
  for (const path of r.stdout.split("\n").filter(Boolean)) {
    const name = path.slice(path.lastIndexOf("/") + 1), base = name.replace(/\.(talk|json)$/, "");
    const remote = base.includes("_");
    if (keep.has(base) || (remote ? !here.some((p) => base.startsWith(p)) : !ready.has(null))) continue;
    if (await fs.unlink(`${cacheDir()}/${name}`).then(() => true, () => false)) out.push(name);
  }
  return out;
}
const tails = new Map();
const keepTail = (address, talk) => { const x = tailOf(talk); if (x) tails.set(address, { ...x, path: talk.path, size: talk.size, end: talk.end }); return talk; };
const tailFor = (address) => tails.get(address) ?? null;
async function keepHeld(address, c, changed) {
  held.set(address, c);
  joined.set(address, ++joins);
  if (changed) {
    try {
      await fs.mkdir(cacheDir(), { recursive: true });
      await fs.writeFile(cacheFile(address), heldText(c));
    } catch (_e) { }
    await fs.unlink(oldFile(address)).catch(() => {});
  }
  prune();
}

const joined = new Map();
let joins = 0;
const READ_TRIES = 3, STALE = { error: "unreadable" };

async function run(asks, machine, pause = NO_PAUSE) {
  const out = new Map();
  let left = asks;
  for (let i = 0; left.length && i < READ_TRIES; i++) {
    const got = await runNow(left, machine, pause).catch(() => new Map());
    for (const q of left) out.set(q.address, got.get(q.address) ?? { error: "unreadable" });
    left = left.filter((q) => out.get(q.address) === STALE).map((q) => ({ ...q, mode: q.mode === "tail" ? "from" : q.mode }));
  }
  for (const q of left) { const c = held.get(q.address) ?? await onDisk(q.address, pause); if (c) out.set(q.address, await talkFrom(c, pause, q.address)); }
  return out;
}
async function runNow(asks, machine, pause) {
  const local = (a) => (machine ? a.slice(machine.length + 1) : a);
  const args = [], at = new Map(asks.map((q) => [q.address, joined.get(q.address)]));
  for (const q of asks) {
    const c = await Promise.resolve(held.get(q.address) ?? onDisk(q.address, pause)).catch(() => null);
    const off = q.mode === "from" ? c?.end ?? 0 : q.mode === "before" ? c?.start ?? 0 : 0;
    args.push(local(q.address), c?.path ?? "", c ? q.mode : "tail", String(off), String(q.turns));
  }
  const out = new Map();
  let r;
  try { r = await exec("sh", ["-c", RUN, "sh", READ, ...args], { on: machine ?? null, timeout: 60000 }); }
  catch (_e) { for (const q of asks) out.set(q.address, { error: "unreachable" }); return out; }
  const byLocal = new Map(asks.map((q) => [local(q.address), q.address]));
  for (const block of String(r.stdout ?? "").split("\u001e").slice(1)) {
    const lines = block.split("\n"), address = byLocal.get(lines[0]);
    if (!address) continue;
    const path = lines[1] ?? "";
    if (/^(no-(process|session|transcript)|behind)$/.test(path)) { out.set(address, { error: path }); continue; }
    const [size, start, end] = (lines[2] ?? "").split("\t").map(Number);
    if (!Number.isFinite(end)) { out.set(address, { error: "unreadable" }); continue; }
    try {
      const got = { path, size, start, end, lines: [], offs: [] };
      await inPieces(lines.length - 3, (i) => {
        const m = lines[i + 3].match(/^(\d+)\t(\{.*)$/);
        if (m) { got.offs.push(Number(m[1])); got.lines.push(capLine(m[2])); }
      }, pause);
      const was = held.get(address) ?? await onDisk(address, pause), next = nextHeld(was, got, ROOM_TURNS * 2, openNow === address && Boolean(openBack?.()));
      const talk = await talkFrom(next, pause);
      if (joined.get(address) !== at.get(address)) { out.set(address, STALE); continue; }
      out.set(address, keepTail(address, talk));
      await keepHeld(address, next, !was || next.end !== was.end || next.start !== was.start || next.path !== was.path);
    } catch (_e) { out.set(address, { error: "unreadable" }); }
  }
  for (const q of asks) if (!out.has(q.address)) out.set(q.address, { error: "unreadable" });
  return out;
}
const talkFrom = async (c, pause = NO_PAUSE, address = null) => {
  const talk = { path: c.path, size: c.size, end: c.end, cut: c.start > 0, items: await talkOfInPieces(c.lines, shared("kchg-chat.owner")?.name ?? null, c.offs, pause),
    step: lastStep(c.lines),
    question: pendingQuestion(c.lines) };
  return address ? keepTail(address, talk) : talk;
};
const heldEnd = (address) => { const c = held.get(address); return c ? { path: c.path, end: c.end } : null; };

const NOT_ITS = new Set(["behind", "no-session", "no-transcript", "no-process", "codex"]);
const READABLE_APPS = new Set(["claude-code", "antigravity"]);
async function readTalk(ag, machine, turns = ROOM_TURNS, pause = NO_PAUSE) {
  if (ag.app && !READABLE_APPS.has(ag.app)) return { error: "codex" };
  let got = (await run([{ address: ag.address, mode: (await holding(ag.address, pause)) ? "from" : "tail", turns }], machine, pause)).get(ag.address);
  const c = held.get(ag.address) ?? await onDisk(ag.address, pause);
  if (!got?.error && c && c.start > 0 && prompts(c.lines) < turns)
    got = (await run([{ address: ag.address, mode: "before", turns: turns - prompts(c.lines) }], machine, pause)).get(ag.address);
  const was = got?.error && !NOT_ITS.has(got.error) ? held.get(ag.address) ?? await onDisk(ag.address, pause) : null;
  if (was) return { ...(await talkFrom(was, pause)), stale: got.error };
  return got;
}
async function heldTalk(address, pause = NO_PAUSE) {
  const c = await holding(address, pause);
  return c ? talkFrom(c, pause, address) : null;
}
async function readOlder(ag, machine, turns = ROOM_TURNS, pause = NO_PAUSE) {
  const got = (await run([{ address: ag.address, mode: "before", turns }], machine, pause)).get(ag.address);
  const was = got?.error && !NOT_ITS.has(got.error) ? held.get(ag.address) ?? await onDisk(ag.address, pause) : null;
  if (was) return { ...(await talkFrom(was, pause)), stale: got.error };
  return got;
}
async function readTalks(addresses, machine, turns = LIST_TURNS, pause = NO_PAUSE) {
  const have = new Set(await fs.readdir(cacheDir()).catch(() => []));
  const asks = addresses.map((a) => ({ address: a, mode: held.has(a) || have.has(`${safe(a)}.talk`) ? "from" : "tail", turns }));
  return run(asks, machine, pause);
}
async function waitTalk(ag, machine, { still = () => true, pause = async () => {}, watching = () => {} } = {}) {
  const tick = () => pause(0);
  const c = await holding(ag.address, tick);
  if (!c?.path) return readTalk(ag, machine, ROOM_TURNS, tick);
  if (!machine) {
    const dir = c.path.slice(0, c.path.lastIndexOf("/"));
    let checked = Date.now();
    for (;;) {
      let w;
      try { w = watchFolder(dir); } catch (_e) { w = new Promise(() => {}); }
      watching(w);
      const hit = await Promise.race([w.catch(() => null), pause(WATCH_MS).then(() => "late")]);
      watching(null);
      if (hit === "late") { try { w.cancel?.(); } catch (_e) { } }
      if (!still()) return null;
      if (hit === "late") return readTalk(ag, machine, ROOM_TURNS, tick);
      if (!hit || !hit.length) return { idle: true };
      if (hit.some((p) => String(p) === c.path)) break;
      if (hit.some((p) => String(p).endsWith(".jsonl")) && Date.now() - checked > 20000) return readTalk(ag, machine, ROOM_TURNS, tick);
    }
  } else {
    const r = await exec("sh", ["-c", WAIT, "sh", c.path], { on: machine, timeout: 120000 }).catch(() => null);
    if (!still()) return null;
    if (!r || !String(r.stdout ?? "").includes("grew")) return still() ? readTalk(ag, machine, ROOM_TURNS, tick) : null;
  }
  await pause(1000);
  if (!still()) return null;
  return readTalk(ag, machine, ROOM_TURNS, tick);
}

export { HELD_CEILING, LIST_TURNS, NOT_ITS, READ, READABLE_APPS, RECENT, ROOM_TURNS, TALK_DAYS, WATCH_MS, forgetEnded, heldEnd, heldFromText, heldTalk, heldText, readOlder, readTalk, readTalks, roomOpened, roomSettled, sweepTalk, tailFor, waitTalk };
