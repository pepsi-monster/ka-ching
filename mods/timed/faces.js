// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { image } from 'gpui-kit';
import { shared, agents, terminals } from 'herdr';
import { agentKeyOf, facePathAt } from './facelogic.js';
export { faceIndex, faceKey, faceKind, kindAt, tabFaceAgent } from './facelogic.js';

const agentKey = (a, all = agents(), terms = terminals()) => agentKeyOf(a, all, terms);

const MAP = "kchg-avatar.map";

const faceMap = () => shared(MAP) ?? {};
const facePath = (key, kind, map = null, size = 0) => (kind ? facePathAt((map ?? shared(MAP))?.[key]?.[kind] ?? null, kind, size) : null);

function face(key, kind, size, map = null) {
  const p = facePath(key, kind, map, size);
  return p ? image(p).w(size).h(size).flex_none() : null;
}

export { agentKey, face, faceMap, facePath };
