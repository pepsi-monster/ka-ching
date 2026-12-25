// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { svg, div } from 'gpui-kit';
import { h_flex, Input } from 'gpui-base';

const PANEL_SIZE = {
  side: 12,
  markGap: 6,
  mark: 16,
  icon: 12,
  line: 28,
  bar: 43,
  input: 28,
  button: 24,
  radius: 6,
};

function panelInput(t, state, o = {}) {
  const pad = 8, inset = pad + 1;
  return (o.grow ? div().relative().flex_1().min_w(0) : div().relative().flex_none()).mx(o.mx ?? PANEL_SIZE.side)
    .child(Input.new(state).h(PANEL_SIZE.input).px(pad).rounded(PANEL_SIZE.radius).border(1).border_color(t.border).bg(t.background)
      .text_size(12).text_color(t.foreground))
    .when(Boolean(o.empty && o.placeholder), (el) => el.child(div().absolute().left(inset).top(0).h(PANEL_SIZE.input).flex()
      .items_center().text_size(12).text_color(t.dim).child(o.placeholder)))
    .when(Boolean(o.empty && !o.focused && o.key), (el) => el.child(div().absolute().right(6).top(0).h(PANEL_SIZE.input).flex()
      .items_center().child(o.key)));
}

function smallButton(t, id, label, onClick, { primary = false, disabled = false, icon = null } = {}) {
  const fill = disabled ? t.hover : primary ? t.accent : t.raised;
  return h_flex().id(id).h(PANEL_SIZE.button).px(8).gap(6).flex_none().items_center().rounded(PANEL_SIZE.radius)
    .bg(fill).text_size(12).text_color(disabled ? t.dim : primary ? t.background : t.foreground)
    .when(!disabled, (el) => el.cursor_pointer().hover((s) => (primary ? s.opacity(0.88) : s.bg(t.hover))).on_click((e, cx) => onClick?.(e, cx)))
    .when(Boolean(icon), (el) => el.child(svg(icon).size(12).flex_none()))
    .child(label);
}

function jumpPill(t, id, label, onClick) {
  return h_flex().id(id).h(PANEL_SIZE.button).px(10).gap(4).items_center().justify_center().rounded_full().cursor_pointer()
    .bg(t.raised).text_size(12).text_color(t.foreground).hover((s) => s.bg(t.hover))
    .on_click((e, cx) => onClick?.(e, cx)).child(label);
}

export { PANEL_SIZE, jumpPill, panelInput, smallButton };
