// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { div, image } from 'gpui-kit';
import { fonts } from 'herdr';
import { BIG_GLYPHS } from './bigglyphs.js';
import { isFresh } from './fresh.js';

const PIXEL_STEP = 8;
const FACE_SIZE = { sm: 2 * PIXEL_STEP, md: 4 * PIXEL_STEP};
const STACK_OVERLAP = 2;

function statusColor(t, status, fallback) {
  if (status === "done") return t.ansi2 ?? t.done ?? t.accent;
  if (status === "blocked") return t.blocked ?? fallback;
  if (status === "working") return t.working ?? fallback;
  return fallback;
}
const ANIM_MS = 200;
const frameAt = (ms, n) => Math.floor(Date.now() / ms) % n;
let drawn = false;
const animReset = () => { drawn = false; };
const animating = () => drawn;
const BIG_FONT_ON = new Set(["KchgSnake2", "KchgCoin4", "KchgAlert4", "KchgAsk1"]);
let fontsSeen = null, fontsAt = 0;
const loadedFonts = () => {
  const now = Date.now();
  if (!fontsSeen || now - fontsAt > 1000) { fontsSeen = new Set(fonts() ?? []); fontsAt = now; }
  return fontsSeen;
};
const hasBigFont = (name) => { try { return BIG_FONT_ON.has(name) && loadedFonts().has(name); } catch { return false; } };
const glyphs = (size, family) => (col, a) => div().absolute().top(0).left(0).size(size).font_family(family).font_weight(400)
  .text_size(size).line_height(`${size}px`).text_color(col).opacity(a);

const BIG_PX = 28;
const BIG_COL = 28;
const BIG = "mods/kchg-icons/px/big19";
const SNAKE_FRAMES = 16, COIN_TURN = 6, COIN_REST = 40;
function statusSprite(status, since = null) {
  const mark = { working: "snake", done: "coin", blocked: "alert" }[status];
  if (!mark) return null;
  const font = BIG_GLYPHS[mark];
  const resting = mark === "coin" && !isFresh(since);
  if (resting && hasBigFont(font.family)) {
    const text = glyphs(BIG_PX, font.family);
    return div().relative().size(BIG_PX).flex_none().children(font.layers.map((l) => text(l.color, l.alpha).child(l.frames[0])));
  }
  if (resting) return image(`${BIG}-coin-0.svg`).w(BIG_PX).h(BIG_PX).flex_none();
  if (hasBigFont(font.family)) {
    const seq = mark === "coin" ? (fr) => Array.from({ length: COIN_REST }, (_, i) => fr[i < COIN_TURN ? i : 0]) : (fr) => fr;
    const ms = ANIM_MS;
    const text = glyphs(BIG_PX, font.family);
    return div().relative().size(BIG_PX).flex_none()
      .children(font.layers.map((l) => text(l.color, l.alpha).frames(seq(l.frames), ms)));
  }
  let path;
  if (mark === "snake") path = `${BIG}-snake-${frameAt(ANIM_MS, SNAKE_FRAMES)}.svg`;
  else if (mark === "alert") path = `${BIG}-alert-${frameAt(ANIM_MS, 8)}.svg`;
  else {
    const beat = frameAt(ANIM_MS, COIN_REST);
    path = `${BIG}-coin-${beat < COIN_TURN ? beat : 0}.svg`;
  }
  drawn = true;
  return image(path).w(BIG_PX).h(BIG_PX).flex_none();
}

export { ANIM_MS, BIG_COL, BIG_PX, FACE_SIZE, PIXEL_STEP, STACK_OVERLAP, animReset, animating, statusColor, statusSprite };
