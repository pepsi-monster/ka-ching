// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { dayLabel, clock } from './time.js';
import { lastJson, targetName, plainOutcome, runWords, shortTime } from './logic.js';

const LOG_MAX = 200;
const logArgs = (id) => ["panel", "log", id];
const LOG_TABS = ["all", "fired"];

const ms = (iso) => { const v = Date.parse(iso ?? ""); return Number.isFinite(v) ? v : null; };
const str = (v, n) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
const body = (v) => (typeof v === "string" ? v.split("\n").map((l) => l.trim()).filter(Boolean).join("\n").slice(0, 320) : "");

function readLog(r) {
  const a = lastJson(r?.stdout);
  if (!a) return { error: "The log couldn't be read" };
  if (a.ok !== true || !Array.isArray(a.rows)) {
    const error = str(a.error, 200) || "The log couldn't be read";
    return { error: error };
  }
  return { rows: a.rows.slice(0, LOG_MAX).filter((x) => x && ms(x.ts) !== null), more: a.more === true || a.rows.length > LOG_MAX };
}

function logTime(r) {
  const to = ms(r.ts), from = ms(r.from) ?? to;
  if (from >= to || !(r.n > 1)) return clock(to);
  return `${new Date(from).toDateString() === new Date(to).toDateString() ? clock(from) : shortTime(r.from, to)}–${clock(to)}`;
}

function wakeWords(w, ran) {
  if (w.state === "done" && w.line?.state === "sent" && !w.late) return null;
  const at = w.at ? ` ${shortTime(w.at, ran)}` : "", why = str(w.why, 300);
  const line = w.line && ["sent", "pending", "sending", "unknown"].includes(w.line.state);
  switch (w.state) {
    case "done": return { text: `${w.late ? "Answered late" : line ? "Answered" : "Done"}${at}`, bad: false };
    case "blocked": return { text: `Couldn't do it${why ? `: ${why}` : ""}`, bad: true };
    case "unanswered": return { text: line ? "Its answer wasn't out in time" : "No answer in time", bad: true };
    case "expired": return { text: "Couldn't be woken for 24 hours", bad: true };
    case "cancelled": return { text: "Ended: the job was turned off", bad: false };
    case "uncertain": return { text: "Not sure it arrived", bad: true };
    case "accepted": return { text: "No answer yet", bad: false };
    default: return { text: `Waiting to be woken${why ? `: ${why}` : ""}`, bad: false };
  }
}
function lineWords(l, ran) {
  const at = l.at ? ` ${shortTime(l.at, ran)}` : "", words = body(l.text);
  return { text: `Told you${at}`, bad: false, words: words || null };
}

const DID = { add: "added", on: "turned on", off: "turned off", rm: "removed" };
function logRow(r, job, i = 0) {
  const base = { key: `${r.ts}:${i}`, ms: ms(r.ts), time: logTime(r), notes: [], words: "", gone: false, told: null };
  if (r.kind === "change") return { ...base, text: `${DID[r.what] ?? str(r.what, 20)} by ${targetName({ target: str(r.who, 120) || "a session" })}`, tone: "change", tip: null };
  const p = plainOutcome(r.outcome), raw = str(r.outcome, 300), fired = Boolean(r.wake || r.line) || raw.startsWith("fired");
  const why = p.bad && raw.includes(":") ? raw.slice(raw.indexOf(":") + 1).trim() : "";
  const who = r.wake?.session ? targetName({ target: r.wake.session }) : targetName(job);
  const woke = r.wake && r.wake.sent, name = fired ? ((raw === "fired:tell" && !r.wake) || (!r.wake && r.line) ? "told you" : r.wake && !woke ? `to wake ${who}` : `woke ${who}`) : runWords(raw, who);
  const also = r.wake && r.line?.state === "sent" ? "told you, " : "";
  const out = { ...base, text: r.n > 1 ? `${name}, ${r.n} times` : `${also}${name}${why ? `: ${why}` : ""}`, tone: p.bad ? "bad" : fired ? "fired" : "quiet", tip: `${raw}${r.ms ? ` · ${r.ms < 1000 ? `${r.ms} ms` : `${(r.ms / 1000).toFixed(1)} s`}` : ""}` };
  const came = r.wake ? wakeWords(r.wake, base.ms) : null;
  if (came) out.notes.push(came);
  if (r.wake && r.line) { const w = lineWords(r.line, base.ms); out.told = { text: w.text, bad: w.bad, words: w.words ?? "", gone: w.words === null }; }
  const l = r.wake ? r.wake.line : r.line;
  if (l) {
    const w = lineWords(l, base.ms);
    out.notes.push({ text: w.text, bad: w.bad });
    out.words = w.words ?? "";
    out.gone = w.words === null;
  }
  return out;
}

const didFire = (r) => Boolean(r.wake || r.line) || /^(fired|send-|tell-failed)/.test(String(r.outcome ?? ""));
const LOG_PAGE = 30;
function logPage(rows, tab, page = 0) {
  const all = tab === "fired" ? rows.filter(didFire) : rows, p = Math.max(0, Math.min(page, Math.ceil(all.length / LOG_PAGE) - 1));
  return { rows: all.slice(p * LOG_PAGE, (p + 1) * LOG_PAGE), page: p, older: (p + 1) * LOG_PAGE < all.length, newer: p > 0 };
}
function logDays(rows, job, now = Date.now()) {
  const out = [];
  rows.forEach((r, i) => {
    const row = logRow(r, job, i);
    const day = dayLabel(row.ms, now);
    if (out.at(-1)?.day !== day) out.push({ day, rows: [] });
    out.at(-1).rows.push(row);
  });
  return out;
}

export { LOG_MAX, LOG_PAGE, LOG_TABS, logArgs, logDays, logPage, logRow, logTime, readLog };
