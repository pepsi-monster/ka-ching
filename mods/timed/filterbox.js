// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { InputState } from 'gpui-base';
import { panelInput } from './panel.js';
import { keycaps } from './keycap.js';
import { jumpKeysInit, jumpBox } from './jump.js';
import { keynavBoxFocus, keynavBoxBlur, keynavGive } from './keynav.js';

function filterBox(t, state, { focused = false, keys = ["/"], underLine = false, onJump }) {
  const box = jumpBox(panelInput(t, state, { empty: !state.value(), focused, key: keycaps(t, keys) }), onJump);
  return underLine ? box.mt(8).mb(8) : box.mt(2).mb(6);
}

function filterInit(view, cx, placeholder, st = InputState.new({ placeholder })) {
  view.finder = st;
  view.findFocused = false;
  st.on("change", (_e, cx) => { toRow(view, 0); view.top = 0; view.follow = false; cx.notify(); });
  st.on("focus", (_e, cx) => { view.findFocused = true; keynavBoxFocus(view, cx); });
  st.on("blur", (_e, cx) => { view.findFocused = false; keynavBoxBlur(view, cx); });
  st.on("submit", (_e, cx) => {
    const row = filterWords(view) ? view.nav[view.cur] : null;
    if (row?.enter) row.enter(cx);
    else { filterLeave(view); toRow(view, 0); }
    cx.notify();
  });
  jumpKeysInit(cx);
}

const filterWords = (view) => view.finder.value().trim().toLowerCase();

function filterLit(view, keys) {
  if (!view.findFocused || !filterWords(view) || !keys.length) return null;
  return keys.includes(view.curKey) ? view.curKey : keys[Math.min(view.cur ?? 0, keys.length - 1)];
}

function filterLeave(view) {
  view.findFocused = false;
  view.keys.focus();
}

function toRow(view, i, key) {
  view.cur = i;
  view.curKey = key;
  view.keySeen = key !== undefined;
  view.follow = true;
}

function filterJump(view, where, cx) {
  const n = view.nav.length;
  if (!view.findFocused || !n) return;
  const i = where === "first" ? 0 : n - 1;
  toRow(view, i, view.nav[i].key);
  cx.notify();
}

function filterKey(view, e, cx) {
  const m = e.modifiers ?? {}, plain = !m.platform && !m.control && !m.alt, words = Boolean(view.finder.value());
  const took = () => { cx.stop_propagation(); cx.notify(); return true; };
  if (e.key === "escape" && words) { view.finder.set_value(""); toRow(view, 0); return took(); }
  if (view.findFocused) {
    if (e.key === "escape") { filterLeave(view); toRow(view, 0); return took(); }
    if ((e.key === "down" || e.key === "up") && plain) {
      const n = view.nav.length;
      if (n) { const i = ((view.cur ?? 0) + (e.key === "down" ? 1 : n - 1)) % n; toRow(view, i, view.nav[i].key); }
      return took();
    }
    return true;
  }
  if (e.key === "/" && plain) { keynavGive(view, view.finder); return took(); }
  return false;
}

export { filterBox, filterInit, filterJump, filterKey, filterLeave, filterLit, filterWords };
