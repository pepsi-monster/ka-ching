// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const pad = (n) => String(n).padStart(2, "0");

function localDay(ms = Date.now()) { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }

export { localDay };
