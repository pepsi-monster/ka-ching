// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "machine-add" (Apache License 2.0), changed.
import { h_flex } from 'gpui-base';

const CARD_RADIUS = 12;
const card = (el, t) => el.rounded(CARD_RADIUS).border(1).border_color(t.border).bg(t.popover).shadow_2xl();
const cardFoot = (t) => h_flex().h(40).flex_none().px(16).gap(12).items_center().border_t(1).border_color(t.border)
  .rounded_b(CARD_RADIUS - 1).text_size(12).text_color(t.muted);

export { CARD_RADIUS, card, cardFoot };
