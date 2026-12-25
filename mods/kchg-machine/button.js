// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "machine-add" (Apache License 2.0), changed.
import { div, svg } from 'gpui-kit';

const SIZE = { sm: [18, 12], md: [22, 14], lg: [26, 14], bar: [24, 14] };

function iconButton(t, id, icon, tip, fn, { size = "sm", on = false, color, fill } = {}) {
  const [box, glyph] = SIZE[size] ?? SIZE.sm;
  if (fill) {
    const ready = fill.ready !== false;
    return div().id(id).size(box).flex_none().flex().items_center().justify_center().rounded(6)
      .bg(ready ? t.accent : t.hover).text_color(ready ? t.background : t.dim)
      .when(ready, (el) => el.cursor_pointer().hover((s) => s.opacity(0.88)).on_click(fn))
      .when(Boolean(tip), (el) => el.tooltip(tip))
      .child(svg(icon).size(glyph));
  }
  return div().id(id).size(box).flex_none().flex().items_center().justify_center().rounded(6).cursor_pointer()
    .text_color(on ? t.foreground : color ?? t.dim).hover((s) => s.bg(t.hover).text_color(t.foreground))
    .when(Boolean(tip), (el) => el.tooltip(tip)).on_click(fn)
    .child(svg(icon).size(glyph));
}

export { iconButton };
