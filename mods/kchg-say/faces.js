// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { image } from 'gpui-kit';
import { shared } from 'herdr';
import { facePathAt } from './facelogic.js';
export { faceKey, faceKind, kindAt } from './facelogic.js';

const MAP = "kchg-avatar.map";
const facePath = (key, kind, map = null, size = 0) => (kind ? facePathAt((map ?? shared(MAP))?.[key]?.[kind] ?? null, kind, size) : null);

function face(key, kind, size, map = null) {
  const p = facePath(key, kind, map, size);
  return p ? image(p).w(size).h(size).flex_none() : null;
}

export { face, facePath };
