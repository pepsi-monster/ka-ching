// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { shared } from 'herdr';

const DONE_AT = "kchg-done.at";
const doneAt = () => shared(DONE_AT) ?? {};
const finishedAt = (tab) => doneAt()[tab?.id ?? tab] ?? null;

export { DONE_AT, doneAt, finishedAt };
