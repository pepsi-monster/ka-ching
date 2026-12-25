// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { exec, appHome } from 'herdr';
import * as fs from 'fs/promises';
import { mergeState } from './logic.js';

const DIR = () => `${appHome()}/data/kchg-chat`;
const FILE = () => `${DIR()}/state.json`;
let state = {};

async function loadState() {
  let disk = {};
  try { disk = JSON.parse(await fs.readFile(FILE(), "utf8")) ?? {}; } catch (_e) { disk = {}; }
  state = mergeState(disk, state);
  return state;
}

let asked = 0, begun = 0, moving = 0;
const files = new Map();
function saveState(patch) { Object.assign(state, patch); asked++; return write(); }
async function write() {
  await null;
  const n = asked;
  if (n === begun) return;
  begun = n;
  const tmp = `${FILE()}.${Date.now()}-${n}.tmp`;
  try {
    await fs.mkdir(DIR(), { recursive: true });
    files.set(n, tmp);
    await fs.writeFile(tmp, JSON.stringify(state));
    if (moving > n) { files.delete(n); await fs.unlink(tmp); return; }
    moving = n;
    const older = [...files].filter(([k]) => k < n);
    for (const [k] of older) files.delete(k);
    await exec("sh", ["-c", 'to=$1; new=$2; shift 2; [ $# -gt 0 ] && rm -f -- "$@"; mv -f -- "$new" "$to"', "sh", FILE(), tmp, ...older.map(([, f]) => f)], { timeout: 5000 });
    files.delete(n);
  } catch (_e) { }
}

export { loadState, saveState };
