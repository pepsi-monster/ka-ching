// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { panelInput } from './panel.js';
import { keycaps } from './keycap.js';
import { jumpBox } from './jump.js';

function filterBox(t, state, { focused = false, keys = ["/"], underLine = false, onJump }) {
  const box = jumpBox(panelInput(t, state, { empty: !state.value(), focused, key: keycaps(t, keys) }), onJump);
  return underLine ? box.mt(8).mb(8) : box.mt(2).mb(6);
}

export { filterBox };
