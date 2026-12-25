// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { div, svg } from 'gpui-kit';
import { shared } from 'herdr';

const PX = "mods/kchg-icons/px";
const SPACE_PALETTE = ["ansi6", "ansi3", "ansi4", "ansi5", "ansi2", "ansi1"];
const FILL = [0.27, 0.22, 0.18], RIM = [0.66, 0.55, 0.44, 0.33, 0.24];

function spaceTile(t, s, colors = shared("space.colors") ?? {}) {
  const name = colors[s.id] ?? SPACE_PALETTE[(s.index ?? 0) % SPACE_PALETTE.length];
  const tone = t[name] ?? t.accent;
  const letter = (String(s.name ?? "").replace(/[^\p{L}\p{N}]/gu, "")[0] ?? "~").toUpperCase();
  const glyph = /^[A-Z0-9~]$/.test(letter) ? `glyph-${letter === "~" ? "tilde" : letter}` : null;
  const hex = (a) => Math.round(a * 255).toString(16).padStart(2, "0");
  const layer = (file, color) => svg(`${PX}/${file}.svg`).absolute().top(0).left(0).size(16).text_color(color);
  return div().relative().size(16).flex_none()
    .children(FILL.map((a, i) => layer(`fill-${i}`, tone + hex(a))))
    .children(RIM.map((a, i) => layer(`rim-${i}`, tone + hex(a))))
    .children(glyph
      ? [layer(glyph, tone), layer(`${glyph}-lit`, "#ffffff8c"), layer(`${glyph}-top`, "#ffffff4d")]
      : [div().absolute().inset_0().flex().items_center().justify_center().text_size(10).font_weight(700).text_color(tone).child(letter)]);
}

export { SPACE_PALETTE, spaceTile };
