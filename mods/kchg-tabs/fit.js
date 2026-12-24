// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
function fitTo(px, win, margin = 16) {
  return Math.max(320, Math.min(px, (win ?? px + margin) - margin));
}

export { fitTo };
