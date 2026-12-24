// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "menu" (Apache License 2.0), changed.
const CARD_RADIUS = 12;
const card = (el, t) => el.rounded(CARD_RADIUS).border(1).border_color(t.border).bg(t.popover).shadow_2xl();

export { CARD_RADIUS, card };
