// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { image } from 'gpui-kit';
import { agents, terminals, panes, shared } from 'herdr';
import { faceKind, agentKeyOf, faceKey, faceIndex, facePathAt } from './facelogic.js';
export { kindAt, tabFaceAgent } from './facelogic.js';

const MAP = "kchg-avatar.map";

const faceMap = () => shared(MAP) ?? {};
const lists = () => {
  const c = { agents: agents(), terminals: terminals(), panes: panes(), faces: faceMap() };
  return { ...c, index: faceIndex(c.agents, c.terminals, c.panes) };
};

function agentFace(x, size, ctx = null) {
  if (!x) return null;
  const all = ctx?.agents ?? agents(), ag = x.tab ? x : all.find((a) => a.address === x.address);
  const terms = ctx?.terminals ?? terminals();
  const k = ag ? null : terms.find((y) => y.address === x.address);
  const kind = faceKind(x.status?.app ?? x.app ?? ag?.app ?? k?.status?.app, x.program ?? ag?.program ?? k?.program);
  if (!kind) return null;
  return face(ag ? agentKeyOf(ag, all, terms, ctx?.index ?? null) : faceKey.term(x.address), kind, size, ctx?.faces);
}
const facePath = (key, kind, map = null, size = 0) => (kind ? facePathAt((map ?? shared(MAP))?.[key]?.[kind] ?? null, kind, size) : null);

function face(key, kind, size, map = null) {
  const p = facePath(key, kind, map, size);
  return p ? image(p).w(size).h(size).flex_none() : null;
}

export { agentFace, face, faceIndex, faceKey, faceKind, faceMap, facePath, lists };
