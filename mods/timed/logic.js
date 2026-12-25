// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { dayLabel, clock } from './time.js';
import { TIMED_AT } from './ours.js';
import { machineSort } from './order.js';

const NAME = "Ka-Tick!";
const ONLY_WHILE = "Runs only while KA-CHING! is open";
const TOLD = "in a notice";
const seat = (m) => (m in TIMED_AT ? TIMED_AT[m] : m || null);
const machineName = (m) => (seat(m) ?? ("This Mac")).toUpperCase();
const there = (j, words) => (j.far ? words.replace("told you", "told") : words);

const TIMED_CMD = ["timed"];
const READ_EVERY = 5000;
const ACTS = ["on", "off", "rm"];
const readArgs = () => ["panel"];
const actArgs = (act, id, seen) => (["panel", act, id, seen]);
const STATES = ["proposed", "on", "off"];
const MAX_JOBS = 200, MAX_TEXT = 300, MAX_PROMPT = 4000;

const goodId = (id) => typeof id === "string" && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/.test(id);

const str = (v, n = MAX_TEXT) => (typeof v === "string" ? v.slice(0, n) : v === null || v === undefined ? null : String(v).slice(0, n));
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const count = (v) => Math.max(0, Math.floor(num(v) ?? 0));
const DO = ["tell", "wake"];
const actsOf = (j) => { const a = Array.isArray(j.acts) ? [...new Set(j.acts.filter((x) => DO.includes(x)))] : []; return a.length ? a : [j.do === "tell" ? "tell" : "wake"]; };
const when = (v) => (typeof v === "string" && Number.isFinite(Date.parse(v)) ? v : null);

function cleanJob(j) {
  if (!j || typeof j !== "object" || !goodId(j.id)) return null;
  const hours = j.hours && typeof j.hours === "object" && num(j.hours.from) !== null && num(j.hours.to) !== null ? { from: j.hours.from, to: j.hours.to } : null;
  const days = Array.isArray(j.days) ? [...new Set(j.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b) : null;
  return {
    id: j.id, ...({ seen: str(j.seen) }), state: STATES.includes(j.state) ? j.state : "off", title: str(j.title) || j.id, when: str(j.when),
    machine: str(j.machine, 40) || (""), target: str(j.target) ?? "", acts: actsOf(j), then: str(j.then), report: "none",
    every: num(j.every), at: typeof j.at === "string" && /^\d{1,2}:\d{2}$/.test(j.at) ? j.at : null, hours, days: days?.length ? days : null,
    schedule_text: str(j.schedule_text) ?? "",
    check: j.check && typeof j.check === "object" ? { path: str(j.check.path) ?? "", changed: j.check.changed === true, model: str(j.check.model), looked: typeof j.check.looked === "boolean" ? j.check.looked : null } : null,
    last_check: when(j.last_check), last_outcome: str(j.last_outcome), last_fired: when(j.last_fired),
    fires_today: count(j.fires_today), max_per_day: count(j.max_per_day), remind: num(j.remind), broken: count(j.broken), skips: count(j.skips),
    made_by: str(j.made_by, 80) ?? "", made_at: when(j.made_at), prompt: str(j.prompt, MAX_PROMPT) ?? "",
    recent: (Array.isArray(j.recent) ? j.recent : []).slice(0, 5).filter((r) => r && typeof r === "object")
      .map((r) => ({ ts: when(r.ts), outcome: str(r.outcome) ?? "" })),
  };
}

function cleanData(d) {
  const clock = d.clock && typeof d.clock === "object" ? d.clock : {};
  return {
    at: when(d.at), home: str(d.home, 40) ?? "", owed: count(d.owed),
    clock: { last_tick: when(clock.last_tick), running: clock.running !== false },
    bad: (Array.isArray(d.bad) ? d.bad : []).slice(0, MAX_JOBS).map((b) => str(b?.file, 60)).filter(Boolean),
    jobs: (Array.isArray(d.jobs) ? d.jobs : []).slice(0, MAX_JOBS).map(cleanJob).filter(Boolean),
  };
}

function lastJson(stdout) {
  const lines = String(stdout ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return null;
  try { const o = JSON.parse(lines[lines.length - 1]); return o && typeof o === "object" && !Array.isArray(o) ? o : null; } catch (_e) { return null; }
}

function readAnswer(r) {
  const o = r ? lastJson(r.stdout) : null;
  if (!o) {
    return { error: "The timed list's answer couldn't be read", hint: null };
  }
  if (o.v !== 1) return { error: "The timed list answered in a version this panel doesn't know", hint: null };
  if (o.error) return { error: str(o.error), hint: str(o.hint) };
  return { data: cleanData(o) };
}

function actAnswer(r) {
  const o = r ? lastJson(r.stdout) : null;
  if (!o || o.v !== 1) return { ok: false, job: null, error: "No answer from timed: reading the list again to see whether it changed", unknown: true };
  const job = cleanJob(o.job);
  if (o.ok === true) return { ok: true, job };
  return { ok: false, job, error: str(o.error) || "timed refused", unknown: !job };
}

function afterRead(state, ans, now) {
  if (ans.data) return { data: ans.data, at: now, error: null, hint: null };
  return { ...state, error: ans.error, hint: ans.hint ?? null };
}

function withJob(data, id, job) {
  if (!data) return data;
  const jobs = job ? data.jobs.map((j) => (j.id === id ? job : j)) : data.jobs.filter((j) => j.id !== id);
  return { ...data, jobs };
}
const waiting = (jobs) => (jobs.length ? [{ key: "waiting", name: "Waiting for you", space: null, jobs }] : []);
function bySpace(jobs, alone = "This Mac") {
  const by = new Map();
  for (const j of jobs) { const s = spaceName(j); by.set(s, [...(by.get(s) ?? []), j]); }
  const last = alone === null ? -1 : 1, names = [...by.keys()].sort((a, b) => last * ((a === "") - (b === "")) || a.localeCompare(b));
  return [...names.map((n) => ({ key: `space:${n}`, name: n || alone, space: n, jobs: [...by.get(n).filter((j) => j.state !== "off"), ...by.get(n).filter((j) => j.state === "off")] }))];
}

function byMachine(st, far, now = Date.now(), kept = null) {
  const away = false, by = new Map(), seen = (words, at) => (at ? `${words} · as seen at ${shortTime(new Date(at).toISOString(), now)}` : words);
  const mine = st.data?.jobs ?? [], up = away ? [] : mine.filter((j) => j.state === "proposed");
  for (const j of mine) { const on = seat(j.machine); by.set(on, [...(by.get(on) ?? []), ...(up.includes(j) ? [] : [j])]); }
  const own = [...by].map(([on, jobs]) => ({ on, far: false, stale: away, jobs, tip: null,
    line: null }));
  const others = Object.entries(far).filter(([, f]) => f.error || f.data?.jobs.length).map(([on, f]) => ({ on, far: true, stale: Boolean(f.error), jobs: f.data?.jobs ?? [], tip: null,
    line: f.error ? seen(f.error, f.at) : f.data.clock.running ? null : "KA-CHING! isn't open there, so nothing runs" }));
  const inTree = machineSort(kept), all = [...own, ...others].sort((a, b) => inTree(a.on, b.on));
  return { heads: all.length > 1 || all.some((g) => g.far || g.stale), waiting: up, groups: all.filter((g) => g.jobs.length || g.line) };
}
function findIn(m, q) {
  if (!q) return m;
  const hit = (jobs) => findJobs({ jobs }, q).jobs, named = (j) => m.heads && [machineName(j.machine), j.machine].some((s) => String(s ?? "").toLowerCase().includes(q));
  return { ...m, waiting: m.waiting.filter((j) => hit([j]).length || named(j)), groups: m.groups.map((g) => ({ ...g, jobs: g.jobs.filter((j) => hit([j]).length || named(j)) })).filter((g) => g.jobs.length) };
}

function findJobs(data, q) {
  if (!data || !q) return data;
  return { ...data, jobs: data.jobs.filter((j) => [j.title, j.target, j.when].some((s) => String(s ?? "").toLowerCase().includes(q))) };
}

const tilde = (path, home) => (home && path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path);
const instructions = (path) => `Read ${path}, then set up a timed job for me: `;

const pad = (n) => String(n).padStart(2, "0");
const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function daysWords(days) {
  if (!days?.length || days.length === 7) return "";
  const order = [1, 2, 3, 4, 5, 6, 0].filter((d) => days.includes(d)), pos = (d) => (d + 6) % 7, out = [];
  for (let i = 0; i < order.length;) {
    let j = i;
    while (j + 1 < order.length && pos(order[j + 1]) === pos(order[j]) + 1) j++;
    if (j - i >= 2) out.push(`${DAY[order[i]]}–${DAY[order[j]]}`);
    else for (let k = i; k <= j; k++) out.push(DAY[order[k]]);
    i = j + 1;
  }
  return out.join(", ");
}
const hour = (h) => `${pad(h)}:00`;
const allDay = (h) => !h || (h.from === 0 && h.to === 24);
const units = (n) => (n % 60 === 0 ? [n / 60, "hour"] : [n, "minute"]);
const lasts = (n) => { const [k, u] = units(n); return `${k} ${u}${k === 1 ? "" : "s"}`; };
function scheduleWords(j) {
  const days = daysWords(j.days);
  if (!j.every) return j.at ? `${days || "daily"} ${j.at}` : j.schedule_text || "";
  const [n, unit] = units(j.every), when = [days, allDay(j.hours) ? "" : `${hour(j.hours.from)}–${hour(j.hours.to)}`].filter(Boolean).join(" ");
  return [unit === "hour" ? (n === 1 ? "every hour" : `every ${n} hours`) : `every ${n} min`, when].filter(Boolean).join(" · ");
}
function whenLines(j, home) {
  const days = daysWords(j.days).replaceAll("–", " to ").replace(/, (?=[^,]*$)/, " and ") || "every day", cap = (s) => s[0].toUpperCase() + s.slice(1);
  const on = !j.far && j.machine && j.machine.toLowerCase() !== String(home ?? "").toLowerCase() ? `on ${machineName(j.machine)}` : "";
  if (!j.every) return [j.at ? `${cap(days)} at ${j.at}` : j.schedule_text || "", cap(on || " ").trim()];
  const [n, unit] = units(j.every), hours = allDay(j.hours) ? "All day" : `From ${hour(j.hours.from)} until ${j.hours.to === 24 || j.hours.to === 0 ? "midnight" : hour(j.hours.to)}`;
  return [n === 1 ? `Every ${unit}` : `Every ${n} ${unit}s`, [`${hours}, ${days}`, on].filter(Boolean).join(", ")];
}

const MAKER = "KA-CHING!";
const houseJob = (j) => !j.target && j.made_by === MAKER;

function targetName(j) {
  const t = String(j.target ?? "");
  const i = t.indexOf(" / ");
  return (i >= 0 ? t.slice(i + 3) : t) || j.made_by || "a session";
}

const spaceName = (j) => { const t = String(j.target ?? ""), i = t.indexOf(" / "); return i >= 0 ? t.slice(0, i) : ""; };

function plainMachine(space, home) {
  return (home ?? "").toLowerCase();
}
const rowWhere = (j, home, on = null) => [scheduleWords(j), on ?? (j.machine.toLowerCase() === plainMachine(spaceName(j), home) ? "" : machineName(j.machine)), j.acts.includes("wake") ? "" : j.far ? "a notice there" : "tells you"].filter(Boolean).join(" · ");
const rowWho = (j, space) => [targetName(j), space === null ? spaceName(j) : ""].filter(Boolean).join(" · ");
const condition = (j) => j.when || (j.check ? "When its check finds something" : "");

function shortTime(iso, now = Date.now()) {
  const ms = Date.parse(iso ?? "");
  if (!Number.isFinite(ms)) return "";
  const d = new Date(ms), n = new Date(now), hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return d.toDateString() === n.toDateString() ? hm : `${MONTHS[d.getMonth()]} ${d.getDate()} ${hm}`;
}

function plainOutcome(raw, broken = 0) {
  const o = String(raw ?? "").replace(/\s*\(after \d+ skips?\)\s*$/, "").trim();
  if (!o) return { text: "never", bad: false };
  if (o === "quiet") return { text: "clear", bad: false };
  if (o.startsWith("quiet:")) return { text: "clear, with errors", bad: true };
  if (o === "unclear") return { text: "unclear", bad: true };
  if (o.startsWith("send-uncertain")) return { text: "not sure", bad: true };
  if (o === "same") return { text: "still true", bad: false };
  if (o === "capped") return { text: "capped", bad: false };
  if (o === "fired:tell") return { text: "told you", bad: false };
  if (o.startsWith("fired")) return { text: "woke", bad: false };
  if (o.startsWith("broken")) return { text: broken > 1 ? `broken ×${broken}` : "broken", bad: true };
  const skip = /^skipped:\s*(\S+)\s+off$/i.exec(o);
  if (skip) return { text: `${machineName(`${skip[1][0].toUpperCase()}${skip[1].slice(1).toLowerCase()}`)} off`, bad: false };
  if (o === "no-target") return { text: "no session", bad: true };
  if (o.startsWith("send-failed")) return { text: "send failed", bad: true };
  if (o.startsWith("tell-failed")) return { text: "tell failed", bad: true };
  if (/^(missed|error)\b/.test(o)) return { text: o.startsWith("missed") ? "missed" : "error", bad: true };
  if (o.startsWith("not sent")) return { text: "not sent", bad: false };
  if (o === "changed") return { text: "file changed", bad: true };
  if (o.startsWith("not told")) return { text: "not told", bad: false };
  if (o.startsWith("state damaged")) return { text: "started again", bad: false };
  return { text: o.split(/[\s:]/)[0].slice(0, 16), bad: false };
}

const SAID = { clear: "nothing found", "still true": "still true, already told", capped: "over the day's limit", kept: "kept: last wake still open", "file changed": "its file changed: not run", "not told": "turned off meanwhile",
  waiting: "waiting for the session", "clear, with errors": "nothing found, but errors", unclear: "not clear how it ended", "not sure": "not sure it arrived", broken: "check broken", "no session": "no session to wake", "send failed": "couldn't wake the session", "tell failed": "couldn't tell you", missed: "missed its run" };
function runWords(raw, who, j = {}) {
  const { text } = plainOutcome(raw), off = /^(\S+) off$/.exec(text);
  return text === "woke" ? `woke ${who}` : off ? `${off[1]} was off` : there(j, SAID[text] ?? text);
}

function outcomeWord(j, now = Date.now()) {
  const p = plainOutcome(j.last_outcome, j.broken), raw = String(j.last_outcome ?? "").trim();
  const tip = raw ? `${raw}${j.last_check ? ` · checked ${shortTime(j.last_check, now)}` : ""}` : "Not checked yet";
  const timed = ["clear", "still true", "capped"].includes(p.text) ? shortTime(j.last_check, now)
    : p.text === "woke" || p.text === "told you" ? shortTime(j.last_fired ?? j.last_check, now) : "";
  return { text: there(j, timed ? `${p.text} ${timed}` : p.text), bad: p.bad, tip };
}

const SORTS = [["session", "Session"], ["next", "Next run"], ["fired", "Last fired"], ["name", "Name"]];
const goodSort = (s) => (SORTS.some(([id]) => id === s) ? s : "session");
function sortJobs(jobs, sort, now = Date.now()) {
  const name = (a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
  const at = new Map(jobs.map((j) => [j, sort === "next" ? (j.state === "off" ? null : nextRun(j, now)) ?? Infinity : sort === "fired" ? -(Date.parse(j.last_fired ?? "") || 0) : sort === "session" ? targetName(j) : ""]));
  const by = (a, b) => { const x = at.get(a), y = at.get(b); return typeof x === "string" ? x.localeCompare(y) : x === y ? 0 : x < y ? -1 : 1; };
  return [...jobs].sort((a, b) => by(a, b) || name(a, b));
}

const MIN = 60 * 1000;
const insideHours = (h, { from, to }) => (from < to ? h >= from && h < to : h >= from || h < to);
function nextRun(j, now = Date.now()) {
  if (j.every) {
    let t = Math.max(now, (Date.parse(j.last_check ?? "") || 0) + j.every * MIN);
    for (let i = 0; i <= 8 * 24; i++) {
      const d = new Date(t);
      if ((!j.days || j.days.includes(d.getDay())) && (!j.hours || insideHours(d.getHours(), j.hours))) return t;
      d.setMinutes(60, 0, 0);
      t = d.getTime();
    }
    return null;
  }
  if (!j.at) return null;
  const [h, m] = j.at.split(":").map(Number);
  for (let i = 0; i <= 7; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    d.setHours(h, m, 0, 0);
    if (d.getTime() > now && (!j.days || j.days.includes(d.getDay()))) return d.getTime();
  }
  return null;
}
const nextWords = (ms, now = Date.now()) => `${dayLabel(ms, now).replace(/^(Today|Tomorrow)$/, (w) => w.toLowerCase())} ${clock(ms)}`;

function troubleWords(j) {
  const raw = String(j.last_outcome ?? "").replace(/\s*\(after \d+ skips?\)\s*$/, "").trim(), i = raw.indexOf(":");
  const key = i < 0 ? raw : raw.slice(0, i), why = i < 0 ? "" : raw.slice(i + 1).trim(), say = (s) => (why ? `${s}: ${why}` : s);
  if (key.startsWith("broken")) return say(j.broken > 1 ? `Check broken ${j.broken} times in a row` : "Check broken");
  if (key === "no-target") return say("No session to wake");
  if (key === "send-failed") return say("Couldn't wake the session");
  if (key === "quiet") return "Its check found nothing but wrote errors: it may not have looked";
  if (key === "unclear") return "Not clear how its last check ended: this Mac or Herdr went down";
  if (key === "send-uncertain") return "Not sure its message reached the session";
  if (key === "tell-failed") return say(j.far ? "Couldn't show its notice" : `Couldn't tell you ${TOLD}`);
  if (key === "missed") return say("Missed its run");
  return say("Error");
}
function statusLine(j, now = Date.now(), clockRuns = true, seen = null) {
  if (seen) return { text: `Was ${j.state === "proposed" ? "waiting to be turned on" : j.state} at ${seen}`, tone: "off" };
  if (j.far && j.state === "proposed") return { text: `Waits to be turned on there${j.check?.changed ? ": its check file changed" : ""}`, tone: "off" };
  if (j.state === "off") return { text: "Off", tone: "off" };
  const next = nextRun(j, now), soon = next !== null && next - now < MIN;
  if (j.state === "proposed" && j.check?.changed) return { text: "Waiting for you: its check file changed", tone: "wait" };
  if (j.state === "proposed" && j.check) return { text: "Waiting for you · checks once as soon as it's on", tone: "wait" };
  if (j.state === "proposed") return { text: next === null ? "Waiting for you" : soon ? "Waiting for you · runs as soon as it's on" : `Waiting for you · first run ${nextWords(next, now)}`, tone: "wait" };
  const last = plainOutcome(j.last_outcome, j.broken);
  if (last.bad) return { text: troubleWords(j), tone: "bad" };
  if (/^\S+ off$/.test(last.text)) return { text: `Waits: ${last.text.slice(0, -4)} is off`, tone: "on" };
  if (!clockRuns || next === null) return { text: "On", tone: "on" };
  return { text: soon ? "Next run within a minute" : `Next run ${nextWords(next, now)}`, tone: "on" };
}
function actions(j) {
  return j.acts.map((a) => (a === "tell" ? { kind: "tell", title: j.far ? "Show a notice there" : `Tell you ${TOLD}`, sub: j.check ? "What it found, in the check's own words" : "" } : { kind: "wake", title: `Wake ${targetName(j)}`, sub: spaceName(j) }));
}
const afterWords = (j) => j.then || ("");
function lastFired(j, now = Date.now()) {
  const tells = j.acts.includes("tell");
  return j.last_fired ? `${j.far && tells ? "Told" : tells ? "Told you" : "Woke it"} ${runTime(j.last_fired, now).replace("Today", "today")}` : tells ? `Hasn't told ${j.far ? "anyone" : "you"} yet` : "Hasn't woken it yet";
}
const runTime = (iso, now = Date.now()) => { const s = shortTime(iso, now); return /^\d\d:/.test(s) ? `Today ${s}` : s; };
function detailRows(j, now = Date.now()) {
  const out = [], times = j.max_per_day === 1 ? "once" : `${j.max_per_day} times`;
  if (j.machine) out.push(["Runs on", machineName(j.machine), null]);
  out.push([j.acts.length > 1 ? "Acts" : j.acts.includes("tell") ? (j.far ? "Tells" : "Tells you") : "Wakes it", `At most ${times} a day${j.fires_today ? `, ${j.fires_today} so far today` : ""}`, null]);
  if (j.remind) out.push(["Repeats", `After ${lasts(j.remind)}, if it's still true`, null]);
  out.push(["Added by", `${j.made_by || "a session"}${j.made_at ? `, ${runTime(j.made_at, now)}` : ""}`, null]);
  return out;
}

function troubles(st, now = Date.now()) {
  const out = [], d = st.data;
  if (d && !d.clock.running) out.push(d.clock.last_tick ? `Clock not running since ${shortTime(d.clock.last_tick, now)}` : "Clock not running");
  if (d?.owed > 0) out.push(`${d.owed} ${d.owed === 1 ? "notice" : "notices"} to you not delivered yet`);
  if (d?.bad?.length) out.push(d.bad.length === 1 ? `Job file damaged, not running: ${d.bad[0]}` : `${d.bad.length} job files damaged, not running`);
  return out;
}

const isOn = (j) => j.state === "on";
const canPress = (s) => s?.state !== "working";
function press(sw, j, act = isOn(j) ? "off" : "on") {
  if (!canPress(sw[j.id]) || !ACTS.includes(act)) return { sw, go: false, act };
  return { sw: { ...sw, [j.id]: { state: "working", act } }, go: true, act };
}
function settle(sw, data, id, ans, now = Date.now()) {
  const s = sw[id], next = { ...sw };
  if (ans.ok) delete next[id];
  else next[id] = { state: "refused", act: s?.act, error: ans.error, at: now };
  const removed = ans.ok && s?.act === "rm";
  return { sw: next, data: removed ? withJob(data, id, null) : ans.job ? withJob(data, id, ans.job) : data };
}
const NOTE_MS = 2 * 60 * 1000;
function afterReadSwitches(sw, now = Date.now()) {
  const next = {};
  for (const [id, s] of Object.entries(sw)) if (s.state === "working" || now - (s.at ?? 0) < NOTE_MS) next[id] = s;
  return next;
}
const workingText = (s) => (s.act === "on" ? "Turning on…" : s.act === "off" ? "Turning off…" : "Removing…");

const PX_WORDS = 6.61, WRAP_FILL = 0.9;
const roomAt = (w, px = PX_WORDS) => Math.max(20, Math.floor((w || 360) / (px > 0 ? px : PX_WORDS)));
const wrapLines = (text, room) => Math.max(1, Math.ceil(String(text ?? "").length / Math.max(10, Math.floor(room * WRAP_FILL))));

function readDue({ open, reading, lastTry }, now) {
  if (!open || reading) return false;
  return !lastTry || now - lastTry >= READ_EVERY;
}

export { ACTS, MAKER, NAME, NOTE_MS, ONLY_WHILE, PX_WORDS, READ_EVERY, SORTS, STATES, TIMED_CMD, TOLD, WRAP_FILL, actAnswer, actArgs, actions, afterRead, afterReadSwitches, afterWords, byMachine, bySpace, canPress, cleanData, cleanJob, condition, daysWords, detailRows, findIn, findJobs, goodId, goodSort, houseJob, instructions, isOn, lastFired, lastJson, machineName, nextRun, nextWords, outcomeWord, plainMachine, plainOutcome, press, readAnswer, readArgs, readDue, roomAt, rowWhere, rowWho, runTime, runWords, scheduleWords, settle, shortTime, sortJobs, spaceName, statusLine, targetName, tilde, troubleWords, troubles, waiting, whenLines, withJob, workingText, wrapLines };
