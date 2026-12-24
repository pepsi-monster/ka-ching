// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "menu" (Apache License 2.0), changed.
import { jumpTo } from './jump.js';

function step(e, at, n) {
  const j = jumpTo(e, n);
  if (j >= 0) return j;
  const m = e.modifiers ?? {};
  if (!n || (e.key !== "down" && e.key !== "up") || m.platform || m.control || m.alt) return -1;
  return e.key === "down" ? (at + 1) % n : (at <= 0 ? n : at) - 1;
}

function menuJump(view, e, labels, at) {
  const moved = step(e, at, labels.length);
  if (moved >= 0) return moved;
  if (!e.key_char?.trim() || e.modifiers?.control || e.modifiers?.platform || e.modifiers?.alt) return -1;
  const now = Date.now();
  view.typed = now - (view.typedAt ?? -Infinity) < 750 ? view.typed + e.key_char.toLowerCase() : e.key_char.toLowerCase();
  view.typedAt = now;
  const same = [...view.typed].every((c) => c === view.typed[0]), word = same ? view.typed[0] : view.typed;
  for (let i = 0; i < labels.length; i++) {
    const k = (Math.max(at + (same ? 1 : 0), 0) + i) % labels.length;
    if (labels[k].toLowerCase().startsWith(word)) return k;
  }
  return -1;
}

export { menuJump, step };
