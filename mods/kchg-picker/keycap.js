// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { div } from 'gpui-kit';
import { h_flex } from 'gpui-base';

const SIZE = { sm: { h: 18, r: 4, text: 11, px: 4 }, md: { h: 20, r: 4, text: 11, px: 4 }, lg: { h: 34, r: 8, text: 14, px: 8 } };

function keycap(t, k, size = "sm") {
  const s = SIZE[size] ?? SIZE.sm, lg = size === "lg";
  return div().flex().flex_none().min_w(s.h).h(s.h).px(s.px).items_center().justify_center().rounded(s.r).border(1)
    .text_size(s.text).text_color(lg ? t.foreground : t.muted)
    .when(k === "", (el) => el.border_dashed().border_color(t.border))
    .when(k !== "", (el) => el.border_color(t.border).when(lg, (e) => e.bg(t.hover)))
    .child(k);
}

function keycaps(t, keys, size = "sm") {
  return h_flex().gap(size === "lg" ? 6 : 2).flex_none().children((keys ?? []).map((k) => keycap(t, k, size)));
}

function keyHint(t, label, keys, color = t.dim) {
  return h_flex().gap(6).flex_none().items_center().text_size(12).text_color(color).child(label).child(keycaps(t, keys, "md"));
}

function keycapsOf(strokes) {
  if (!strokes) return [];
  const st = strokes.split(/\s+/)[0], parts = st.split("-");
  let k = parts.pop(); if (k === "") { k = "-"; parts.pop(); }
  const names = { ctrl: "⌃", alt: "⌥", shift: "⇧", cmd: "⌘" };
  return [...["ctrl", "alt", "shift", "cmd"].filter((m) => parts.includes(m)).map((m) => names[m]), k.length === 1 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1)];
}


function bestKeys(bindings) {
  const rank = (k) => (/(^|-)cmd-/.test(k) ? 0 : /-/.test(k) ? 1 : 2);
  return [...(bindings ?? [])].map((b) => (typeof b === "string" ? b : b?.keys)).filter(Boolean).sort((a, b) => rank(a) - rank(b))[0] ?? "";
}

const MODS = ["ctrl", "cmd", "alt", "shift"];
function normStroke(stroke) {
  const parts = String(stroke ?? "").toLowerCase().split(/\s+/)[0].split("-");
  let k = parts.pop(); if (k === "") { k = "-"; parts.pop(); }
  return [...MODS.filter((m) => parts.includes(m)), k].join("-");
}

const OURS = "layout:ka-ching", WIDE = "kchg-heading.wide:";
function windowKeys(bindings) {
  const all = (bindings ?? []).filter((b) => ["global", OURS, "terminal"].includes(b.section))
    .map((b) => ({ section: b.section, keys: b.keys, stroke: normStroke(b.keys), action: typeof b.action === "string" && b.action.startsWith(WIDE) ? b.action.slice(WIDE.length) : b.action }));
  const at = (section) => new Set(all.filter((b) => b.section === section).map((b) => b.stroke));
  const mine = at(OURS), term = at("terminal"), shown = new Map(), ours = new Set(), taken = new Map();
  for (const section of [OURS, "global", "terminal"]) {
    const keys = new Map();
    for (const b of all) {
      if (b.section !== section || (section === "global" && mine.has(b.stroke))) continue;
      taken.set(b.stroke, [...(taken.get(b.stroke) ?? []), { section, action: b.action }]);
      if (section === OURS) ours.add(b.action);
      if (section === "terminal" || !term.has(b.stroke)) keys.set(b.action, [...(keys.get(b.action) ?? []), b.keys]);
    }
    for (const [action, ks] of keys) if (!shown.has(action)) shown.set(action, bestKeys(ks));
  }
  return { shown, ours, taken };
}

export { SIZE, bestKeys, keyHint, keycap, keycaps, keycapsOf, normStroke, windowKeys };
