// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const CARD_RADIUS = 12;
const card = (el, t) => el.rounded(CARD_RADIUS).border(1).border_color(t.border).bg(t.popover).shadow_2xl();

export { CARD_RADIUS, card };
