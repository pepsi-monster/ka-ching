// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
const SWIPE = 32;

function wheelStep(state, e) {
  const dy = e?.delta?.y ?? 0, dx = e?.delta?.x ?? 0;
  if (e?.touch_phase === "started") { state.sum = 0; state.done = false; }
  if (Math.abs(dx) > Math.abs(dy)) return 0;
  if (e?.delta_lines) {
    const lines = e.delta_lines.y ?? 0;
    return lines > 0 ? -1 : lines < 0 ? 1 : 0;
  }
  if (state.done) return 0;
  state.sum = (state.sum ?? 0) + dy;
  if (Math.abs(state.sum) < SWIPE) return 0;
  const by = state.sum > 0 ? -1 : 1;
  state.sum = 0;
  state.done = true;
  return by;
}

export { SWIPE, wheelStep };
