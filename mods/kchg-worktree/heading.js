// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "worktree" (Apache License 2.0), changed.
import { div } from 'gpui-kit';
import { h_flex } from 'gpui-base';

const NOTE_H = 22;
function note(t, text, { indent = 14, h = NOTE_H, wrap = false } = {}) {
  const words = String(text ?? "").replace(/\.$/, "");
  return wrap
    ? div().flex_none().pl(indent).pr(12).py(4).text_size(12).line_height("16px").text_color(t.dim).child(words)
    : h_flex().h(h).flex_none().pl(indent).pr(12).items_center().text_size(12).text_color(t.dim).child(div().min_w(0).truncate().child(words));
}

export { NOTE_H, note };
