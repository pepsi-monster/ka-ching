// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
import { div } from 'gpui-kit';
import { shared, setShared } from 'herdr';

const MODE = "kchg-focus";
const POOL = 64;
const TICK = 150;
const LOST_TICKS = 3;

function stopsInit(view, cx, kind) {
  view.fs = { handles: new Map(), free: Array.from({ length: POOL }, () => cx.focus_handle()), modal: kind === "modal", me: String(Math.random()), keyboard: false, watch: null, last: null, hold: null };
  if (!globalThis.kchgFocusRun) { globalThis.kchgFocusRun = true; if (shared(MODE)) setShared(MODE, null); }
}

function stopsEnd(view) {
  if (view.fs && shared(MODE) === view.fs.me) setShared(MODE, null);
}

function handleOf(s, id) {
  let h = s.handles.get(id);
  if (!h && s.free.length) { h = s.free.pop(); s.handles.set(id, h); }
  return h;
}

function onStop(view) {
  const s = view.fs;
  if (!s?.keyboard) return null;
  for (const [id, h] of s.handles) if (h.is_focused()) return id;
  return null;
}

const within = (view, ids) => ids.includes(onStop(view));

function watch(view, cx) {
  const s = view.fs;
  if (s.watch) return;
  let lost = 0, seen = onStop(view);
  s.watch = cx.timer.every(TICK, (cx) => {
    const id = onStop(view);
    if (id !== seen) { seen = id; cx.notify(); }
    if (id || s.hold?.()) { lost = 0; s.last = id ?? s.last; return; }
    if (++lost < LOST_TICKS) return;
    s.watch.cancel();
    s.watch = null;
    s.keyboard = false;
    if (shared(MODE) === s.me) setShared(MODE, null);
    cx.notify();
  });
}

function focusRoot(view, el) {
  const s = view.fs;
  if (!s.modal && !shared(MODE)) {
    s.free.push(...s.handles.values());
    s.handles.clear();
    return el;
  }
  return el
    .on_key_up((e, cx) => {
      if (e.key !== "tab") return;
      s.keyboard = true;
      const id = onStop(view);
      if (!id) { s.keyboard = false; return; }
      s.last = id;
      while (s.free.length < POOL / 4) s.free.push(cx.focus_handle());
      if (!s.modal) setShared(MODE, s.me);
      watch(view, cx);
      cx.notify();
    })
    .on_mouse_down("left", (_e, cx) => { s.keyboard = false; cx.notify(); });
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

export { focusRoot, onStop, stop, stopsEnd, stopsInit, within };
