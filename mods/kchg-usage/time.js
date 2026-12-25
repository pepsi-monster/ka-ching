// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
function left(ms, now = Date.now()) {
  const m = Math.max(1, Math.ceil((ms - now) / 60000));
  return m < 60 ? `${m}m` : m < 1440 ? `${Math.ceil(m / 60)}h` : `${Math.ceil(m / 1440)}d`;
}

export { left };
