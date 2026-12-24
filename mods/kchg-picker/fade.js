// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { div, Background, PathBuilder } from 'gpui-kit';

const FADE = { top: 18};

const RECT = () => PathBuilder.fill().move_to("0%", "0%").line_to("100%", "0%").line_to("100%", "100%").line_to("0%", "100%").close().build();

function edgeFade(color, side, size) {
  const c = String(color ?? "").slice(0, 7);
  const paint = (angle, from, to) => globalThis.window.paint_path(RECT(), Background.linear_gradient(angle, from, to)).absolute().top(0).left(0).size_full();
  const clear = c + "00";
  const bottom = side === "bottom";
  return div().absolute().left(0).right(0).h(size).when(bottom, (d) => d.bottom(0)).when(!bottom, (d) => d.top(0))
    .child(paint(180, c, clear));
}

export { FADE, edgeFade };
