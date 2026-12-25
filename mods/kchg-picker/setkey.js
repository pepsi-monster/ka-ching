// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { readTextFile, appHome, writeTextFile } from 'herdr';
import { mkdir } from 'fs/promises';
import { inOrder, reservedWhy, CAPTURE } from './capture.js';

const OURS = "layout:ka-ching", RECORDER = "mod:kchg-picker", TAKEN = [OURS, "global", "terminal"], WIDE = "kchg-heading.wide:";
const THROUGH = /^(tab|pane|space|agent)\.|^terminal\.(open|kill|keep|park|peek|show)\b|^layout\.toggle:sidebar$|^mod\.open:(picker|control-tower|kchg-picker|kchg-new-menu)$|^layout\.switch$|^kchg-tabs\./;
const file = () => `${appHome()}/keys.json`;

const bare = (a) => (typeof a === "string" && a.startsWith(WIDE) ? a.slice(WIDE.length) : a);
function norm(stroke) {
  const parts = stroke.toLowerCase().split("-");
  let key = parts.pop();
  if (key === "" && parts.at(-1) === "") { key = "-"; parts.pop(); }
  return [...["ctrl", "cmd", "alt", "shift"].filter((m) => parts.includes(m)), key].join("-");
}
const isMap = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
function parsed(text) {
  if (text === null) throw new Error("keys.json isn't there");
  let keys = null;
  try { keys = JSON.parse(text); } catch (_) { }
  if (!isMap(keys) || [...TAKEN, RECORDER].some((s) => s in keys && !isMap(keys[s]))) throw new Error("keys.json can't be read; nothing changed");
  return keys;
}
const written = (keys, like) => `${JSON.stringify(keys, null, /\n([ \t]+)"/.exec(like)?.[1] ?? 2)}\n`;

function uncapture(keys) {
  const sec = keys[RECORDER] ?? {}, own = Object.entries(sec).filter(([, a]) => !(typeof a === "string" && a.startsWith(CAPTURE)));
  if (own.length === Object.keys(sec).length) return false;
  if (own.length) keys[RECORDER] = Object.fromEntries(own); else delete keys[RECORDER];
  return true;
}

let recording = null;
let releases = 0;
const LANDS = 200;

async function run([word, a, b], asked) {
  let now = await readTextFile(file());
  if (word === "release" && recording && !recording.landed) for (const until = Date.now() + LANDS; now !== recording.wrote && Date.now() < until;) now = await readTextFile(file());
  const text = recording && now === recording.wrote ? recording.before : now, keys = parsed(text);
  const put = async (next) => { if (next !== now) await writeTextFile(file(), next, now); };
  if (word === "capture") {
    uncapture(keys);
    const sec = { ...keys[RECORDER] }, n = Object.keys(sec).length;
    for (const s of TAKEN) for (const k of Object.keys(keys[s] ?? {})) if (!reservedWhy(norm(k)) && !(k in sec)) sec[k] = CAPTURE + norm(k);
    if (Object.keys(sec).length === n) return;
    if (asked !== releases) return;
    const mine = recording = { before: text, wrote: written({ ...keys, [RECORDER]: sec }, text), landed: false };
    try { await put(mine.wrote); mine.landed = true; } catch (err) { if (recording === mine) recording = null; throw err; }
    return;
  }
  if (word === "release") {
    await put(uncapture(keys) ? written(keys, text) : text);
    recording = null;
    return;
  }
  const action = bare(word === "set" ? b : a), stroke = word === "set" ? norm(a) : null;
  if (stroke && reservedWhy(stroke)) throw new Error(`${stroke} ${reservedWhy(stroke)}`);
  uncapture(keys);
  const ours = Object.entries(keys[OURS] ?? {}).filter(([k, v]) => bare(v) !== action && norm(k) !== stroke);
  if (stroke) ours.push([stroke, THROUGH.test(action) ? WIDE + action : action]);
  await mkdir(`${appHome()}/data/kchg-picker`, { recursive: true });
  const kept = `${appHome()}/data/kchg-picker/keys-before.json`;
  await writeTextFile(kept, text, await readTextFile(kept));
  await put(written({ ...keys, [OURS]: Object.fromEntries(ours) }, text));
  recording = null;
}
const setkeys = () => {
  const next = inOrder(run);
  return (args) => next(args, args[0] === "release" ? ++releases : releases);
};

export { norm, setkeys };
