// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { nextCommand, shared, run, settings, theme, setShared } from 'herdr';
import { div } from 'gpui-kit';
import { v_flex } from 'gpui-base';
import { edgeFade, FADE } from './fade.js';
import { windowShown } from './onscreen.js';
import { kbFill } from './tokens.js';
import { keyOf, anchor } from './cursor.js';
import { jumpKey } from './jump.js';

function publish(view, on) {
  const cur = shared("keynav.focus") ?? null;
  if (on && cur !== view.kbName) { setShared("keynav.at", Date.now()); setShared("keynav.focus", view.kbName); }
  if (!on && cur === view.kbName) setShared("keynav.focus", null);
}

function keynavFocus(view) { view.keys.focus(); if (pressedRecently(view)) return; view.landing = true; view.byPointer = false; view.pressedAt = 0; if (view.keys.is_focused()) { view.kbWas = true; publish(view, true); } }

function cursorOf(view) {
  let cur = 0;
  Object.defineProperty(view, "cur", { configurable: true, enumerable: true, get: () => cur,
    set: (v) => { cur = v; view.curKey = undefined; view.keySeen = false; } });
}
const keepCur = (view, i) => { const k = view.curKey, seen = view.keySeen; view.cur = i; view.curKey = k; view.keySeen = seen; };

function keynavInit(view, cx, name = "panel", { commands = true, pointer = false } = {}) {
  view.kbName = name;
  view.pointerTakes = pointer;
  view.keys = cx.focus_handle();
  cursorOf(view);
  view.nav = [];
  if (commands) cx.spawn(async (cx) => {
    for (;;) {
      const c = await nextCommand();
      if (c === "focus") { keynavFocus(view); cx.notify(); }
    }
  });
  view.kbWas = false;
  cx.timer.every(100, (cx) => {
    if (!windowShown()) return;
    if (view.relight) { view.relight = false; cx.notify(); }
    const now = keynavDecide(view, keynavHas(view));
    if (now !== view.kbWas) { view.kbWas = now; publish(view, now); cx.notify(); }
    else if (leftBehind(view, now)) publish(view, false);
  });
}
function keynavDecide(view, has) {
  if (has && !view.hadFocus) view.byPointer = pressedRecently(view);
  if (!has) view.byPointer = false;
  view.hadFocus = has;
  const now = has && (!view.byPointer || Boolean(view.kbInner) || Boolean(view.pointerTakes));
  if (now && view.pressRow && pressedRecently(view)) {
    const { i, key } = view.pressRow;
    view.cur = i; view.curKey = key; view.keySeen = key !== undefined;
  }
  if (now || !pressedRecently(view)) view.pressRow = null;
  if (now && !view.kbWas) {
    if (view.pointerTakes && view.byPointer && !view.kbInner) view.byPointer = false;
    else view.landing = true;
  }
  return now;
}

function keynavRowAt(view, y) {
  const at = y + (view.top ?? 0);
  return view.nav.findIndex((r) => r.y !== undefined && at >= r.y && at < r.y + r.h);
}

const leftBehind = (view, now) => !now && (shared("keynav.focus") ?? null) === view.kbName;

function keynavHas(view) {
  const real = Boolean(view.keys?.is_focused()), other = shared("keynav.focus") ?? null;
  const at = Number(shared("keynav.at")) || 0;
  if (view.kbInner && !real && other && other !== view.kbName && at > (view.kbBoxAt ?? 0)) view.kbInner = false;
  return real || Boolean(view.kbInner);
}

function keynavGive(view, box) { view.kbInner = true; view.kbBoxAt = Date.now(); view.kbBox = (view.kbBox ?? 0) + 1; box.focus(); }
function keynavBoxFocus(view, cx) { view.kbInner = true; view.kbBoxAt = Date.now(); view.kbBox = (view.kbBox ?? 0) + 1; cx?.notify(); }
function keynavBoxBlur(view, cx) {
  const was = view.kbBox;
  cx.timer.after(60, (cx) => { if (view.kbBox === was && view.kbInner) { view.kbInner = false; cx.notify(); } });
}

function keynavPress(view) { view.pressedAt = Date.now(); }
function keynavPressAt(view, y) {
  const i = y === null ? -1 : keynavRowAt(view, y);
  view.pressRow = i >= 0 ? { i, key: keyOf(view.nav[i]) } : null;
}
const pressedRecently = (view) => Date.now() - (view.pressedAt ?? 0) < 2000;

function keynavBegin(view) {
  view.nav = [];
  view.y = 0;
  const now = keynavDecide(view, keynavHas(view));
  const boxFresh = Boolean(view.kbInner) && (view.kbBoxAt ?? 0) > (Number(shared("keynav.at")) || 0);
  const reclaim = now && (Boolean(view.keys?.is_focused()) || boxFresh) && (shared("keynav.focus") ?? null) !== view.kbName;
  if (now !== view.kbWas || reclaim || leftBehind(view, now)) Promise.resolve().then(() => publish(view, now));
  view.kbWas = now;
  return now;
}

function keynavMark(view, rows, entry, kb, t, h = 24) {
  const i = view.nav.length;
  entry.y = view.y; entry.h = h; view.y += h;
  view.nav.push(entry);
  if (view.landing && entry.active) { view.cur = i; view.curKey = keyOf(entry); view.follow = !pressedRecently(view); }
  const byKey = view.curKey !== undefined && view.keySeen, mine = byKey ? keyOf(entry) === view.curKey : i === view.cur;
  if (byKey && mine) keepCur(view, i);
  if (kb && mine) rows[rows.length - 1] = rows[rows.length - 1].bg(kbFill(t));
  return i;
}

function keynavLight(view) {
  const keys = view.nav.map(keyOf);
  const wasByKey = view.curKey !== undefined && view.keySeen, found = view.curKey !== undefined && keys.includes(view.curKey);
  keepCur(view, anchor(keys, view.curKey, view.cur));
  if (!found) view.curKey = keys[view.cur];
  view.keySeen = view.curKey !== undefined && keys.includes(view.curKey);
  if (wasByKey && !found && keys.length) view.relight = true;
}

function keynavGap(view, h) { view.y += h; }

function clampCursor(view) {
  if (view.cur >= view.nav.length) keepCur(view, view.nav.length - 1);
}

function keynavScroll(view, id, rows, pad = 8) {
  view.landing = false;
  clampCursor(view);
  keynavLight(view);
  const zoom = Number(settings()?.zoom) || 1, seen = view.viewH ?? 0, total = view.y + pad;
  const max = Math.max(0, total - seen);
  let top = Math.max(0, Math.min(view.top ?? 0, max));
  const lit = view.nav[view.cur];
  const prev = view.nav[view.cur - 1], upTo = lit ? (prev ? prev.y + prev.h : 0) : 0;
  if (view.follow && lit && seen) top = Math.max(0, Math.min(max, Math.max(lit.y + lit.h - seen, Math.min(top, upTo))));
  view.follow = false;
  if (top !== view.top) { try { localStorage.setItem("top", String(top)); } catch (_e) { } }
  view.top = top;
  return div().id(id).relative().flex_1().min_h(0).overflow_hidden()
    .when(Boolean(view.pointerTakes), (el) => el.on_mouse_down("left", (e) => keynavPressAt(view, e.local_position ? e.local_position.y / zoom : null)))
    .on_size_change((size, cx) => { const h = size.height / zoom; if (h !== view.viewH) { view.viewH = h; cx.notify(); } })
    .on_scroll_wheel((e, cx) => {
      cx.stop_propagation();
      const next = Math.max(0, Math.min((view.top ?? 0) - e.delta.y / zoom, Math.max(0, total - (view.viewH ?? 0))));
      if (next !== view.top) { view.top = next; try { localStorage.setItem("top", String(next)); } catch (_e) { } cx.notify(); }
    })
    .child(v_flex().absolute().left(0).right(0).top(-top).children(rows))
    .when(seen > 0 && top > 1 && view.fades?.top !== false, (el) => el.child(edgeFade(theme().chrome ?? theme().surface, "top", FADE.top)))
    .when(seen > 0 && top < max - 1 && view.fades?.bottom !== false, (el) => el.child(edgeFade(theme().chrome ?? theme().surface, "bottom", FADE.bottom)));
}

function keynavKeys(view, e, cx) {
  const n = view.nav.length, m = e.modifiers ?? {};
  if (m.platform && m.alt && ["left", "right", "up", "down"].includes(e.key)) {
    cx.stop_propagation(); run("pane.go", { direction: e.key }); view.kbWas = false; publish(view, false); cx.notify(); return;
  }
  const jump = jumpKey(e);
  if (!n || (!jump && (m.platform || m.control || m.alt))) return;
  if (view.byPointer) {
    view.byPointer = false;
    if (jump) { view.kbWas = true; publish(view, true); }
    else {
      view.landing = true;
      if (["down", "up", "left", "right"].includes(e.key)) { cx.stop_propagation(); cx.notify(); return; }
    }
  }
  keepCur(view, Math.min(view.cur, n - 1));
  const row = view.nav[view.cur];
  const go = (i) => { view.cur = Math.max(0, Math.min(n - 1, i)); };
  if (jump) go(jump === "first" ? 0 : n - 1);
  else if (e.key === "down") go(view.cur >= n - 1 ? 0 : view.cur + 1);
  else if (e.key === "up") go(view.cur <= 0 ? n - 1 : view.cur - 1);
  else if ((e.key === "enter" || e.key === "space") && row.enter) row.enter(cx);
  else if (e.key === "left" && row.left) row.left(cx);
  else if (e.key === "right" && row.right) row.right(cx);
  else if ((e.key === "backspace" || e.key === "delete") && row.del) row.del(cx);
  else return;
  view.curKey = keyOf(view.nav[view.cur]);
  view.keySeen = view.curKey !== undefined;
  view.follow = true;
  cx.stop_propagation();
  cx.notify();
}

export { clampCursor, cursorOf, keynavBegin, keynavBoxBlur, keynavBoxFocus, keynavDecide, keynavFocus, keynavGap, keynavGive, keynavInit, keynavKeys, keynavLight, keynavMark, keynavPress, keynavPressAt, keynavRowAt, keynavScroll };
