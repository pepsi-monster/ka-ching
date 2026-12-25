// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "worktree" (Apache License 2.0), changed.
import { div, svg } from 'gpui-kit';
import { cardFoot, card } from './card.js';
import { h_flex, Input, v_flex } from 'gpui-base';
import { shared } from 'herdr';
import { keyHint } from './keycap.js';
import { iconButton } from './button.js';
import { stop } from './focus.js';

const BOX_H = 32, HEAD_H = 44, FOOT_H = 56, PAD = 16;
const red = (t) => t.blocked ?? t.ansi1;

function dialogFrame(t, { id = "dialog", onEscape, onSubmit } = {}) {
  return card(v_flex().id(id).relative().w_full(), t)
    .text_size(13).line_height("18px").text_color(t.foreground)
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .on_key_down((e, cx) => {
      const m = e.modifiers ?? {};
      if (e.key === "escape" && onEscape) { cx.stop_propagation(); onEscape(cx); }
      else if (e.key === "enter" && m.platform && onSubmit) { cx.stop_propagation(); onSubmit(cx); }
    });
}

function dialogHead(t, view, { mark, title, onClose, tail }) {
  const icon = svg(mark).size(14).flex_none().text_color(t.muted) ;
  return h_flex().h(HEAD_H).flex_none().pl(PAD).pr(10).gap(8).items_center()
    .when(Boolean(icon), (el) => el.child(icon))
    .child(div().flex_1().min_w(0).truncate().text_size(14).font_weight(600).text_color(t.foreground).child(title))
    .when(Boolean(tail?.length), (el) => el.children(tail))
    .when(Boolean(onClose), (el) => el.child(tabStop(t, view, "dialog-close", iconButton(t, "dialog-close", "mods/kchg-icons/x.svg", "Close (esc)", (_e, cx) => onClose(cx), { size: "md" }), 4)));
}

const dialogBody = () => v_flex().px(PAD).pb(PAD).gap(10);
const dialogText = (t, text) => div().px(PAD).pb(12).line_height("18px").text_color(t.muted).child(text);

function boxFrame(t, el) {
  return el.min_h(BOX_H).px(12).rounded(8).border(1).border_color(t.border).bg(t.input);
}

function textBox(t, input, { id, lead, h = BOX_H, grow = true, next, prev } = {}) {
  return boxFrame(t, h_flex().when(Boolean(id), (el) => el.id(id)).h(h).gap(8).items_center().when(grow, (el) => el.w_full()))
    .when(Boolean(next || prev), (el) => el.on_key_down((e, cx) => {
      const m = e.modifiers ?? {};
      if (e.key !== "tab" || m.platform || m.alt || m.control) return;
      const to = m.shift ? prev : next;
      if (!to) return;
      cx.stop_propagation();
      to.focus();
      cx.notify();
    }))
    .when(Boolean(lead), (el) => el.child(div().flex_none().text_color(t.dim).child(lead)))
    .child(Input.new(input).flex_1().min_w(0).h_full().text_size(13).text_color(t.foreground));
}

const dialogError = (t, text) => div().px(PAD).pb(10).text_size(13).line_height("18px").text_color(red(t)).child(text);

function dialogFoot(t, { hint, left, buttons = [] }) {
  const win = shared("kchg-heading.win"), roomy = !(win && win < 520);
  return cardFoot(t).h(FOOT_H).px(PAD).gap(8)
    .when(Boolean(hint) && roomy, (el) => el.child(div().min_w(0).flex_shrink(1).overflow_hidden()
      .child(keyHint(t, hint[1].replace(/^to /, "").replace(/^./, (c) => c.toUpperCase()), hint[0]))))
    .when(Boolean(left), (el) => el.child(left))
    .child(div().flex_1())
    .children(buttons);
}

const luminance = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const on = (t, fill) => (contrast(fill, "#ffffff") >= contrast(fill, t.background ?? "#000000") ? "#ffffff" : t.background ?? "#000000");

function dialogButton(t, view, { id, label, kind = "secondary", enabled = true, onClick }) {
  const fill = kind === "primary" ? t.accent : kind === "danger" ? red(t) : null;
  const el = h_flex().id(id).h(BOX_H).px(12).flex_none().items_center().rounded(8).border(1).text_size(13).font_weight(500)
    .role("button").accessibility_label(label)
    .when(Boolean(fill) && enabled, (b) => b.bg(fill).border_color(fill).text_color(on(t, fill)))
    .when(Boolean(fill) && !enabled, (b) => b.bg(t.hover).border_color(t.hover).text_color(t.dim))
    .when(!fill, (b) => b.bg(t.raised ?? t.input).border_color(t.input ?? t.border).text_color(kind === "danger-quiet" ? red(t) : t.foreground))
    .when(enabled, (b) => b.cursor_pointer().hover((s) => s.opacity(0.88)).on_click((e, cx) => onClick?.(e, cx)))
    .child(label);
  return tabStop(t, view, id, el, 8);
}

const tabStop = (t, view, id, el, radius) => (view?.fs ? stop(view, t, id, el, radius) : el);

export { BOX_H, FOOT_H, HEAD_H, PAD, boxFrame, dialogBody, dialogButton, dialogError, dialogFoot, dialogFrame, dialogHead, dialogText, textBox };
