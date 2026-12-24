// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { readTextFile, writeTextFile, appHome } from 'herdr';
import { mkdir, unlink, readdir } from 'fs/promises';
import { sigOf, catalogue, check, roll, faceSvg, hashOf } from './faceparts.js';

const DIR = "data/kchg-avatar", PREVIEWS = "data/kchg-avatar-preview", REG = `${DIR}/faces.json`, OWNER = "owner";
const GRACE = 15 * 60 * 1000, LIMIT = 7 * 24 * 60 * 60 * 1000, TRIES = 6, LOOKS = 500;
const at = (path) => `${appHome()}/${path}`;

let parts = null;
async function data() {
  parts ??= JSON.parse((await readTextFile(at("mods/kchg-icons/faceparts.json"))) ?? "null");
  if (!parts) throw new Error("mods/kchg-icons/faceparts.json isn't there");
  return parts;
}

const empty = () => ({ rev: 0, epoch: Math.random().toString(36).slice(2, 10), faces: {}, gone: {} });
async function record() {
  const text = await readTextFile(at(REG));
  if (text === null) return { text, reg: empty() };
  try {
    const reg = JSON.parse(text);
    if (reg && typeof reg.faces === "object") { reg.gone ??= {}; return { text, reg }; }
  } catch (_) { }
  await writeTextFile(at(`${DIR}/faces-unreadable-${Date.now()}.json`), text, null);
  return { text, reg: empty() };
}
async function change(fn) {
  await mkdir(at(DIR), { recursive: true });
  for (let i = 1; ; i++) {
    const { text, reg } = await record(), out = fn(reg);
    if (!out.changed) return { ...out, reg };
    reg.rev++;
    for (const key of out.drawn ?? []) await drawn(reg.faces[key].parts);
    try { await writeTextFile(at(REG), JSON.stringify(reg), text); return { ...out, reg }; } catch (e) { if (i === TRIES) throw e; }
  }
}
const holder = (reg, sig, but) => Object.keys(reg.faces).find((k) => k !== but && reg.faces[k].sig === sig) ?? null;
function free(d, reg, seed, but = null) {
  for (let i = 0; i < LOOKS; i++) {
    const p = roll(d, `${seed}#${i}`), sig = sigOf(p);
    if (!holder(reg, sig, but)) return { parts: p, sig };
  }
  throw new Error("no face left that looks unlike the others");
}

const kinds = (d) => ["face", ...Object.keys(d.programs)];
const nameOf = (d, p, kind) => { const s = JSON.stringify(p), h = (x) => hashOf(x).toString(16).padStart(8, "0"); return `${h(s)}${h(`${s}.`)}-${kind}-v1-${d.look}.svg`; };
const there = new Set();
let looked = false;
async function put(dir, d, p, kind) {
  const path = `${dir}/${nameOf(d, p, kind)}`;
  if (!looked) { looked = true; for (const n of await readdir(at(DIR)).catch(() => [])) there.add(`${DIR}/${n}`); }
  if (there.has(path)) return path;
  await writeTextFile(at(path), faceSvg(d, p, kind), null).catch(async (e) => { if ((await readTextFile(at(path)).catch(() => null)) === null) throw e; });
  there.add(path);
  return path;
}
const every = (d) => kinds(d).flatMap((k) => (k === "face" ? [k] : [k, `${k}-mark`]));
const drawn = async (p) => { const d = await data(); for (const k of every(d)) await put(DIR, d, p, k); };
async function wipe(d, p) {
  for (const k of every(d)) { const path = `${DIR}/${nameOf(d, p, k)}`; there.delete(path); await unlink(at(path)).catch(() => {}); }
}
async function printed(reg) {
  const d = await data(), faces = {}, now = Date.now();
  for (const [key, f] of Object.entries(reg.faces)) {
    if (reg.gone[key] && now - reg.gone[key] > GRACE) continue;
    faces[key] = { ...Object.fromEntries(kinds(d).map((k) => [k, `${DIR}/${nameOf(d, f.parts, k)}`])), at: f.at };
  }
  return { rev: reg.rev, epoch: reg.epoch, faces };
}

const shown = new Map();
async function preview(p, kind) {
  const d = await data(), now = Date.now();
  if (!shown.size) {
    await mkdir(at(PREVIEWS), { recursive: true });
    for (const n of await readdir(at(PREVIEWS))) await unlink(at(`${PREVIEWS}/${n}`)).catch(() => {});
  }
  const path = await put(PREVIEWS, d, p, kind);
  shown.set(path, now);
  for (const [old, t] of shown) if (now - t > 600000) { shown.delete(old); there.delete(old); await unlink(at(old)).catch(() => {}); }
  return path;
}

const parsed = async (text) => { const p = check(await data(), JSON.parse(text)); if (!p) throw new Error("parts that can't be drawn"); return p; };

const WORDS = {
  async map() {
    const { reg } = await record();
    for (const [key, f] of Object.entries(reg.faces)) if (!reg.gone[key]) await drawn(f.parts);
    return printed(reg);
  },
  async assign(...keys) {
    const d = await data();
    const { reg } = await change((r) => {
      const born = keys.filter((k) => k !== OWNER && !r.faces[k]), back = keys.filter((k) => r.gone[k]);
      for (const k of born) r.faces[k] = { ...free(d, r, k), at: Date.now() };
      for (const k of back) delete r.gone[k];
      return { changed: Boolean(born.length || back.length), drawn: born };
    });
    return printed(reg);
  },
  async keep(text) {
    const { listed, machines } = JSON.parse(text), now = Date.now(), d = await data();
    const away = !machines.length || machines.some((m) => !m.ready) || !Object.keys(listed).length;
    const { reg, lost } = await change((r) => {
      const went = [];
      let changed = false;
      for (const k of Object.keys(r.faces)) {
        if (k === OWNER) continue;
        if (k in listed) { if (r.gone[k]) { delete r.gone[k]; changed = true; } } else if (away) continue;
        else if (!r.gone[k]) { r.gone[k] = now; changed = true; } else if (now - r.gone[k] > LIMIT) { went.push(r.faces[k].parts); delete r.faces[k]; delete r.gone[k]; changed = true; }
      }
      return { changed, lost: went };
    });
    for (const p of lost) await wipe(d, p);
    return printed(reg);
  },
  async parts() { return catalogue(await data()); },
  async options(key) { return (await record()).reg.faces[key]?.parts ?? null; },
  async preview(key, text, kind = "face") {
    const p = await parsed(text), sig = sigOf(p);
    return { path: await preview(p, kind), sig, takenBy: holder((await record()).reg, sig, key) };
  },
  async random(_key, kind = "face") {
    const { parts: p, sig } = free(await data(), (await record()).reg, `${Date.now()}${Math.random()}`);
    return { parts: p, path: await preview(p, kind), sig, takenBy: null };
  },
  async set(key, text) {
    const p = await parsed(text), sig = sigOf(p), d = await data();
    const { reg, takenBy, old } = await change((r) => {
      const who = holder(r, sig, key), before = r.faces[key];
      if (who) return { changed: false, takenBy: who };
      r.faces[key] = { parts: p, sig, at: before?.sig === sig ? before.at : Date.now() };
      return { changed: true, drawn: [key], old: before && JSON.stringify(before.parts) !== JSON.stringify(p) ? before.parts : null };
    });
    if (takenBy) return { takenBy };
    if (old) await wipe(d, old);
    return printed(reg);
  },
};

async function kchgAvatar(word, ...args) {
  try {
    const out = await WORDS[word](...args);
    return { code: word === "set" && out.takenBy ? 3 : 0, stdout: JSON.stringify(out), stderr: "" };
  } catch (e) { return { code: 1, stdout: "", stderr: String(e?.message ?? e) }; }
}

export { kchgAvatar };
