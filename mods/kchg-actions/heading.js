// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { div } from 'gpui-kit';
import { h_flex } from 'gpui-base';

const SUB_H = 22;

function subHead(t, o) {
  return h_flex().h(SUB_H).flex_none().pl(o.indent ?? 12).pr(12).gap(6).items_center().children(o.lead ? [o.lead] : [])
    .child(div().min_w(0).truncate().text_size(11).font_weight(700).text_color(o.color ?? t.dim).child(o.name))
    .when(o.count !== undefined && o.count !== null && o.count !== "", (el) => el.child(div().flex_none().text_size(11).text_color(t.dim).child(String(o.count))));
}

export { SUB_H, subHead };
