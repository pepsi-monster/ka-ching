// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { jumpTo } from './jump.js';

function step(e, at, n) {
  const j = jumpTo(e, n);
  if (j >= 0) return j;
  const m = e.modifiers ?? {};
  if (!n || (e.key !== "down" && e.key !== "up") || m.platform || m.control || m.alt) return -1;
  return e.key === "down" ? (at + 1) % n : (at <= 0 ? n : at) - 1;
}

export { step };
