// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { shared, setShared } from 'herdr';
import { restsDue } from './fresh.js';
import { doneAt } from './doneat.js';

const PIXEL_STEP = 8;
const FACE_SIZE = { sm: 2 * PIXEL_STEP, md: 4 * PIXEL_STEP};
const STACK_OVERLAP = 2;

const REST = "kchg-marks.rest";
function restJob(view, statuses = view.doneStatuses, now = Date.now()) {
  const next = restsDue(doneAt(), statuses ?? new Map(), now);
  if (next === view.restArmed) return null;
  view.restArmed = next;
  if (!next) return null;
  return (cx) => cx.timer.after(Math.max(16, next - Date.now() + 20), () => {
    if (view.restArmed === next && shared(REST) !== next) setShared(REST, next);
  });
}

export { FACE_SIZE, PIXEL_STEP, STACK_OVERLAP, restJob };
