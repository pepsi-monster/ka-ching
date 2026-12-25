// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { div } from 'gpui-kit';
import { shared, setShared } from 'herdr';

const MODE = "kchg-focus";

function handleOf(s, id) {
  let h = s.handles.get(id);
  if (!h && s.free.length) { h = s.free.pop(); s.handles.set(id, h); }
  return h;
}

function stop(view, t, id, el, radius = 6, { enter: act, handle } = ({})) {
  const s = view.fs;
  if (!s.modal && !shared(MODE)) return el;
  if (handle) s.handles.set(id, handle);
  const h = handleOf(s, id);
  if (!h) return el;
  return el.track_focus(h).tab_index(0)
    .when(!s.modal, (e) => e.on_mouse_down("left", () => { if (!s.watch) setShared(MODE, null); }))
    .when(Boolean(act), (e) => e.on_key_down((k, cx) => {
      if ((k.keystroke !== "enter" && k.keystroke !== "space") || !h.is_focused()) return;
      cx.stop_propagation();
      act();
      cx.notify();
    }))
    .when(s.keyboard && h.is_focused(), (e) => e.relative().child(div().absolute().inset_0().rounded(radius).border(2).border_color(t.accent)));
}

export { stop };
