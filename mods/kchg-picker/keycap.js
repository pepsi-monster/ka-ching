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

function keyHint(t, label, keys, color = t.dim) {
  return h_flex().gap(6).flex_none().items_center().text_size(12).text_color(color).child(label).child(keycaps(t, keys, "md"));
}

function keycapsOf(strokes) {
  if (!strokes) return [];
  const st = strokes.split(/\s+/)[0], parts = st.split("-");
  let k = parts.pop(); if (k === "") { k = "-"; parts.pop(); }
  const names = { ctrl: "⌃", alt: "⌥", shift: "⇧", cmd: "⌘" };
  return [...["ctrl", "alt", "shift", "cmd"].filter((m) => parts.includes(m)).map((m) => names[m]), k.length === 1 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1)];
}


function bestKeys(bindings) {
  const rank = (k) => (/(^|-)cmd-/.test(k) ? 0 : /-/.test(k) ? 1 : 2);
  return [...(bindings ?? [])].map((b) => (typeof b === "string" ? b : b?.keys)).filter(Boolean).sort((a, b) => rank(a) - rank(b))[0] ?? "";
}

export { SIZE, bestKeys, keyHint, keycap, keycaps, keycapsOf };
