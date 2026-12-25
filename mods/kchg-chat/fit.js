// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
function fitTo(px, win, margin = 16) {
  return Math.max(320, Math.min(px, (win ?? px + margin) - margin));
}

export { fitTo };
