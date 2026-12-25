// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { shared, keys } from 'herdr';
import { keycapsOf } from './keycap.js';
import { inPocket } from './mode.js';

const GROUPS = ["Tabs", "Spaces", "Panes", "Panels", "Popups", "Lists", "Terminal", "Window"];
const LIST_KEYS = [
  { label: "First row in a list", group: "Lists", keys: ["cmd-up", "home"] },
  { label: "Last row in a list", group: "Lists", keys: ["cmd-down", "end"] },
];

const NAV = {
  next: ["Next tab", "Tabs"], prev: ["Previous tab", "Tabs"], "tab-next": ["Next tab in this space", "Tabs"], "tab-prev": ["Previous tab in this space", "Tabs"],
  "space-next": ["Next space", "Spaces"], "space-prev": ["Previous space", "Spaces"],
};
const TABS = { new: ["New tab", "Tabs"], "close-tab": ["Close tab", "Tabs"], "close-pane": ["Close pane", "Panes"], sidebar: ["Lists or Vault in the sidebar", "Panels"] };
const HERDR = {
  "space.new": ["New space", "Spaces"], "space.rename": ["Rename space", "Spaces"], "tab.rename": ["Rename tab", "Tabs"],
  "pane.split:right": ["Split right", "Panes"], "pane.split:down": ["Split down", "Panes"], "pane.zoom": ["Zoom pane", "Panes"],
  "pane.swap:left": ["Swap pane left", "Panes"], "pane.swap:right": ["Swap pane right", "Panes"], "pane.swap:up": ["Swap pane up", "Panes"], "pane.swap:down": ["Swap pane down", "Panes"],
  "layout.toggle:sidebar": ["Show or hide the sidebar", "Panels"],
  "mod.open:kchg-picker": ["Search sessions and commands", "Popups"], ...({ "mod.open:control-tower": ["Session map", "Popups"] } ),
  "app.help": ["Keyboard shortcuts", "Popups"],
  "app.settings": ["Settings", "Window"], "app.zoom_in": ["Zoom in", "Window"], "app.zoom_out": ["Zoom out", "Window"], "app.zoom_reset": ["Actual size", "Window"],
  "app.hide": ["Hide Herdr", "Window"], "app.hide_others": ["Hide others", "Window"], "app.quit": ["Quit", "Window"],
  "terminal.search": ["Find", "Terminal"], "terminal.copy": ["Copy", "Terminal"], "terminal.paste": ["Paste", "Terminal"], "terminal.paste_image": ["Paste an image", "Terminal"],
};
const HEADING = {
  close: ["Close pane", "Panes"], ...({ chat: ["Open in Ka-Chat!", "Popups"] } ), switch: ["Switch to the last session", "Popups"],
  "switch-back": ["Switch, the other way", "Popups"], keys: ["Keyboard shortcuts", "Popups"],
  "go:left": ["Pane on the left", "Panes"], "go:right": ["Pane on the right", "Panes"], "go:up": ["Pane above", "Panes"], "go:down": ["Pane below", "Panes"],
  
  ...({ "open:kchg-chat": ["Ka-Chat! panel", "Panels"] } ),
};
const SENDS = { "alt-left": "Word left", "alt-right": "Word right", "alt-backspace": "Delete word", "cmd-left": "Line start", "cmd-right": "Line end",
  "cmd-backspace": "Delete line", "cmd-up": "Top", "cmd-down": "Bottom" };

const words = (s) => s.replace(/[._:-]+/g, " ").replace(/^kchg /, "").replace(/^./, (c) => c.toUpperCase());

function describe(action, stroke, { pocket = false } = {}) {
  if (typeof action !== "string") action = action?.command ?? "";
  if (!action || action === "terminal" || action === "kchg-heading.none") return null;
  if (action.startsWith("send:")) return SENDS[stroke] ? { label: SENDS[stroke], group: "Terminal" } : null;
  let a = action;
  if (a.startsWith("kchg-heading.wide:")) { if (pocket) return null; a = a.slice("kchg-heading.wide:".length); }
  let m;
  if ((m = /^kchg-heading\.num:(\d)$/.exec(a))) return pocket ? { label: "Room", n: +m[1], group: "Tabs" } : { label: "Tab", n: +m[1], group: "Tabs" };
  if ((m = /^kchg-heading\.panel:(\d)$/.exec(a))) return { label: "Panel", n: +m[1], group: "Panels" };
  if ((m = /^kchg-heading\.nav:kchg-tabs\.(.+)$/.exec(a))) {
    if (pocket) return null;
    const n = /^(tab|space):(\d)$/.exec(m[1]);
    if (n) return { label: n[1] === "tab" ? "Tab in this space" : "Space", n: +n[2], group: n[1] === "tab" ? "Tabs" : "Spaces" };
    const d = NAV[m[1]];
    return d ? { label: d[0], group: d[1] } : { label: words(m[1]), group: "Tabs" };
  }
  if ((m = /^kchg-heading\.(.+)$/.exec(a))) {
    if (pocket && /^(switch|switch-back)$/.test(m[1])) return null;
    const d = HEADING[m[1]];
    return d ? { label: d[0], group: d[1] } : { label: words(m[1]), group: "Window" };
  }
  if ((m = /^kchg-tabs\.(.+)$/.exec(a))) { const d = TABS[m[1]]; return d ? { label: d[0], group: d[1] } : { label: words(m[1]), group: "Tabs" }; }
  const d = HERDR[a];
  if (d) return { label: d[0], group: d[1] };
  const g = /^space\./.test(a) ? "Spaces" : /^tab\./.test(a) ? "Tabs" : /^pane\./.test(a) ? "Panes" : /^terminal\./.test(a) ? "Terminal" : "Window";
  return { label: words(a), group: g };
}

const rank = (k) => (/(^|-)cmd-/.test(k) ? 0 : /-/.test(k) ? 1 : 2);

function keyList(bindings, { layout = null, pocket = false } = {}) {
  const win = new Map(), term = new Map();
  for (const b of bindings ?? []) if (b.section === "global") win.set(b.keys, b.action);
  for (const b of bindings ?? []) if (layout && b.section === `layout:${layout}`) win.set(b.keys, b.action);
  for (const b of bindings ?? []) if (b.section === "terminal") term.set(b.keys, b.action);
  const rows = new Map();
  const add = (stroke, action) => {
    const d = describe(action, stroke, { pocket });
    if (!d) return;
    const id = d.n ? `${d.group}:${d.label}:#` : `${d.group}:${d.label}`;
    const r = rows.get(id) ?? { label: d.label, group: d.group, keys: [], nums: new Map() };
    if (d.n) { const ks = r.nums.get(d.n) ?? []; ks.push(stroke); r.nums.set(d.n, ks); }
    else if (!r.keys.includes(stroke)) r.keys.push(stroke);
    rows.set(id, r);
  };
  for (const [k, a] of win) if (!term.has(k)) add(k, a);
  for (const [k, a] of term) add(k, a);
  const out = [];
  for (const r of rows.values()) {
    if (r.nums.size) {
      const ns = [...r.nums.keys()].sort((a, b) => a - b), lo = ns[0], hi = ns.at(-1);
      const ways = [...new Set(r.nums.get(lo).map((k) => k.replace(/\d$/, "")))].sort((a, b) => rank(`${a}x`) - rank(`${b}x`));
      out.push({ label: lo === hi ? `${r.label} ${lo}` : `${r.label} ${lo}–${hi}`, group: r.group, keys: ways.map((w) => `${w}${lo === hi ? lo : `${lo}–${hi}`}`) });
    } else out.push({ label: r.label, group: r.group, keys: r.keys.sort((a, b) => rank(a) - rank(b)) });
  }
  out.push(...LIST_KEYS.map((r) => ({ ...r, keys: [...r.keys] })));
  return GROUPS.map((name) => ({ name, rows: out.filter((r) => r.group === name) })).filter((g) => g.rows.length);
}

const GLYPH = { Left: "←", Right: "→", Up: "↑", Down: "↓", Enter: "↵", Backspace: "⌫", Escape: "esc" };
const capsOf = (stroke) => {
  const m = /^(.*-)?(\d–\d)$/.exec(stroke);
  const caps = m ? [...(m[1] ? keycapsOf(`${m[1]}x`).slice(0, -1) : []), m[2]] : keycapsOf(stroke);
  return caps.map((c) => GLYPH[c] ?? c);
};

function filterKeys(groups, query) {
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return groups;
  const hit = (r) => r.label.toLowerCase().includes(q) || r.keys.some((k) => k.includes(q) || capsOf(k).join("").toLowerCase().includes(q));
  return groups.map((g) => ({ name: g.name, rows: g.name.toLowerCase().includes(q) ? g.rows : g.rows.filter(hit) })).filter((g) => g.rows.length);
}

function currentKeys() {
  return keyList(keys(), { layout: shared("layout") ?? null, pocket: inPocket() });
}

export { GROUPS, LIST_KEYS, capsOf, currentKeys, describe, filterKeys, keyList };
