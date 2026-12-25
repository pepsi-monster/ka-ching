// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { image } from 'gpui-kit';
import { openOverlay, shared } from 'herdr';
import { facePathAt, pickerLayout } from './facelogic.js';
export { PICKER, kindAt } from './facelogic.js';

const MAP = "kchg-avatar.map";
const facePath = (key, kind, map = null, size = 0) => (facePathAt((map ?? shared(MAP))?.[key]?.[kind] ?? null, kind) );

function face(key, kind, size, map = null) {
  const p = facePath(key, kind, map, size);
  return p ? image(p).w(size).h(size).flex_none() : null;
}

const OWNER_KEY = "owner";
const ownerFace = (size) => face(OWNER_KEY, "face", size);

function pickerSize(win = shared("kchg-heading.win")) { return pickerLayout(win); }
function chooseAvatar(key, { kind = null, name = null, where = null } = {}) {
  const { width, height, narrow } = pickerSize();
  openOverlay({ mod: "kchg-face", kind: "dialog", frame: "none", width, height,
    props: { key, kind: null , name: name ?? ("You" ), where, narrow } });
}

export { OWNER_KEY, chooseAvatar, face, facePath, ownerFace, pickerSize };
