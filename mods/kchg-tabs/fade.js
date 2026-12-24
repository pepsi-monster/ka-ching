// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
import { div, Background, PathBuilder } from 'gpui-kit';

const RECT = () => PathBuilder.fill().move_to("0%", "0%").line_to("100%", "0%").line_to("100%", "100%").line_to("0%", "100%").close().build();

function edgeFade(color, side, size) {
  const c = String(color ?? "").slice(0, 7);
  const paint = (angle, from, to) => globalThis.window.paint_path(RECT(), Background.linear_gradient(angle, from, to)).absolute().top(0).left(0).size_full();
  const clear = c + "00";
  if (side === "right") return div().absolute().top(0).bottom(0).w(size).child(paint(90, clear, c));
  if (side === "left") return div().absolute().top(0).bottom(0).left(0).w(size).child(paint(90, c, clear));
  const bottom = side === "bottom";
  return div().absolute().left(0).right(0).h(size).when(bottom, (d) => d.bottom(0)).when(!bottom, (d) => d.top(0))
    .child(paint(180, bottom ? clear : c, bottom ? c : clear));
}

export { edgeFade };
