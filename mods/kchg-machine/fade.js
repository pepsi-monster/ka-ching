// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "machine-add" (Apache License 2.0), changed.
import { div, Background, PathBuilder } from 'gpui-kit';
import { settings } from 'herdr';

const FADE = { top: 18, bottom: 32 };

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

function fadeScroll(view, id, content, color, fades = {}) {
  const zoom = Number(settings().zoom) || 1, max = Math.max(0, (view.contentH ?? 0) - (view.viewH ?? 0));
  const top = Math.min(view.scrollTop ?? 0, max);
  return div().id(id).relative().flex_1().min_h(0).overflow_hidden()
    .on_size_change((size, cx) => { const h = size.height / zoom; if (h !== view.viewH) { view.viewH = h; cx.notify(); } })
    .on_scroll_wheel((e, cx) => {
      cx.stop_propagation();
      const next = Math.max(0, Math.min(top - e.delta.y / zoom, max));
      if (next !== view.scrollTop) { view.scrollTop = next; cx.notify(); }
    })
    .child(div().relative().top(-top).flex_none().w_full()
      .on_size_change((size, cx) => { const h = size.height / zoom; if (h !== view.contentH) { view.contentH = h; cx.notify(); } })
      .child(content))
    .when(top > 1 && fades.top !== false, (el) => el.child(edgeFade(color, "top", FADE.top)))
    .when(top < max - 1 && fades.bottom !== false, (el) => el.child(edgeFade(color, "bottom", FADE.bottom)));
}

export { FADE, edgeFade, fadeScroll };
