// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { cleanData } from './logic.js';

const MAX = 1 << 20;
const FAR_ARGS = ["-c", `d="\${HERDR_APP_HOME:-$HOME/.config/herdr-app}/data/timed"; [ -f "$d/state.json" ] || { echo none; exit 0; }
date "+%s %z"; head -c 2000 "$d/clock.json" 2>/dev/null | tr "\\n" " "; echo; head -c ${MAX + 1} "$d/state.json"`];
const FAR_TIMEOUT = 20000;
const FAR_EVERY = 60 * 1000;
const TICKED = 90 * 1000;

const iso = (ms) => (typeof ms === "number" && ms > 0 && ms < 8e15 ? new Date(ms).toISOString() : null);
const dayOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const list = (v) => (Array.isArray(v) ? v : []);

const jobOf = (j) => ({ id: j.id, state: j.state, title: j.title, when: j.when, then: j.then, target: j.target?.where ?? "", do: j.do, every: j.every, at: j.at, hours: j.hours, days: j.days, prompt: j.prompt,
  check: j.check && { path: j.check.path, changed: j.state === "proposed" && j.last_outcome === "changed" }, last_check: iso(j.last_check), last_outcome: j.last_outcome, last_fired: iso(j.last_fired), remind: j.remind, broken: j.broken,
  fires_today: j.fires_day === dayOf(new Date()) ? j.fires : 0, max_per_day: j.max_per_day, made_by: j.made_by, made_at: iso(j.made_at),
  recent: list(j.runs).filter((r) => r?.outcome).slice(0, 5).map((r) => ({ ts: iso(r.ts), outcome: r.outcome })) });

const plain = (s) => s.replace(/[^\n\t\u0020-\u007e\u00a0-\uffff]|[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "");
const tidy = (v, k) => (typeof v === "string" ? (k === "prompt" ? plain(v) : plain(v).replace(/\s+/g, " ").trim())
  : Array.isArray(v) ? v.slice(0, 20).map((x) => tidy(x)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([n, x]) => [n, tidy(x, n)])) : v);

function zone(now) {
  const m = -new Date(now).getTimezoneOffset(), a = Math.abs(m), two = (n) => String(Math.floor(n)).padStart(2, "0");
  return `${m < 0 ? "-" : "+"}${two(a / 60)}${two(a % 60)}`;
}

function readFar(r, name, now) {
  if (!r) return { away: true };
  if (r.code === 0 && r.stdout.trim() === "none") return { none: true };
  const [, at, z, tick, text] = /^(\d+) (\S+)\n(.*)\n([^]*)$/.exec(r.stdout ?? "") ?? [], bad = { error: "Its list can't be read" };
  if (r.code !== 0 || !text || text.length > MAX) return bad;
  let s = null, ok = 0;
  try { s = JSON.parse(text); } catch (_) { return bad; }
  if (s?.v !== 1 || !s.jobs || typeof s.jobs !== "object") return bad;
  try { ok = Number(JSON.parse(tick)?.ok) || 0; } catch (_) { }
  const theirs = Object.values(s.jobs).filter((j) => j && typeof j === "object").slice(0, 60), data = cleanData({ clock: { last_tick: iso(ok), running: Math.abs(at * 1000 - ok) < TICKED }, jobs: theirs.map((j) => tidy({ ...jobOf(j), machine: name })) });
  for (const j of data.jobs) {
    Object.assign(j, { id: `${name}/${j.id}`, far: name });
    if (j.check) j.check.path = j.check.path.replace(/^\/(Users|home)\/[^/]+\//, "~/");
  }
  return { data: { ...data, near: z === zone(now) } };
}

function afterFar(f, ans, now) {
  if (ans.none) return { none: true };
  if (ans.data) return { data: ans.data, at: now, error: null };
  return ans.away && !f.data ? f : { ...f, none: false, error: ans.error ?? "Can't be reached" };
}

export { FAR_ARGS, FAR_EVERY, FAR_TIMEOUT, afterFar, jobOf, readFar, zone };
