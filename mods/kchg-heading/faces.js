// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { FACE_SIZE, STACK_OVERLAP } from './marks.js';
import { div, image } from 'gpui-kit';
import { h_flex } from 'gpui-base';
import { panes, terminals, agents, shared, openOverlay } from 'herdr';
import { shellMark, ownMark, programIcon } from './program.js';
import { faceIndex, faceKind, agentKeyOf, faceKey, facePathAt, pickerLayout } from './facelogic.js';
export { PICKER, kindAt, tabFaceAgent } from './facelogic.js';

const agentKey = (a, all = agents(), terms = terminals()) => agentKeyOf(a, all, terms);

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

function paneMarks(t, tabId, size = FACE_SIZE.sm, lit = null, pick = null, ctx = null, max = STACK_TIGHT) {
  const c = ctx ?? lists(), all = c.agents, ps = c.index ? c.index.byTab.get(tabId) ?? [] : c.panes.filter((p) => p.tab === tabId);
  const marks = ps.map((p) => {
    const a = c.index ? c.index.byPane.get(p.pane) : all.find((x) => x.pane === p.pane);
    const f = a ? agentFace(a, size, c) : null;
    const fade = (el) => {
      const shown = lit && p.pane !== lit ? div().flex_none().opacity(0.4).child(el) : el;
      return pick ? div().id(`pm-${p.pane}`).flex_none().cursor_pointer().on_mouse_down("left", (_e, cx) => { cx.stop_propagation(); pick(p.pane); }).child(shown) : shown;
    };
    if (f) return { el: fade(f), agent: true };
    const prog = a?.program ?? p.program;
    if (!prog || prog.shell) return { el: fade(shellMark(size).flex_none()), agent: false };
    const icon = ownMark(prog, size) ?? programIcon(prog, size - 2, t.muted);
    return icon ? { el: fade(icon), agent: false } : null;
  }).filter(Boolean);
  return [...marks.filter((m) => m.agent), ...marks.filter((m) => !m.agent)].slice(0, max).map((m) => m.el);
}
const facePath = (key, kind, map = null, size = 0) => (kind ? facePathAt((map ?? shared(MAP))?.[key]?.[kind] ?? null, kind, size) : null);

function face(key, kind, size, map = null) {
  const p = facePath(key, kind, map, size);
  return p ? image(p).w(size).h(size).flex_none() : null;
}

const OWNER_KEY = "owner";

function pickerSize(win = shared("kchg-heading.win")) { return pickerLayout(win); }
function chooseAvatar(key, { kind = null, name = null, where = null } = {}) {
  const { width, height, narrow } = pickerSize();
  openOverlay({ mod: "kchg-face", kind: "dialog", frame: "none", width, height,
    props: { key, kind: key === OWNER_KEY ? null : kind, name: name ?? (key === OWNER_KEY ? "You" : null), where, narrow } });
}

const STACK_ROOMY = 8, STACK_TIGHT = 3;
const stackWidth = (n, size = FACE_SIZE.sm) => (n > 0 ? size + (size - STACK_OVERLAP) * (n - 1) : 0);
function markStack(els, size = FACE_SIZE.sm, max = STACK_TIGHT) {
  const all = els.filter(Boolean), shown = all.slice(0, max), more = all.length - shown.length;
  if (!shown.length) return null;
  const stack = div().relative().h(size).w(stackWidth(shown.length, size)).flex_none()
    .children(shown.map((m, i) => div().absolute().top(0).left((size - STACK_OVERLAP) * i).size(size).child(m)));
  return more > 0 ? h_flex().flex_none().gap(4).items_center().child(stack).child(div().text_size(11).child(`+${more}`)) : stack;
}

export { OWNER_KEY, STACK_ROOMY, STACK_TIGHT, agentFace, agentKey, chooseAvatar, face, faceIndex, faceKey, faceKind, faceMap, facePath, lists, markStack, paneMarks, pickerSize, stackWidth };
