// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n) => String(n).padStart(2, "0");
const start = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

function took(ms, now = Date.now()) {
  const s = Math.max(0, Math.floor((now - ms) / 1000)), m = Math.floor(s / 60);
  return s < 60 ? `${s}s` : m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
}

function clock(ms) { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }

function dayLabel(ms, now = Date.now()) {
  const d = new Date(ms), n = new Date(now), diff = Math.round((start(d) - start(n)) / 86400000);
  if (diff === 0) return "Today";
  if (diff === -1) return "Yesterday";
  if (diff === 1) return "Tomorrow";
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() !== n.getFullYear() ? ` ${d.getFullYear()}` : ""}`;
}

function stamp(when, now = Date.now()) {
  const ms = typeof when === "number" ? when : new Date(when).getTime();
  return dayLabel(ms, now) === "Today" ? clock(ms) : dayLabel(ms, now);
}

export { DAYS, MONTHS, clock, dayLabel, stamp, took };
