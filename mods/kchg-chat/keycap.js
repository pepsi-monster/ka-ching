// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { div } from 'gpui-kit';
import { h_flex } from 'gpui-base';

const SIZE = { sm: { h: 18, r: 4, text: 11, px: 4 }, md: { h: 20, r: 4, text: 11, px: 4 }, lg: { h: 34, r: 8, text: 14, px: 8 } };

function keycap(t, k, size = "sm") {
  const s = SIZE[size] ?? SIZE.sm, lg = size === "lg";
  return div().flex().flex_none().min_w(s.h).h(s.h).px(s.px).items_center().justify_center().rounded(s.r).border(1)
    .text_size(s.text).text_color(lg ? t.foreground : t.muted)
    .when(k === "", (el) => el.border_dashed().border_color(t.border))
    .when(k !== "", (el) => el.border_color(t.border).when(lg, (e) => e.bg(t.hover)))
    .child(k);
}

function keycaps(t, keys, size = "sm") {
  return h_flex().gap(size === "lg" ? 6 : 2).flex_none().children((keys ?? []).map((k) => keycap(t, k, size)));
}

export { SIZE, keycap, keycaps };
