// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { div, svg } from 'gpui-kit';
import { card } from './card.js';
import { InputState, v_flex, ScrollHandle, h_flex, Input } from 'gpui-base';
import { keycaps } from './keycap.js';
import { keynavBoxFocus, keynavBoxBlur, keynavGive } from './keynav.js';
import { jumpKeysInit, jumpTo, jumpBox } from './jump.js';

function filterActions(list, q) {
  const s = String(q ?? "").trim().toLowerCase();
  return s ? list.filter((a) => `${a.label} ${a.detail ?? a.hint ?? ""} ${a.section ?? ""}`.toLowerCase().includes(s)) : list;
}

function stepActions(e, sel, n) {
  const j = jumpTo(e, n);
  if (j >= 0) return j;
  const k = e.modifiers ?? {};
  if ((e.key !== "down" && e.key !== "up") || k.platform || k.control || k.alt) return -1;
  const m = Math.max(1, n);
  return (sel + (e.key === "down" ? 1 : m - 1)) % m;
}

function actionChild(list, i) {
  let rules = 0;
  for (let k = 1; k <= i && k < list.length; k++) if (list[k].section !== list[k - 1].section) rules++;
  return i + rules;
}
const actionScroll = () => ScrollHandle.new();
function actionReveal(handle, list, i) {
  if (!handle || !(i >= 0) || i >= list.length) return;
  try { handle.scroll_to_item(actionChild(list, i)); } catch (_e) { }
}

function actionRows(t, list, sel, { onHover, onPick, empty = "No matching actions" } = {}) {
  const red = t.blocked ?? t.ansi1, rows = [];
  list.forEach((a, i) => {
    if (i > 0 && a.section !== list[i - 1].section) rows.push(div().h(1).mx(4).my(4).bg(t.border));
    const on = i === sel;
    rows.push(h_flex().id(`act:${a.id}`).h(30).flex_none().px(8).gap(8).rounded(6).items_center().cursor_pointer()
      .when(on, (el) => el.bg(t.selected))
      .on_hover((over, cx) => { if (over && !on) onHover?.(i, cx); })
      .on_click((_e, cx) => onPick?.(a, cx))
      .child(a.lead ?? (a.icon ? svg(a.icon).size(14).flex_none().text_color(a.danger ? red : a.iconColor ?? (on ? t.foreground : t.muted)) : div().w(14).flex_none()))
      .child(div().min_w(0).truncate().text_size(13).text_color(a.danger ? red : t.foreground).child(a.label))
      .child(div().flex_1().min_w(0).truncate().text_size(11).text_color(t.dim).child(a.detail ?? a.hint ?? ""))
      .child(keycaps(t, a.keys ?? []))
      .when(Boolean(a.on), (el) => el.child(svg("mods/kchg-icons/check.svg").size(12).flex_none().text_color(t.accent))));
  });
  if (!list.length) rows.push(div().py(12).text_center().text_size(12).text_color(t.dim).child(empty));
  return rows;
}

function actionCard(t, { id = "action-panel", head, body, search, place, onJump }) {
  const card$1 = card(v_flex().id(id).absolute(), t)
    .text_size(13).line_height("18px")
    .on_scroll_wheel((_e, cx) => cx.stop_propagation())
    .when(Boolean(head), (el) => el.child(head).child(div().h(1).flex_none().bg(t.border)))
    .child(body)
    .when(Boolean(search), (el) => el.child(h_flex().flex_none().h(36).px(12).items_center().border_t(1).border_color(t.border)
      .when(Boolean(onJump), (box) => jumpBox(box, onJump))
      .child(Input.new(search).flex_1().h_full().text_size(13).text_color(t.foreground))));
  return place ? place(card$1) : card$1.left(8).right(8).bottom(44);
}

function actionMenuInit(view, listFn, cx) {
  view.actions = null;
  view.menuActions = listFn;
  view.aSearch = InputState.new({ placeholder: "Search for actions…" });
  view.aScroll = actionScroll();
  if (cx) jumpKeysInit(cx);
  const shownList = () => filterActions(view.menuActions(), view.aSearch.value());
  view.aSearch.on("change", (_e, cx) => { if (view.actions) { view.actions.sel = 0; actionReveal(view.aScroll, shownList(), 0); cx.notify(); } });
  view.aSearch.on("focus", (_e, cx) => keynavBoxFocus(view, cx));
  view.aSearch.on("blur", (_e, cx) => {
    keynavBoxBlur(view, cx);
    cx.timer.after(150, (cx) => { if (view.actions && !view.keys?.is_focused?.()) { view.actions = null; cx.notify(); } });
  });
  view.aSearch.on("submit", (_e, cx) => {
    const a = view.actions && filterActions(view.menuActions(), view.aSearch.value())[view.actions.sel];
    if (a) { closeActionMenu(view); a.run?.(cx); }
    cx.notify();
  });
}

function closeActionMenu(view) { view.actions = null; view.keys?.focus?.(); }

function toggleActionMenu(view) {
  if (view.actions) return closeActionMenu(view);
  if (!view.menuActions().length) return;
  view.actions = { sel: 0 };
  view.aSearch.set_value?.("");
  actionReveal(view.aScroll, view.menuActions(), 0);
  keynavGive(view, view.aSearch);
}

function actionMenuJump(view, where, cx) {
  if (!view.actions) return;
  const list = filterActions(view.menuActions(), view.aSearch.value());
  if (!list.length) return;
  view.actions.sel = where === "first" ? 0 : list.length - 1;
  actionReveal(view.aScroll, list, view.actions.sel);
  cx.notify();
}

function actionMenuKey(view, e, cx) {
  const m = e.modifiers ?? {};
  if (e.key === "k" && m.platform && !m.shift && !m.alt && !m.control) { toggleActionMenu(view); cx.stop_propagation(); cx.notify(); return true; }
  if (!view.actions) return false;
  if (e.key === "escape") { closeActionMenu(view); cx.stop_propagation(); cx.notify(); return true; }
  const list = filterActions(view.menuActions(), view.aSearch.value());
  const to = stepActions(e, view.actions.sel, list.length);
  if (to >= 0) { view.actions.sel = to; actionReveal(view.aScroll, list, to); cx.stop_propagation(); cx.notify(); }
  return true;
}

function drawActionMenu(t, view, title, empty = "Nothing to do here", place) {
  const all = view.menuActions(), list = filterActions(all, view.aSearch.value());
  if (typeof title === "function") title = title();
  const sel = Math.min(view.actions?.sel ?? 0, Math.max(0, list.length - 1));
  return actionCard(t, {
    head: title ? div().px(12).pt(8).pb(8).text_size(12).text_color(t.dim).truncate().child(title) : null,
    body: v_flex().id("acts").flex_none().max_h(300).overflow_y_scroll().when(Boolean(view.aScroll), (el) => el.track_scroll(view.aScroll)).p(4).children(actionRows(t, list, sel, {
      empty: all.length ? "No matching actions" : empty,
      onHover: (i, cx) => { if (view.actions) { view.actions.sel = i; cx.notify(); } },
      onPick: (a, cx) => { closeActionMenu(view); a.run?.(cx); cx.notify(); },
    })),
    search: view.aSearch,
    place,
    onJump: (where, cx) => actionMenuJump(view, where, cx),
  });
}

export { actionCard, actionChild, actionMenuInit, actionMenuJump, actionMenuKey, actionReveal, actionRows, actionScroll, closeActionMenu, drawActionMenu, filterActions, stepActions, toggleActionMenu };
