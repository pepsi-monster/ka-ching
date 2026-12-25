// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { cleanData } from './logic.js';

const [HOME, AWAY, REPORT] = ["", "", "none"];

const job = (id, o) => ({ id, state: "on", title: `Check sample ${id}`, when: "Sample condition: when a new item turns up", machine: HOME,
  target: "Sample Space / Sample tab", do: "wake", report: REPORT, every: 30, at: null, hours: null, days: null, schedule_text: "every 30m",
  check: { path: `/sample/repo/timed/${id}.check.sh`, changed: false }, last_check: "2026-12-22T01:27:00Z", last_outcome: "quiet",
  last_fired: null, fires_today: 0, max_per_day: 6, remind: null, broken: 0, skips: 0, made_by: "Sample Space / Sample tab",
  made_at: "2026-12-21T00:00:00Z", prompt: "Sample instructions.", recent: [{ ts: "2026-12-22T01:27:00Z", outcome: "quiet" }], ...o });

function checkSample() {
  const data = cleanData({ at: "2026-12-22T01:30:00Z", home: HOME, clock: { last_tick: "2026-12-22T01:20:00Z", running: false }, owed: 2, jobs: [
    job("sample-new", { state: "proposed", every: 120, hours: { from: 9, to: 19 }, days: [1, 2, 3, 4, 5], last_check: null, last_outcome: null, recent: [] }),
    job("sample-quiet", {}),
    job("sample-broken", { last_outcome: "broken: exit 1", broken: 3, check: { path: "/sample/repo/timed/b.check.sh", changed: true } }),
    job("sample-tell", { do: "tell", report: "none", every: null, at: "09:00", check: null, when: null, last_outcome: "fired:tell", last_fired: "2026-12-22T00:00:00Z" }),
    job("sample-off", { state: "off", machine: AWAY, last_outcome: "unclear" }),
  ] });
  const long = "There is no job with that id any more: it may have been removed from another session while the panel was open; the list is read again now.";
  const there = cleanData({ clock: { running: true }, jobs: [job("sample-far", { machine: "studio" }), job("sample-far-off", { state: "off", machine: "studio" })] });
  for (const j of there.jobs) Object.assign(j, { id: `studio/${j.id}`, far: "studio" });
  return { st: { data, at: 1, error: "Couldn't read the timed list", hint: null }, far: { studio: { data: there, at: 1, error: "Can't be reached" } }, peeked: { studio: true },
    sw: { "sample-quiet": { state: "working", act: "off" }, "sample-off": { state: "refused", act: "on", error: long, at: 0 } } };
}

export { checkSample };
