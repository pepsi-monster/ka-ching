// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { FACE_SIZE, STACK_OVERLAP } from './marks.js';
import { image, div } from 'gpui-kit';
import { h_flex } from 'gpui-base';
import { agents, terminals, shared } from 'herdr';
import { faceKind, agentKeyOf, faceKey, facePathAt } from './facelogic.js';
export { kindAt, tabFaceAgent } from './facelogic.js';

const MAP = "kchg-avatar.map";

const faceMap = () => shared(MAP) ?? {};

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

const OWNER_KEY = "owner";
const ownerFace = (size) => face(OWNER_KEY, "face", size);

const STACK_ROOMY = 8, STACK_TIGHT = 3;
const stackWidth = (n, size = FACE_SIZE.sm) => (n > 0 ? size + (size - STACK_OVERLAP) * (n - 1) : 0);
function markStack(els, size = FACE_SIZE.sm, max = STACK_TIGHT) {
  const all = els.filter(Boolean), shown = all.slice(0, max), more = all.length - shown.length;
  if (!shown.length) return null;
  const stack = div().relative().h(size).w(stackWidth(shown.length, size)).flex_none()
    .children(shown.map((m, i) => div().absolute().top(0).left((size - STACK_OVERLAP) * i).size(size).child(m)));
  return more > 0 ? h_flex().flex_none().gap(4).items_center().child(stack).child(div().text_size(11).child(`+${more}`)) : stack;
}

export { OWNER_KEY, STACK_ROOMY, STACK_TIGHT, agentFace, face, faceKey, faceKind, faceMap, facePath, markStack, ownerFace, stackWidth };
