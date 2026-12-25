// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { svg, div } from 'gpui-kit';
import { h_flex, Input } from 'gpui-base';

const PANEL_SIZE = {
  side: 12,
  markGap: 6,
  mark: 16,
  icon: 12,
  bar: 43,
  input: 28,
  button: 24,
  primary: 28,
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

function panelButton(t, id, o) {
  const on = o.enabled !== false, words = o.quiet ? t.foreground : t.background;
  return h_flex().h(PANEL_SIZE.bar).flex_none().px(PANEL_SIZE.side).gap(8).items_center().border_t(o.line === false ? 0 : 1).border_color(t.border)
    .child((o.tail ? h_flex().id(id).flex_1().min_w(0) : h_flex().id(id).w_full()).h(PANEL_SIZE.primary).gap(PANEL_SIZE.markGap).items_center().justify_center()
      .rounded(PANEL_SIZE.radius).bg(!on ? t.hover : o.quiet ? t.raised : t.accent).text_size(13).text_color(on ? words : t.dim)
      .when(on, (el) => el.cursor_pointer().on_click((e, cx) => o.onClick(e, cx)))
      .when(on && Boolean(o.quiet), (el) => el.hover((s) => s.bg(t.hover)))
      .when(Boolean(o.icon) && on, (el) => el.child(svg(o.icon).size(14).flex_none().text_color(words)))
      .child(div().min_w(0).truncate().child(o.label)))
    .when(Boolean(o.tail), (el) => el.child(o.tail));
}

function smallButton(t, id, label, onClick, { primary = false, disabled = false, icon = null } = {}) {
  const fill = disabled ? t.hover : primary ? t.accent : t.raised;
  return h_flex().id(id).h(PANEL_SIZE.button).px(8).gap(6).flex_none().items_center().rounded(PANEL_SIZE.radius)
    .bg(fill).text_size(12).text_color(disabled ? t.dim : primary ? t.background : t.foreground)
    .when(!disabled, (el) => el.cursor_pointer().hover((s) => (primary ? s.opacity(0.88) : s.bg(t.hover))).on_click((e, cx) => onClick?.(e, cx)))
    .when(Boolean(icon), (el) => el.child(svg(icon).size(12).flex_none()))
    .child(label);
}

export { PANEL_SIZE, panelButton, panelInput, smallButton };
