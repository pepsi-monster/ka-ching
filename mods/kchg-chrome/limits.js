// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { home, exec, readTextFile } from 'herdr';
import { readdir } from 'fs/promises';
import { readLimitsWith, readAgyWith } from './limitsread.js';
export { STOP } from './limitsread.js';

const there = (folder) => readdir(folder).then((l) => l.length > 0, () => false);
const readLimits = (on = null, sleep = null) => readLimitsWith({ readTextFile, exec, home, there, ...(sleep ? { sleep } : {}) }, on);
const readAgy = () => readAgyWith({ exec });

export { readAgy, readLimits };
