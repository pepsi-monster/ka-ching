// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const pad = (n) => String(n).padStart(2, "0");

function localDay(ms = Date.now()) { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }

function span(ms) {
  const m = Math.floor(Math.max(0, ms) / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}
function ago(ms, now = Date.now()) { return ms ? span(now - ms) : ""; }

export { ago, localDay, span };
