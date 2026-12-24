// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { image } from 'gpui-kit';
import { shared, spaces, agents, terminals, setShared } from 'herdr';
import { facePathAt } from './facelogic.js';
export { kindAt } from './facelogic.js';
import { kchgAvatar } from './avatartool.js';

const MAP = "kchg-avatar.map";

const faceSince = (key) => shared(MAP)?.[key]?.at ?? null;
const facePath = (key, kind, map = null, size = 0) => (kind ? facePathAt((map ?? shared(MAP))?.[key]?.[kind] ?? null, kind, size) : null);

function face(key, kind, size, map = null) {
  const p = facePath(key, kind, map, size);
  return p ? image(p).w(size).h(size).flex_none() : null;
}

const REV = "kchg-avatar.rev", EPOCH = "kchg-avatar.epoch";
function takeMap(out) {
  if (!out || typeof out.faces !== "object" || typeof out.rev !== "number") return false;
  const held = shared(REV) ?? 0, epoch = shared(EPOCH) ?? null;
  const fresh = (out.epoch ?? null) !== epoch;
  if (!fresh && out.rev < held) return false;
  if (!fresh && out.rev === held && JSON.stringify(shared(MAP) ?? null) === JSON.stringify(out.faces)) return false;
  if (fresh) setShared(EPOCH, out.epoch ?? null);
  if (out.rev !== held) setShared(REV, out.rev);
  setShared(MAP, out.faces);
  return true;
}

const OWNER_KEY = "owner";
async function avatarTool(...args) {
  const r = await kchgAvatar(...args);
  let out = null;
  try { out = JSON.parse(r.stdout ?? ""); } catch { out = null; }
  if (r.code === 0) return out;
  return { ...(out ?? {}), error: (r.stderr ?? "").trim() || `kchg-avatar exited ${r.code}`, code: r.code };
}
async function setFace(key, parts) {
  const r = await avatarTool("set", key, JSON.stringify(parts));
  if (r && !r.error) takeMap(r);
  return r;
}
function faceHolder(key) {
  if (key === OWNER_KEY) return "you";
  const tabs = spaces().flatMap((s) => s.tabs ?? []), ags = agents(), terms = terminals();
  const tabTitle = (id) => {
    const tab = tabs.find((c) => c.id === id);
    if (!tab) return null;
    const ag = ags.find((a) => a.tab === id);
    return tab.named ? tab.name : ag?.title || ag?.program?.name || tab.name || null;
  };
  if (key?.startsWith("tab:")) return tabTitle(key.slice(4)) ?? "an earlier session";
  if (key?.startsWith("term:")) {
    const address = key.slice(5), k = terms.find((x) => x.address === address);
    if (!k || k.state !== "live") return "an earlier session";
    const tabOf = (a) => ags.find((x) => x.address === a)?.tab;
    const tab = tabOf(address) ?? (k.parent ? tabOf(k.parent) : null);
    return (tab && tabTitle(tab)) || k.name || k.title || address;
  }
  return "an earlier session";
}

export { OWNER_KEY, avatarTool, face, faceHolder, facePath, faceSince, setFace, takeMap };
