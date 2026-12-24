// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { div, svg } from 'gpui-kit';
import { card } from './card.js';
import { v_flex, h_flex, Input } from 'gpui-base';
import { keycaps } from './keycap.js';
import { jumpBox } from './jump.js';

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

export { actionCard, actionRows };
