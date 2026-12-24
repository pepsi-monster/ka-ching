// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "menu" (Apache License 2.0), changed.
import { div, svg } from 'gpui-kit';
import { h_flex } from 'gpui-base';
import { keycaps } from './keycap.js';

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

export { actionRows };
