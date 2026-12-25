// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { div, image, svg } from 'gpui-kit';
import { fonts } from 'herdr';
import { ASK_GLYPHS } from './bigglyphs.js';
import { isFresh } from './fresh.js';

const PIXEL_STEP = 8;
const FACE_SIZE = { sm: 2 * PIXEL_STEP, md: 4 * PIXEL_STEP, lg: 6 * PIXEL_STEP};
const STACK_OVERLAP = 2;

function statusColor(t, status, fallback) {
  return t.blocked ?? fallback;
}

const SHADOW_A = 0.4;
const PX_SHADOW = "#05060a", PX_LIT = "#ffffff", PX_DARK = "#000000";
const ANIM_MS = 200;
const frameAt = (ms, n) => Math.floor(Date.now() / ms) % n;

const FONT = "KchgMarks3";
const FONTS = { dot: FONT };
const ASCII = (i) => String.fromCodePoint(0x21 + i);
const GLYPH = {
  dot: { body: ASCII(61), lit: ASCII(62), shade: ASCII(63), shadow: ASCII(64), glint: (st, strong) => ASCII(65 + 2 * st + (strong ? 0 : 1)) },
};
const FONT_ON = new Set([FONT]);
const BIG_FONT_ON = new Set(["KchgSnake2", "KchgCoin4", "KchgAlert4", "KchgAsk1"]);
let fontsSeen = null, fontsAt = 0;
const loadedFonts = () => {
  const now = Date.now();
  if (!fontsSeen || now - fontsAt > 1000) { fontsSeen = new Set(fonts() ?? []); fontsAt = now; }
  return fontsSeen;
};
const hasBigFont = (name) => { try { return BIG_FONT_ON.has(name) && loadedFonts().has(name); } catch { return false; } };
const hasFont = (name) => { try { return FONT_ON.has(name) && loadedFonts().has(name); } catch { return false; } };
const glyphs = (size, family) => (col, a) => div().absolute().top(0).left(0).size(size).font_family(family).font_weight(400)
  .text_size(size).line_height(`${size}px`).text_color(col).opacity(a);

const DOT_COLORS = { working: "#f2c14e", blocked: "#e5534b", done: "#3fae6a" };
const BLINK = [1, 1, 1, 0.55, 0.3, 0.3, 0.3, 0.55];
const GLINT_STEPS = 4;
const GLINT_BEATS = 3 * 8;
const GLINT = "#d8ffd8";
function glinting(dot, size) {
  if (hasFont(FONTS.dot)) {
    const text = glyphs(size, FONTS.dot);
    const strong = Array.from({ length: GLINT_BEATS }, (_, i) => (i < GLINT_STEPS ? GLYPH.dot.glint(i, true) : " "));
    const soft = Array.from({ length: GLINT_BEATS }, (_, i) => (i < GLINT_STEPS ? GLYPH.dot.glint(i, false) : " "));
    return dot.child(text(GLINT, 0.5).frames(strong, ANIM_MS)).child(text(GLINT, 0.22).frames(soft, ANIM_MS));
  }
  const st = frameAt(ANIM_MS, GLINT_BEATS);
  if (st >= GLINT_STEPS) return dot;
  const layer = (k, a) => svg(`mods/kchg-icons/px/status-dot2-glint${st}-${k}.svg`).absolute().top(0).left(0).size(size).text_color(GLINT).opacity(a);
  return dot.child(layer("strong", 0.5)).child(layer("soft", 0.22));
}
const ALERT = [1, 0.2, 1, 0.2, 1, 1, 1, 1];
function alerting(col, size, layer) {
  const box = () => div().relative().size(size).flex_none();
  if (hasFont(FONTS.dot)) {
    const text = glyphs(size, FONTS.dot), on = (ch) => ALERT.map((v) => (v === 1 ? ch : " "));
    const lay = (col, a, ch) => text(col, a).frames(on(ch), ANIM_MS);
    return box().child(layer("shadow", PX_SHADOW, SHADOW_A * 0.35)).child(layer("body", col, 0.2))
      .child(lay(PX_SHADOW, SHADOW_A, GLYPH.dot.shadow)).child(lay(col, 1, GLYPH.dot.body))
      .child(lay(PX_LIT, 0.45, GLYPH.dot.lit)).child(lay(PX_DARK, 0.35, GLYPH.dot.shade));
  }
  return box().opacity(ALERT[frameAt(ANIM_MS, ALERT.length)])
    .children([["shadow", PX_SHADOW, SHADOW_A], ["body", col, 1], ["lit", PX_LIT, 0.45], ["shade", PX_DARK, 0.35]].map(([k, c, a]) => layer(k, c, a)));
}
function statusLight(status, scale = 1, since = null) {
  const col = DOT_COLORS[status], size = 8 * scale;
  if (!col) return null;
  const layer = (k, c, a) => svg(`mods/kchg-icons/px/status-dot2-${k}.svg`).absolute().top(0).left(0).size(size).text_color(c).opacity(a);
  const dot = div().relative().size(size).flex_none()
    .children([["shadow", PX_SHADOW, SHADOW_A], ["body", col, 1], ["lit", PX_LIT, 0.45], ["shade", PX_DARK, 0.35]].map(([k, c, a]) => layer(k, c, a)));
  if (status === "done") return isFresh(since) ? glinting(dot, size) : dot;
  if (status === "blocked") return alerting(col, size, layer);
  if (status !== "working") return dot;
  if (hasFont(FONTS.dot)) {
    const text = glyphs(size, FONTS.dot), on = (ch, min) => BLINK.map((v) => (v >= min ? ch : " "));
    return div().relative().size(size).flex_none().child(layer("shadow", PX_SHADOW, SHADOW_A * 0.7)).child(layer("body", col, 0.3))
      .child(text(col, 0.55).frames(on(GLYPH.dot.body, 0.55), ANIM_MS)).child(text(col, 1).frames(on(GLYPH.dot.body, 1), ANIM_MS))
      .child(text(PX_LIT, 0.45).frames(on(GLYPH.dot.lit, 1), ANIM_MS)).child(text(PX_DARK, 0.35).frames(on(GLYPH.dot.shade, 1), ANIM_MS));
  }
  return dot.opacity(BLINK[frameAt(ANIM_MS, BLINK.length)]);
}

const BIG_PX = 28;
const BIG_COL = 28;

function askSprite() {
  if (hasBigFont(ASK_GLYPHS.family)) {
    const text = glyphs(BIG_PX, ASK_GLYPHS.family);
    return div().relative().size(BIG_PX).flex_none()
      .children(ASK_GLYPHS.layers.map((l) => text(l.color, l.alpha).frames(l.frames, ANIM_MS)));
  }
  return image(`mods/kchg-icons/px/kc1-ask-${frameAt(ANIM_MS, 8)}.svg`).w(BIG_PX).h(BIG_PX).flex_none();
}

export { ANIM_MS, BIG_COL, BIG_PX, DOT_COLORS, FACE_SIZE, PIXEL_STEP, STACK_OVERLAP, askSprite, statusColor, statusLight };
