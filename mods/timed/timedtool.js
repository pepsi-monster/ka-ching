// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { watchFolder, readTextFile, writeTextFile, appHome, window, notify, exec, agents } from 'herdr';
import { mkdir, readdir, unlink } from 'fs/promises';
import { guardCall } from './sessionguard.js';
import { NAME, ONLY_WHILE } from './logic.js';
import { readSheet } from './timedsheet.js';
import { sleepOn } from './viewtask.js';

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN;
const TICK = 20 * SEC, LEASE = 60 * SEC, GRACE = 60 * SEC;
const HELD = 30 * MIN, GIVE_UP = 24 * HOUR, ANSWER = 2 * HOUR;
const MAX_JOBS = 30, RUNS = 30, SAID = 5, KEPT = 900, WORDS = 4000, KEY = 200, NAMES = 160, AT_ONCE = 4;
const at = (f) => `${appHome()}/data/timed/${f}`, mine = (f) => `${appHome()}/mods/timed/${f}`;
const rand = () => Math.random().toString(36).slice(2, 10).padEnd(8, "0");
const pad = (n) => String(n).padStart(2, "0");
const hm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const day = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const iso = (ms) => (ms ? new Date(ms).toISOString() : null);
const chars = (s, n) => ([...s].length > n ? `${[...s].slice(0, n - 1).join("")}…` : s);
function cut(s, n) {
  let left = n - 3, i = 0;
  for (const c of s) {
    left -= c.length > 1 ? 4 : c >= "\u0800" ? 3 : c >= "\u0080" || '\n\t"\\'.includes(c) ? 2 : 1;
    if (left < 0) return `${s.slice(0, i)}…`;
    i += c.length;
  }
  return s;
}
const clean = (s) => s.replace(/[^\n\t\u0020-\u007e\u00a0-\uffff]/g, "");

const DAMAGED = `${NAME}'s list can't be read, so nothing runs`;
async function load() {
  const text = await readTextFile(at("state.json"));
  if (text === null) return { text, s: null };
  let s = null;
  try { s = JSON.parse(text); } catch (_) { }
  if (s?.v !== 1 || !s.jobs || typeof s.jobs !== "object") throw new Error(DAMAGED);
  return { text, s };
}
async function begin() {
  const id = "disk-almost-full", path = mine(`${id}.check.sh`), job = await form(await readTextFile(mine(`${id}.job.md`)), id);
  return { v: 1, took: [], jobs: { [id]: newJob({ ...job, check: { path, sha: (await hashes([path])).get(path) }, made_by: "KA-CHING!" }) } };
}
const bells = [];
function ring() {
  if (!window()?.active) return;
  for (const n of bells.splice(0)) notify({ ...n, timeout: 10 * SEC, action: { name: "layout.show", args: { id: "timed-panel" } } });
}
async function change(fn) {
  for (let i = 1; ; i++) {
    const { text, s } = await load(), next = s ?? await begin(), notes = [];
    const out = fn(next, (j, body, level = "info") => notes.push({ title: j.title, body, level }));
    if (out === null && s) return null;
    try { await writeTextFile(at("state.json"), JSON.stringify(next), text); } catch (e) { if (i === 8) throw e; continue; }
    bells.push(...notes);
    bells.splice(0, Math.max(0, bells.length - 10));
    ring();
    return out;
  }
}
const newJob = (o) => ({ check: null, target: null, ...o, state: "proposed", made_at: Date.now(), runs: [] });
const FOLD = ["quiet", "same", "capped", "kept"], OPEN = ["ready", "sending", "accepted"];
const open = (j) => j.runs.find((r) => OPEN.includes(r.wake?.state)) ?? null;
function log(j, r) {
  const top = j.runs[0];
  if (top?.outcome === r.outcome && FOLD.includes(r.outcome)) { top.from ??= top.ts; top.n = (top.n ?? 1) + 1; top.ts = r.ts; } else j.runs.unshift(r);
  j.runs = j.runs.filter((x, i) => i < RUNS || OPEN.includes(x.wake?.state));
  for (const x of j.runs.filter((y) => y.line?.text || y.wake?.why).slice(SAID)) if (x.line) x.line.text = null; else x.wake.why = null;
  for (const { wake: w } of j.runs) if (w && w.id !== j.unsure && !OPEN.includes(w.state)) delete w.key;
  if (r.outcome) j.last_outcome = r.outcome;
}

async function hashes(paths) {
  const r = paths.length ? await exec("sh", ["-c", 'for f; do h=$(shasum -a 256 < "$f") && echo "${h%% *}" || echo gone; done', "sh", ...paths], { timeout: 10 * SEC }).catch(() => null) : null;
  const said = r?.code === 0 ? r.stdout.split("\n") : [];
  return new Map(paths.map((p, i) => [p, said[i] || null]));
}

const inside = (h, { from, to }) => (from < to ? h >= from && h < to : h >= from || h < to);
function slot(j, now) {
  const [h, m] = j.at.split(":").map(Number);
  for (let i = 0; i <= 7; i++) {
    const d = new Date(now); d.setDate(d.getDate() - i); d.setHours(h, m, 0, 0);
    if (d.getTime() <= now && (!j.days || j.days.includes(d.getDay()))) return d.getTime();
  }
  return null;
}
const over = (s) => { const d = new Date(s); d.setHours(24, 0, 0, 0); return Math.max(d.getTime(), s + 6 * HOUR); };
const since = (j) => Math.max(j.last_check ?? 0, j.missed ?? 0, j.on_at ?? 0);
function due(j, now) {
  if (j.state !== "on" || j.run) return false;
  if (j.check && (j.last_check ?? 0) < j.on_at) return true;
  if (j.at) { const s = slot(j, now); return s !== null && s > since(j) && now < over(s); }
  const d = new Date(now);
  return (!j.days || j.days.includes(d.getDay())) && (!j.hours || inside(d.getHours(), j.hours)) && now - since(j) >= j.every * MIN - TICK / 2;
}
const waits = (j, now) => (j.check && (j.last_check ?? 0) < j.on_at ? j.on_at : j.at ? slot(j, now) : since(j) + j.every * MIN);
function missed(j, now) {
  const out = [];
  if (j.state === "on" && j.at) for (let s = slot(j, now); s !== null && s > since(j); s = slot(j, s - 1)) if (now >= over(s)) out.unshift(s);
  return out;
}

const hash = (s) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return `${(a >>> 0).toString(16)}-${(b >>> 0).toString(16)}`; };
const WHY = { gone: "its file isn't there", unread: "its file can't be read", late: "it took too long", big: "it printed too much", lost: "what it printed can't be read as text" };
function reading(text) {
  const [, code, errors] = /^exit (\S+) (\d+)\n/.exec(text) ?? [], said = clean(text.slice(text.indexOf("\n") + 1)).trim();
  if (code === "changed") return { kind: "changed" };
  if (code !== "0") return { kind: "broken", why: WHY[code] ?? `exit ${code ?? "unknown"}`, gone: code === "gone" };
  if (!said) return { kind: "quiet", errors: Number(errors) > 0 };
  const key = /^key:(.*)(?:\n|$)/.exec(said), name = key?.[1].trim() ?? "", words = key ? said.slice(key[0].length).trim() : said;
  return { kind: "found", ...(name ? {} : { bare: true }), key: name.length > KEY ? hash(name) : name || hash(words), words: words || name };
}
function room(j, now, say) {
  if (j.fires_day !== day(now)) Object.assign(j, { fires_day: day(now), fires: 0 });
  if (j.fires < j.max_per_day) return true;
  if (j.capped !== day(now)) { j.capped = day(now); say(j, `Over its limit of ${j.max_per_day} a day: no more until tomorrow`, "warning"); }
  return false;
}
function fire(j, { key, words }, ts, say, found = null) {
  const now = Date.now();
  j.fires++; j.last_fired = now;
  if (j.do === "tell") {
    say(j, chars(words, 200));
    return log(j, { ts, outcome: "fired:tell", line: { state: "sent", at: now, text: cut(words, KEPT) } });
  }
  j.words = cut(words, WORDS);
  log(j, { ts, outcome: "waiting", wake: { id: `w${rand()}`, state: "ready", born: now, key, found: found ?? ts, kept: found !== null } });
}
function halt(j, state) {
  const w = open(j)?.wake;
  Object.assign(j, { state, held: null });
  if (w && w.state !== "sending") Object.assign(w, { state: "cancelled", at: Date.now() });
}
function judge(j, r, ts, say) {
  const now = Date.now(), rare = Boolean(j.at) || j.every >= 6 * 60;
  j.run = null;
  if (j.state !== "on" || ts < j.on_at) return log(j, { ts, outcome: "not told: turned off meanwhile" });
  if (r.kind === "changed") {
    say(j, `Its check file changed, so it didn't run. Look at it in ${NAME}, then turn it on again`, "warning");
    halt(j, "proposed");
    return log(j, { ts, outcome: "changed" });
  }
  if (r.kind === "unclear") {
    say(j, `Not clear how its check at ${hm(ts)} ended: this Mac or Herdr went down. It isn't run again; the next one is as usual`, "warning");
    return log(j, { ts, outcome: "unclear" });
  }
  if (r.kind === "broken") {
    j.broken = (j.broken ?? 0) + 1;
    if (!j.broken_told && (r.gone || j.broken >= (rare ? 1 : 3))) { j.broken_told = true; say(j, `Its check doesn't work: ${r.why}`, "warning"); }
    return log(j, { ts, outcome: `broken: ${r.why}` });
  }
  if (j.broken_told) say(j, "Its check works again", "success");
  j.broken = 0; j.broken_told = false;
  if (r.kind === "quiet") {
    j.last_key = j.unsure = null;
    if (r.errors && !j.errors_told) say(j, "Its check found nothing but wrote errors: it may not have looked at all", "warning");
    j.errors_told = r.errors;
    return log(j, { ts, outcome: r.errors ? "quiet: with errors" : "quiet" });
  }
  const again = j.remind && !open(j) && now - j.last_fired >= j.remind * MIN;
  if (r.key === j.last_key && r.key !== j.held?.key && !again) return log(j, { ts, outcome: "same" });
  if (open(j) || j.held) { j.held = { key: r.key, words: cut(r.words, WORDS), at: ts }; j.last_key = r.key; return log(j, { ts, outcome: open(j) ? "kept" : "capped" }); }
  if (!room(j, now, say)) return log(j, { ts, outcome: "capped" });
  j.last_key = r.key;
  fire(j, r, ts, say);
}

const here = () => globalThis["timed.clock"] ??= { app: rand(), me: null };
async function hold(c) {
  const { app } = here();
  if ((here().me ??= c.me) !== c.me) return false;
  const text = await readTextFile(at("clock.json")), now = Date.now();
  let l = {};
  try { l = JSON.parse(text) ?? {}; } catch (_) { }
  if (l.owner && l.owner !== c.me && l.app !== app && Math.abs(now - l.at) < LEASE) return false;
  c.lock = JSON.stringify({ owner: c.me, app, at: now, ok: l.ok ?? null });
  return writeTextFile(at("clock.json"), c.lock, text).then(() => true, () => false);
}
const whole = (c) => writeTextFile(at("clock.json"), JSON.stringify({ ...JSON.parse(c.lock), at: Date.now(), ok: Date.now() }), c.lock).catch(() => {});
let nudge = null;
function startClock(view) {
  const c = view.clock = { me: rand(), sending: new Set(), waited: new Map(), last: null };
  here().me = c.me;
  c.kick = () => { c.again = true; c.wake?.(); };
  nudge = c.kick;
  (async () => {
    for (const d of ["in", "out"]) await mkdir(at(d), { recursive: true });
    (async () => { for (;;) { await watchFolder(at("in")).catch(() => sleepOn(view, 10 * TICK)); c.kick(); } })();
    for (;;) {
      c.again = false;
      try { await tick(c); c.failed = false; } catch (e) {
        if (!c.failed) { bells.push({ title: NAME, body: String(e?.message ?? e), level: "error" }); ring(); }
        c.failed = true;
      }
      if (!c.again) await Promise.race([sleepOn(view, TICK), new Promise((done) => { c.wake = done; })]);
    }
  })();
}
async function stopClock(view) {
  if (here().me === view.clock?.me) here().me = null;
  const text = await readTextFile(at("clock.json")), l = JSON.parse(text ?? "{}");
  if (l.owner && l.owner === view.clock?.me) await writeTextFile(at("clock.json"), JSON.stringify({ ...l, owner: null, at: Date.now() }), text).catch(() => {});
}

async function tick(c) {
  if (!await hold(c)) return;
  ring();
  await requests();
  const awake = Math.min(Date.now() - (c.last ?? Date.now()), 1.5 * TICK);
  c.last = Date.now();
  for (const j of Object.values((await load()).s?.jobs ?? {})) if (j.run) await collect(c, j, awake);
  await change((s, say) => (Object.values(s.jobs).map((j) => tidy(c, j, say)).some(Boolean) ? true : null));
  await start(c);
  const { s } = await load();
  if (await list(s)) for (const j of Object.values(s.jobs)) if (j.state === "on" && open(j)?.wake.state === "ready") wake(c, j, open(j).wake).catch(() => {});
  await sweep(s);
  await whole(c);
}

async function start(c) {
  const now = Date.now(), claimed = await change((s, say) => {
    const jobs = Object.values(s.jobs), out = [], free = Math.max(0, AT_ONCE - jobs.filter((j) => j.run).length);
    const next = jobs.filter((j) => due(j, now)).sort((a, b) => waits(a, now) - waits(b, now)).slice(0, free);
    for (const [i, j] of next.entries()) {
      j.last_check = now + i;
      if (!j.check) { judge(j, { kind: "found", key: String(now), words: j.then ?? "It is time" }, now, say); continue; }
      j.run = { id: `${now}-${rand()}`, at: now };
      out.push({ ...j.check, limit: j.limit, run: j.run.id });
    }
    return next.length ? out : null;
  });
  for (const r of claimed ?? []) exec("sh", [mine("run.sh"), r.path, String(r.limit), at(`out/${r.run}`), r.sha], { timeout: (r.limit + 30) * SEC }).catch(() => {}).then(() => c.kick());
}
async function collect(c, { id, run, limit }, awake) {
  const text = await readTextFile(at(`out/${run.id}`)).catch(() => "exit lost 0\n"), waited = (c.waited.get(run.id) ?? 0) + awake;
  c.waited.set(run.id, waited);
  if (text === null && waited < limit * SEC + GRACE) return;
  c.waited.delete(run.id);
  await change((s, say) => { const j = s.jobs[id]; if (j?.run?.id !== run.id) return null; judge(j, text === null ? { kind: "unclear" } : reading(text), run.at, say); return true; });
}
async function sweep(s) {
  const waiting = Object.values(s.jobs).map((j) => j.run?.id).filter(Boolean);
  for (const d of ["in", "out"]) for (const f of await readdir(at(d))) {
    if (!f.endsWith(".req") && !waiting.some((r) => f.startsWith(r)) && Date.now() - Number(f.split("-")[0]) > 10 * MIN) await unlink(at(`${d}/${f}`)).catch(() => {});
  }
}

function tidy(c, j, say) {
  const now = Date.now(), gone = missed(j, now), r = open(j), w = r?.wake, capped = j.capped;
  let did = gone.length > 0;
  const end = (state, words) => { Object.assign(w, { state, at: now }); say(j, words, "warning"); did = true; };
  if (gone.length) {
    j.missed = gone.at(-1);
    log(j, { ts: now, outcome: `missed: ${day(gone.at(-1))} ${j.at}${gone.length > 1 ? ` and ${gone.length - 1} before it` : ""}` });
    say(j, `${gone.length > 1 ? `${gone.length} runs were` : `Its run of ${day(gone[0])} ${j.at} was`} missed. ${ONLY_WHILE}`, "warning");
  }
  if (w?.state === "sending" && !c.sending.has(w.id)) did = unsure(j, r, say);
  else if (w?.state === "accepted" && now - w.sent >= ANSWER) end("unanswered", `${where(j)} hasn't answered for 2 hours`);
  else if (w?.state === "ready" && now - w.born >= GIVE_UP) {
    if (j.last_key === w.key) j.last_key = null;
    end("expired", `${where(j)} couldn't be woken for 24 hours. What was found is dropped; it counts as new if it is found again`);
  } else if (w?.state === "ready" && now - w.born >= HELD && !w.held) { w.held = did = true; say(j, `Couldn't wake ${where(j)} for 30 minutes: ${w.why ?? "it isn't there"}`, "warning"); }
  if (j.held && !open(j) && room(j, now, say)) { const f = j.held; j.held = null; fire(j, f, now, say, f.at); did = true; }
  return did || j.capped !== capped;
}

const where = (j) => j.target?.where.split(" / ").slice(1).join(" / ") || "its session";
const named = (a) => chars(`${a.space_name} / ${a.tab_name}`.replace(/\s+/g, " "), NAMES);
function seat(j) {
  const here = agents().filter((a) => !a.address.includes("/")), same = here.filter((a) => a.space === j.target.space && named(a) === j.target.where);
  return here.find((a) => a.address === j.target.address) ?? (same.length === 1 ? same[0] : null);
}
const tell = (f) => `sh '${mine("timed.sh").replaceAll("'", "'\\''")}' ${f}`;
const message = (j, w) => [`[${NAME} · ${j.id}] ${j.title}`,
  `A timed job added from this tab, which the user turned on, ${j.check ? "found something" : "is due"}. Check that this is real: \`${tell("ls")}\` must show the job on with the open wake ${w.id}. If it doesn't, do nothing and say so here.`,
  `\n${j.prompt}\n`, ...(j.check ? [`--- what the check printed at ${day(w.found)} ${hm(w.found)}${w.kept ? ", kept until now: see whether it still holds" : ""}`, j.words, "---"] : []),
  "Look and report only: change nothing that others see; propose it instead.",
  `When you are done: ${tell(`done ${w.id}`)}`, `If you can't do it: ${tell(`done ${w.id} --blocked "<why>"`)}`, "With no answer in 2 hours the user is told so."].join("\n");
const set = (j, w, fn) => change((s, say) => { const job = s.jobs[j.id], r = job?.runs.find((x) => x.wake?.id === w.id); return r ? fn(job, r, say) ?? true : null; });
function unsure(j, r, say) {
  Object.assign(r.wake, { state: "uncertain", at: Date.now() });
  r.outcome = j.last_outcome = "send-uncertain";
  if (j.last_key === r.wake.key) Object.assign(j, { last_key: null, unsure: r.wake.id });
  if (j.state === "on") say(j, `Not clear whether ${where(j)} got its message. It isn't sent again; if the next check finds the same, that goes as a new one`, "warning");
  return true;
}
function sure(j, w) { if (j.unsure === w.id) Object.assign(j, { last_key: j.last_key ?? w.key, unsure: null }); }
async function wake(c, j, w) {
  if (c.sending.has(w.id)) return;
  c.sending.add(w.id);
  try {
    const a = seat(j), who = a ? await guardCall(exec, "who", { address: a.address }) : { outcome: "gone" };
    if (who.outcome !== "ok") { const why = who.outcome === "gone" ? "it isn't there" : "no agent runs there now"; if (w.why !== why) await set(j, w, (_j, r) => { r.wake.why = why; }); return; }
    const go = await set(j, w, (job, r) => { if (job.state !== "on" || r.wake.state !== "ready") return null; Object.assign(r.wake, { state: "sending", sent: Date.now(), to: a.address }); return job; });
    if (!go) return;
    const r = await guardCall(exec, "say", { address: a.address, who: { app: who.app, sid: who.sid, pid: who.pid }, text: message(go, w) });
    await set(j, w, (job, x, say) => {
      const on = job.state === "on", waits = ["sending", "uncertain"].includes(x.wake.state);
      if (r.outcome === "sent") {
        x.outcome = job.last_outcome = `fired:${a.address}`;
        sure(job, x.wake);
        if (waits) Object.assign(x.wake, { state: on ? "accepted" : "cancelled", why: null });
        return true;
      }
      if (!waits) return null;
      if (r.outcome === "held" || r.outcome === "changed") { Object.assign(x.wake, { state: on ? "ready" : "cancelled", sent: null, to: null, why: r.outcome === "held" ? "it waits for an answer from you" : r.why === "draft" ? "someone is typing there" : "it changed just then" }); return true; }
      return x.wake.state === "uncertain" ? null : unsure(job, x, say);
    });
  } finally { c.sending.delete(w.id); }
}

const wants = (ok, words) => { if (!ok) throw new Error(words); };
const form = async (text, id) => readSheet(await readTextFile(mine("blank.job.md")), text, id);
async function add(q, text, name) {
  const { check, ...job } = await form(text, q.id), me = agents().find((a) => a.address === q.address);
  wants(me || job.do === "tell", "a wake needs a session of this Mac to wake: run this in that session's own tab");
  const target = me ? { address: me.address, space: me.space, where: named(me) } : null;
  if (check) {
    const path = `${q.dir}/${q.id}.check.sh`, sha = (await hashes([path])).get(path);
    wants(sha && sha !== "gone", `${path} can't be read: the check is the file beside the sheet`);
    if (q.sha !== sha) return `try\n${job.limit} ${sha}`;
    const r = reading(/^[\d-]+$/.test(q.tried) ? await readTextFile(at(`out/${q.tried}`)) ?? "" : "");
    wants(r.kind === "quiet" || r.kind === "found", `the check was tried and couldn't look (${r.why ?? "its file changed"}): make it work first`);
    wants(!r.bare, 'the check found something, but its first line isn\'t "key: <what it found>": without it every new wording is news again');
    job.check = { path, sha };
  }
  await change((s) => {
    if (s.took.includes(name)) return null;
    wants(!s.jobs[q.id], `there is a job "${q.id}" already. To change it, the user removes it in ${NAME} first`);
    wants(Object.keys(s.jobs).length < MAX_JOBS, `there are ${MAX_JOBS} jobs already`);
    s.jobs[q.id] = newJob({ ...job, target, made_by: target?.where ?? "a script" });
    log(s.jobs[q.id], { ts: Date.now(), kind: "change", what: "add", who: s.jobs[q.id].made_by });
    s.took = [name, ...s.took].slice(0, 20);
    return true;
  });
  return `"${job.title}" is added and does nothing yet: only the user turns it on, in ${NAME} (the panel at the right of KA-CHING!). Tell them so.`;
}
async function done(q) {
  let said = null;
  await change((s, say) => {
    for (const j of Object.values(s.jobs)) for (const r of j.runs) {
      const w = r.wake;
      if (w?.id !== q.id) continue;
      wants(w.to, `${w.id} wasn't sent to anyone`);
      wants(w.to === q.address, `that wake belongs to ${where(j)}`);
      if (["done", "blocked"].includes(w.state)) { said = `${w.id} was answered already`; return null; }
      sure(j, w);
      if (r.outcome === "waiting") r.outcome = j.last_outcome = `fired:${w.to}`;
      Object.assign(w, { state: q.blocked ? "blocked" : "done", at: Date.now(), late: w.state === "unanswered", why: q.blocked ? cut(q.blocked, KEPT) : null });
      if (q.blocked) say(j, `${where(j)} couldn't do it: ${chars(q.blocked, 200)}`, "warning");
      said = `${w.id} is ${q.blocked ? "noted; the user is told why" : "done"}`;
      return true;
    }
    return null;
  });
  wants(said, `there is no wake ${q.id}`);
  return said;
}
async function requests() {
  for (const f of (await readdir(at("in"))).filter((x) => x.endsWith(".req")).sort()) {
    const text = clean((await readTextFile(at(`in/${f}`)).catch(() => null)) ?? ""), head = `${text}\n\n`.indexOf("\n\n"), q = {};
    for (const l of text.slice(0, head).split("\n")) { const i = l.indexOf(" "); if (i > 0) q[l.slice(0, i)] = l.slice(i + 1).trim(); }
    const said = await (q.ask === "add" ? add(q, text.slice(head), f) : q.ask === "done" ? done(q) : Promise.reject(new Error("this request can't be read. Write it again"))).then((w) => `${w.startsWith("try\n") ? "" : "ok\n"}${w}\n`, (e) => { if (e.message === DAMAGED) throw e; return `no\n${e.message}\n`; });
    await writeTextFile(at(`in/${f.replace(/req$/, "said")}`), said, null).catch(() => {});
    await unlink(at(`in/${f}`)).catch(() => {});
  }
}
async function list(s) {
  const was = await readTextFile(at("list.txt")).catch(() => undefined);
  const text = Object.values(s.jobs).map((j) => [j.id, j.state === "proposed" ? "waits for the user to turn it on" : j.state, j.at ? `at ${j.at}` : `every ${j.every}m`, j.do === "wake" ? `wakes ${j.target.where}` : "tells the user",
    `last: ${j.last_outcome ?? "never ran"}${j.last_check ? ` ${day(j.last_check)} ${hm(j.last_check)}` : ""}`, ...(open(j) ? [`open wake ${open(j).wake.id}`] : [])].join(" | ")).join("\n") || "No jobs";
  return `${text}\n` === was || writeTextFile(at("list.txt"), `${text}\n`, was).then(() => true, () => unlink(at("list.txt")).then(() => false, () => false));
}

const born = (j) => `${j.made_at}-${hash(j.check?.path ?? "")}`, token = (j, h) => `${born(j)} ${h ?? ""}`;
const shown = (j, h) => ({ id: j.id, state: j.state, seen: token(j, h), title: j.title, when: j.when, then: j.then, target: j.target?.where ?? "", do: j.do, every: j.every, at: j.at, hours: j.hours, days: j.days, prompt: j.prompt,
  check: j.check && { path: j.check.path, changed: (Boolean(h) && h !== j.check.sha) || (j.state === "proposed" && j.last_outcome === "changed") }, last_check: iso(j.last_check), last_outcome: j.last_outcome, last_fired: iso(j.last_fired), remind: j.remind, broken: j.broken,
  fires_today: j.fires_day === day(Date.now()) ? j.fires : 0, max_per_day: j.max_per_day, made_by: j.made_by, made_at: iso(j.made_at), recent: j.runs.filter((r) => r.outcome).slice(0, 5).map((r) => ({ ts: iso(r.ts), outcome: r.outcome })) });
const rows = (j) => j.runs.map((r) => ({ ...r, ts: iso(r.ts), from: iso(r.from), line: r.line && { ...r.line, at: iso(r.line.at) }, wake: r.wake && { ...r.wake, session: j.target.where, sent: iso(r.wake.sent), at: iso(r.wake.at) } }));
const kept = { at: 0, by: new Map() };
async function look(jobs, now) {
  const paths = [...new Set(jobs.filter((j) => j.check).map((j) => j.check.path))];
  if (now - kept.at > 30 * SEC || paths.some((p) => !kept.by.has(p))) Object.assign(kept, { at: now, by: await hashes(paths) });
  return kept.by;
}
async function press(act, id, seen) {
  const now = Date.now(), { s } = await load(), was = s?.jobs[id], path = was?.check?.path;
  if (!was) return { ok: act === "rm", error: "That job isn't there any more", job: null };
  if (act === "on" && path) kept.by.set(path, (await hashes([path])).get(path));
  const h = kept.by.get(path), no = (error) => ({ ok: false, error, job: shown(was, h) });
  if (act === "on" && path && (!h || h === "gone")) return no("Its check file can't be read");
  let error = null;
  await change((s) => {
    const j = s.jobs[id];
    error = null;
    if (!j) return null;
    if (act !== "off" && String(seen).split(" ")[0] !== born(j)) error = "That isn't the job you were looking at: it was put up again. Look at it, then press again";
    else if (act === "on" && token(j, h) !== seen) error = "Its check file changed while you were looking. Look at it again, then turn it on";
    if (error) return null;
    if (act === "rm") { delete s.jobs[id]; return true; }
    if ((j.state === "on") === (act === "on")) return null;
    if (act === "off") halt(j, act);
    else Object.assign(j, { state: act, on_at: now, last_key: null, unsure: null, broken: 0, broken_told: false, errors_told: false, ...(path ? { check: { path, sha: h } } : {}) });
    log(j, { ts: now, kind: "change", what: act, who: "you" });
    return true;
  });
  if (error) return no(error);
  nudge?.();
  const j = (await load()).s.jobs[id];
  return { ok: true, job: j ? shown(j, h) : null };
}
async function panel(act, id, seen) {
  if (["on", "off", "rm"].includes(act)) return press(act, id, seen);
  const now = Date.now(), { s } = await load(), jobs = Object.values(s?.jobs ?? {});
  if (act === "log") return s?.jobs[id] ? { ok: true, rows: rows(s.jobs[id]) } : { ok: false, error: "That job isn't there any more" };
  let c = {};
  try { c = JSON.parse(await readTextFile(at("clock.json"))) ?? {}; } catch (_) { }
  const by = await look(jobs, now);
  return { at: iso(now), home: "", clock: { last_tick: iso(c.ok), running: Math.abs(now - (c.ok ?? 0)) < 1.5 * LEASE }, owed: 0, bad: [], jobs: jobs.map((j) => shown(j, by.get(j.check?.path))) };
}
async function timedTool(_cmd, [, act, id, seen]) {
  const o = await panel(act, id, seen).catch((e) => (act ? { ok: false, error: String(e?.message ?? e), job: null } : { error: String(e?.message ?? e), hint: e?.message === DAMAGED ? "data/timed/state.json in Herdr's folder is damaged. Mend it, or move it away to begin again" : null }));
  return { code: 0, stdout: JSON.stringify({ v: 1, ...o }), stderr: "" };
}

export { due, message, missed, reading, startClock, stopClock, tick, timedTool };
