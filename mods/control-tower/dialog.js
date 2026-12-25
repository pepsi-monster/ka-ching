// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { svg, div } from 'gpui-kit';
import { h_flex } from 'gpui-base';
import { iconButton } from './button.js';
import { stop } from './focus.js';

const HEAD_H = 44, PAD = 16;

function dialogHead(t, view, { mark, title, onClose, tail }) {
  const icon = typeof mark === "string" ? svg(mark).size(14).flex_none().text_color(t.muted) : mark ?? null;
  return h_flex().h(HEAD_H).flex_none().pl(PAD).pr(10).gap(8).items_center()
    .when(Boolean(icon), (el) => el.child(icon))
    .child(div().flex_1().min_w(0).truncate().text_size(14).font_weight(600).text_color(t.foreground).child(title))
    .when(Boolean(tail?.length), (el) => el.children(tail))
    .when(Boolean(onClose), (el) => el.child(tabStop(t, view, "dialog-close", iconButton(t, "dialog-close", "mods/kchg-icons/x.svg", "Close (esc)", (_e, cx) => onClose(cx), { size: "md" }), 4)));
}

const tabStop = (t, view, id, el, radius) => (view?.fs ? stop(view, t, id, el, radius) : el);

export { HEAD_H, PAD, dialogHead };
