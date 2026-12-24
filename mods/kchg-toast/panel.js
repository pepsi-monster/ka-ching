// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "toast" (Apache License 2.0), changed.
import { svg } from 'gpui-kit';
import { h_flex } from 'gpui-base';

const PANEL_SIZE = {
  button: 24,
  radius: 6,
};

function smallButton(t, id, label, onClick, { primary = false, disabled = false, icon = null } = {}) {
  const fill = disabled ? t.hover : primary ? t.accent : t.raised;
  return h_flex().id(id).h(PANEL_SIZE.button).px(8).gap(6).flex_none().items_center().rounded(PANEL_SIZE.radius)
    .bg(fill).text_size(12).text_color(disabled ? t.dim : primary ? t.background : t.foreground)
    .when(!disabled, (el) => el.cursor_pointer().hover((s) => (primary ? s.opacity(0.88) : s.bg(t.hover))).on_click((e, cx) => onClick?.(e, cx)))
    .when(Boolean(icon), (el) => el.child(svg(icon).size(12).flex_none()))
    .child(label);
}

export { PANEL_SIZE, smallButton };
