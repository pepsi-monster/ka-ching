// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "menu" (Apache License 2.0), changed.
import { openOverlay, agents, terminals, shared } from 'herdr';
import { agentKeyOf, pickerLayout } from './facelogic.js';
export { PICKER, faceKey, faceKind, tabFaceAgent } from './facelogic.js';

const agentKey = (a, all = agents(), terms = terminals()) => agentKeyOf(a, all, terms);

const OWNER_KEY = "owner";

function pickerSize(win = shared("kchg-heading.win")) { return pickerLayout(win); }
function chooseAvatar(key, { kind = null, name = null, where = null } = {}) {
  const { width, height, narrow } = pickerSize();
  openOverlay({ mod: "kchg-face", kind: "dialog", frame: "none", width, height,
    props: { key, kind: key === OWNER_KEY ? null : kind, name: name ?? (key === OWNER_KEY ? "You" : null), where, narrow } });
}

export { OWNER_KEY, agentKey, chooseAvatar, pickerSize };
