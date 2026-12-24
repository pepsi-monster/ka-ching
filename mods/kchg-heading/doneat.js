// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { setShared, shared } from 'herdr';
import { nextDoneLog, sameLog } from './donelog.js';

const DONE_AT = "kchg-done.at";
const doneAt = () => shared(DONE_AT) ?? {};

function doneLogJob(view, { spaces, statuses }) {
  view.doneStatuses = statuses;
  const log = view.doneLog ?? doneAt();
  const next = nextDoneLog({ spaces, statuses, log });
  view.doneLog = next;
  if (sameLog(next, doneAt())) return null;
  return () => { if (!sameLog(view.doneLog, doneAt())) setShared(DONE_AT, view.doneLog); };
}

export { DONE_AT, doneAt, doneLogJob };
