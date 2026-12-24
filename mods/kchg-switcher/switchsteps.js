// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
function litCard(start, moved, total, count) {
  if (!count) return 0;
  return (((start + moved + (Number(total) || 0)) % count) + count) % count;
}

export { litCard };
