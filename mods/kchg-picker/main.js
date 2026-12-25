// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { ANIM_MS, animating, BIG_COL, statusSprite, FACE_SIZE, statusColor, animReset } from './marks.js';
import { card, cardFoot } from './card.js';
import { View, svg, div } from 'gpui-kit';
import { InputState, h_flex, v_flex, Input } from 'gpui-base';
import { props, closeOverlay, checking, keys, nextCommand, notify, machines, spaces, shared, focused, setShared, theme, home, agents, run, settings } from 'herdr';
import { windowKeys, normStroke, keycapsOf, keycaps, keyHint } from './keycap.js';
import { SECTION_GAP, sectionHead } from './heading.js';
import { actionCard, actionRows } from './actionmenu.js';
import { edgeFade, FADE } from './fade.js';
import { commandItems, strokeOf, score } from './commands.js';
import { namer, programOf } from './name.js';
import { awayOf, onAway } from './away.js';
import { focusPane } from './zoom.js';
import { sessionStatuses } from './tree.js';
import { shellMark, sessionMark } from './program.js';
import { lists, paneMarks, markStack, face, agentKey, agentFace, STACK_TIGHT } from './faces.js';
import { step } from './list.js';
import { jumpKeysInit, jumpBox } from './jump.js';
import { stopsInit, focusRoot } from './focus.js';
import { copyText } from './clipboard.js';
import { setkeys } from './setkey.js';
import { hasCapture, reservedWhy } from './capture.js';
import { afterDraw } from './afterdraw.js';
import { guarded, drawLap } from './drawguard.js';
import { kbFill } from './tokens.js';
import { inPocket } from './mode.js';
import { spaceOrder, ORDER_KEY } from './order.js';
import { subAgents, descendants } from './status.js';
import { faceKind } from './facelogic.js';

const ROW = 48;
const OURS = "layout:ka-ching";
const MIN_W = 576, MIN_H = 420, MAX_W = 760, MAX_H = 560;
const CHROME = 2 + 48 + 8 + 8 + 41;
function cardSize(win) {
  const w = Math.round(Math.min(MAX_W, Math.max(MIN_W, win.w * 0.4), win.w - 16));
  const h = Math.round(Math.min(MAX_H, Math.max(MIN_H, win.h * 0.5), win.h - 32));
  const top = Math.round(Math.max(16, Math.min(win.h * 0.14, win.h - h - 16)));
  return { w, h, top, left: Math.round(Math.max(0, (win.w - w) / 2)) };
}

function litOf(at, items) {
  if (at === null || at === undefined) return items[0]?.urgency < 3 ? 0 : Math.max(0, items.findIndex((r) => r.back || r.here));
  return Math.max(0, Math.min(at, items.length - 1));
}
const rowId = (r) => (r?.p ? `tab:${r.p.tab}` : r?.key ?? null);


class Picker extends View {
  init(_props, cx) {
    jumpKeysInit(cx);
    if (inPocket()) { this.off = true; if (props()?.overlay) closeOverlay(props().overlay); return; }
    cx.timer.every(ANIM_MS, (cx) => { if (animating()) cx.notify(); });
    stopsInit(this, cx, "modal");
    this.at = null;
    this.lit = null;
    this.filter = "";
    this.loadKeys();
    this.rec = null;
    this.setkey = setkeys();
    this.recHandle = cx.focus_handle();
    if (!checking() && hasCapture(keys())) { this.capturing = true; this.captureKeys(false); }
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        try {
          if (typeof c === "string" && c.startsWith("key:")) { this.takeStroke(c.slice(4), cx); cx.notify(); }
        } catch (e) {
          console.error("kchg-picker: a key command", e);
        }
      }
    });
    this.input = InputState.new({ placeholder: "Search sessions and commands…" });
    this.input.on("change", (_e, cx) => { this.filter = this.input.value(); this.light(0); cx.notify(); });
    this.input.on("submit", () => { const items = this.items(); this.choose(items[this.litRow(items)]); });
    this.input.focus();
    this.panel = null;
    this.panelAt = 0;
    this.aq = "";
    this.aInput = InputState.new({ placeholder: "Search for actions…" });
    this.aInput.on("change", (_e, cx) => { this.aq = this.aInput.value(); this.panelAt = 0; cx.notify(); });
    this.aInput.on("submit", (_e, cx) => { if (!this.rec) { const acts = this.shownActions(); this.act(acts[Math.min(this.panelAt, acts.length - 1)], this.panel, cx); } });
  }

  loadKeys(bindings) {
    this.bindings = bindings ?? keys() ?? [];
    ({ shown: this.bound, ours: this.fromLayout, taken: this.taken } = windowKeys(this.bindings));
  }

  wrote(action, stroke) {
    const own = [OURS];
    const gone = (k) => own.includes(k.section) && ((k.section !== "terminal" && [action, `kchg-heading.wide:${action}`].includes(k.action)) || (stroke && normStroke(k.keys) === stroke));
    this.loadKeys([...this.bindings.filter((k) => !gone(k)), ...(stroke ? [{ section: OURS, keys: stroke, action }] : [])]);
  }

  actionName(action) {
    return commandItems().find((c) => c.bind === action)?.label ?? action;
  }

  recordKey(e, cx) {
    const r = this.rec, m = e.modifiers ?? {}, plain = !m.platform && !m.control && !m.alt && !m.shift;
    this.aInput.set_value?.("");
    if (e.key === "escape" && plain) { this.togglePanel(null, cx); return; }
    if (e.key === "enter" && plain) { if (r.stroke && r.conflicts?.length) this.saveKey(r.item, r.stroke, cx); return; }
    const st = strokeOf(e);
    if (st) this.takeStroke(normStroke(st), cx);
  }

  takeStroke(s, cx) {
    const r = this.rec;
    if (!r) return;
    const parts = s.split("-"), key = parts[parts.length - 1], has = (m) => parts.slice(0, -1).includes(m);
    r.stroke = s; r.conflicts = null; r.error = null; r.held = [];
    if (!has("cmd") && !has("ctrl") && !has("alt") && !/^f\d+$/.test(key)) r.error = "Use ⌘, ⌃ or ⌥ with a key.";
    else if (reservedWhy(s)) r.error = `${keycapsOf(s).join("")} ${reservedWhy(s)}.`;
    else {
      const others = (this.taken.get(s) ?? []).filter((x) => x.action !== r.item.bind);
      const theirs = others.find((x) => x.section === "terminal");
      if (theirs) r.error = `${keycapsOf(s).join("")} is ${this.actionName(theirs.action)} in terminals, a key of yours that stays.`;
      else if (others.length) r.conflicts = others;
      else if ((this.taken.get(s) ?? []).length) r.error = "That is already its shortcut.";
      else return this.saveKey(r.item, s, cx);
    }
    cx.notify();
  }

  captureKeys(on) {
    if (Boolean(on) === Boolean(this.capturing)) return Promise.resolve();
    this.capturing = Boolean(on);
    return this.setkey([on ? "capture" : "release"]).catch(() => {});
  }

  saveKey(item, stroke, cx) {
    cx.spawn(async (cx) => {
      try {
        await this.setkey(["set", stroke, item.bind]);
      } catch (err) {
        if (this.rec) { this.rec.error = `Couldn't save: ${String(err?.message ?? err).slice(0, 80)}`; cx.notify(); }
        return;
      }
      notify({ title: "Shortcut set", body: `${keycapsOf(stroke).join("")}  ${item.label}`, level: "success", timeout: 2500 });
      this.wrote(item.bind, stroke);
      this.capturing = false;
      this.togglePanel(null, cx);
    });
  }

  removeKey(item) {
    return this.setkey(["unset", item.bind])
      .then(() => { this.wrote(item.bind); notify({ title: "Shortcut removed", body: item.label, level: "success", timeout: 2500 }); })
      .catch(() => notify({ title: "Couldn't remove the shortcut", body: item.label, level: "error" }));
  }

  async close() {
    if (!this.capturing) return;
    this.setkey = setkeys();
    await this.captureKeys(false);
  }

  light(i) { this.at = i; this.lit = null; }
  litRow(items) {
    const was = this.lit, i = was && (this.at !== null || this.awayMoved()) ? items.findIndex((r) => rowId(r) === was.id) : -1;
    return i >= 0 ? i : litOf(this.at, items);
  }
  awayMoved() { return Boolean(this.lit) && this.lit.away !== this.awayNames; }

  afterDraw(cx, fn) {
    this.later = fn;
    if (this.queued) return;
    this.queued = true;
    afterDraw(cx, () => { this.queued = false; this.later?.(); });
  }

  items(given) {
    const ctx = given ?? lists();
    const q = this.filter.toLowerCase(), ps = ctx.panes, all = ctx.terminals, ags = ctx.agents, ms = machines(), every = spaces();
    const away = awayOf(ms), sp = every.filter((s) => !away.has(s.machine ?? null));
    this.away = away;
    this.awayNames = JSON.stringify([...away]);
    const name = namer({ terminals: all, agents: ags, spaces: every }), kids = subAgents(ags, all);
    const sessions = sessionStatuses({ spaces: sp, panes: ps, terminals: all, machines: ms });
    const mine = every.find((s) => s.active)?.machine ?? null;
    const rank = (s) => (s.active ? 0 : (s.machine ?? null) === mine ? 1 : 2);
    const rows = spaceOrder(sp, shared(ORDER_KEY)).sort((a, b) => rank(a) - rank(b)).flatMap((s) => s.tabs.flatMap((c) =>
      ((tp) => {
        if (!tp.length) return [];
        const isAgent = (p) => ctx.index.byPane.has(p.pane);
        const p = (c.active && tp.find((x) => x.focused)) || tp.find(isAgent) || tp[0];
        const under = tp.flatMap((x) => (x.terminal ? kids(x.terminal) : []));
        const status = sessions.get(c.id) ?? null;
        return [{
          key: `pane:${p.pane}`, p, s, label: c.named ? c.name : name(p), program: programOf(p), team: under.length, under,
          subs: tp.flatMap((x) => (x.terminal ? descendants(all, x.terminal) : [])),
          terms: tp.map((x) => x.terminal).filter(Boolean),
          here: s.active && c.active, status,
          words: [s.name, s.machine ?? "", c.named ? c.name : "", ...tp.flatMap((x) => [name(x), programOf(x)?.name ?? "", x.program?.key ?? "", (x.cwd ?? "").split(/[\\/]/).pop()])],
        }];
      })(ctx.index.byTab.get(c.id) ?? [])));
    const left = q ? null : shared("kchg-picker.back") ?? null;
    const back = left !== null && left !== focused()?.pane ? rows.find((r) => r.p.pane === left) ?? null : null;
    const cmds = commandItems().map((x) => ({ ...x, urgency: 4 }));
    if (q) {
      const ses = rows.map((r) => ({ r, sc: score(r.label, r.words, q) })).filter((x) => x.sc !== null);
      const com = cmds.map((r) => ({ r, sc: score(r.label, r.words, q) })).filter((x) => x.sc !== null);
      return [...ses, ...com].sort((a, b) => a.sc - b.sc).map((x) => x.r);
    }
    const found = rows;
    const urgency = (r) => r.status === "blocked" ? 0 : r.status === "working" ? 1
      : r.status === "done" ? 2 : 3;
    const pins = shared("agents.pins") ?? [];
    const pinAt = (r) => Math.min(...(r.terms ?? []).map((a) => pins.indexOf(a)).filter((i) => i >= 0), Infinity);
    for (const r of found) { r.pinned = pinAt(r) < Infinity; const u = urgency(r); r.urgency = r.pinned && u !== 0 ? -1 : u; }
    const pinned = found.filter((r) => r.urgency === -1).sort((a, b) => pinAt(a) - pinAt(b));
    const needs = found.filter((r) => r.urgency === 0);
    const changed = (r) => r.s.tabs.find((c) => c.id === r.p.tab)?.changed_at ?? 0;
    const hot = found.filter((r) => r.urgency > 0 && r.urgency < 3)
      .sort((a, b) => a.urgency - b.urgency || (a.urgency === 2 ? changed(b) - changed(a) : 0));
    const visits = shared("visit.at") ?? {}, seenAt = (r) => visits[r.p.pane] ?? 0;
    const backRow = back && back.urgency === 3 && !back.pinned ? { ...back, key: `back:${back.p.pane}`, back: true, urgency: 3 } : null;
    const rest = found.filter((r) => r.urgency === 3 && r !== back).sort((a, b) => seenAt(b) - seenAt(a));
    return [...needs, ...pinned, ...hot, ...(backRow ? [backRow] : []), ...rest, ...cmds.filter((x) => x.fav)];
  }

  choose(item) {
    if (!item) return;
    closeOverlay(props().overlay);
    if (item.cmd) return item.run();
    const from = focused()?.pane;
    if (from && item.p.pane !== from) setShared("kchg-picker.back", from);
    focusPane(item.p.pane);
  }

  commandRow(item, i, lit) {
    const t = theme(), on = lit === i, caps = keycapsOf(this.bound.get(item.bind));
    return h_flex().id(item.key).w_full().h(ROW).px(8).py(6).gap(8).rounded(6).items_center().flex_none()
      .role("button").accessibility_label(item.label)
      .when(on, (el) => el.bg(t.selected))
      .on_hover((over, cx) => { if (over && lit !== i) { this.light(i); cx.notify(); } })
      .on_click(() => this.choose(item))
      .child(h_flex().w(16).h(20).pt(2).self_start().flex_none().items_center().justify_center()
        .child(svg(`mods/kchg-picker/icons/${item.icon}.svg`).size(16).text_color(on ? t.foreground : t.muted)))
      .child(v_flex().flex_1().min_w(0)
        .child(div().truncate().text_color(t.foreground).child(item.label))
        .child(div().truncate().text_size(12).line_height("16px").text_color(t.dim).child(`${item.app} · Command`)))
      .when(caps.length > 0, (el) => el.child(keycaps(t, caps, "md")));
  }

  row(item, i, ps, lit) {
    if (item.cmd) return this.commandRow(item, i, lit);
    const t = theme(), on = lit === i, s = item.s, st = item.status;
    const ctx = this.ctx ?? lists();
    const big = st === "working" || st === "blocked" || st === "done" ? st : null;
    const mark = big ? div().w(BIG_COL).flex_none().flex().items_center().justify_center().child(statusSprite(big, item.s?.tabs?.find((c) => c.id === item.p.tab)?.changed_at ?? null)) : null;
    const ag = item.p?.terminal ? ctx.agents.find((a) => a.address === item.p.terminal) : null;
    const kind = ag && faceKind(ag.app, ag.program ?? item.program);
    const h = home(), cwd = String(item.p?.cwd ?? "");
    const folder = !cwd ? "" : cwd === h ? "~" : cwd.startsWith(h + "/") ? `~${cwd.slice(h.length)}` : cwd;
    const prog = item.program;
    const marks = paneMarks(t, item.p?.tab, FACE_SIZE.md, null, null, ctx, STACK_TIGHT);
    const look = (marks.length > 1 ? markStack(marks, FACE_SIZE.md, STACK_TIGHT) : null)
      ?? (kind ? face(agentKey(ag, ctx.agents, ctx.terminals), kind, FACE_SIZE.md, ctx.faces) : null)
      ?? div().size(FACE_SIZE.md).flex_none().flex().items_center().justify_center().child(prog?.shell || !prog
        ? shellMark(FACE_SIZE.md)
        : sessionMark(prog, FACE_SIZE.md));
    return h_flex().id(item.key).w_full().h(ROW).px(8).py(6).gap(8).rounded(6).items_center().flex_none()
      .role("button").accessibility_label(item.back ? `Back to ${item.label}` : item.label)
      .when(on, (el) => el.bg(t.selected))
      .on_hover((over, cx) => { if (over && lit !== i) { this.light(i); cx.notify(); } })
      .on_click(() => this.choose(item))
      .on_mouse_down("right", (e, cx) => { cx.stop_propagation(); this.light(i); this.panel = null; this.togglePanel(item, cx); })
      .child(look)
      .child(v_flex().flex_1().min_w(0)
        .child(h_flex().min_w(0).gap(6).items_center()
          .child(div().min_w(0).truncate().text_color(t.foreground).when(Boolean(item.here), (d) => d.font_medium()).child(item.label))
          .when(!kind && Boolean(item.program?.name) && !item.program?.shell, (el) => el.child(div().flex_none().text_size(12).text_color(t.dim).child(item.program.name)))
          .when(Boolean(item.subs?.length), (el) => el.child(markStack(item.subs.map((k) => agentFace({ address: k.address }, FACE_SIZE.sm, ctx) ?? sessionMark(k.program, FACE_SIZE.sm)), FACE_SIZE.sm, STACK_TIGHT))))
        .child(h_flex().min_w(0).gap(4).items_center().text_size(12).line_height("16px").text_color(t.dim)
          .child(div().min_w(0).truncate().child(folder || s.name))
          .when(Boolean(s.machine), (el) => el.child(div().flex_none().child("·"))
            .child(svg("mods/kchg-picker/icons/server.svg").size(12).flex_none().text_color(t.muted))
            .child(div().flex_none().text_color(t.muted).child(s.machine)))))
      .when(this.flash?.key === item.key, (el) => el.child(div().flex_none().px(6).rounded(4).bg(kbFill(t)).text_size(11).font_medium().text_color(t.accent).child(this.flash.text)))
      .when(Boolean(mark), (el) => el.child(mark))
      .when(Boolean(item.back), (el) => el.child(div().flex_none().text_size(12).font_medium().text_color(t.muted).child("↩ Back")));
  }

  actionsFor(r) {
    if (!r) return [];
    if (r.cmd) {
      const now = this.bound.get(r.bind);
      return [
        { id: "run", icon: `mods/kchg-picker/icons/arrow-right.svg`, label: "Run Command", keys: ["↵"], hit: () => false },
        { id: "setkey", section: "Shortcut", icon: `mods/kchg-picker/icons/keyboard.svg`, label: now ? "Change Shortcut…" : "Set Shortcut…",
          hint: now ? keycapsOf(now).join("") : "", keys: [], hit: () => false },
        ...(now && (this.fromLayout.has(r.bind)) ? [{ id: "unkey", section: "Shortcut", icon: `mods/kchg-picker/icons/x.svg`, label: "Remove Shortcut", danger: true, keys: [], hit: () => false }] : []),
      ];
    }
    const bare = String(r.p.terminal ?? "").split("/").pop();
    const remote = r.s.machine ?? null;
    const here = remote ? `${remote}/${bare}` : bare;
    const cwd = r.p.cwd ?? "";
    const card = [
      `Session: ${r.label} (${r.s.name}${remote ? ` · ${remote}` : ""})`,
      `hc address: ${here}`,
      cwd ? `Folder: ${cwd}` : null,
      `Talk to it: hc send ${here} "message"`,
    ].filter(Boolean).join("\n");
    const I = (n) => `mods/kchg-picker/icons/${n}.svg`;
    const list = [{ id: "go", icon: I("arrow-right"), label: "Go to Session", keys: ["↵"], hit: (e) => false }];
    if (bare) list.push(
      { id: "card", section: "Copy", icon: I("id-card"), label: "Copy Session Card", hint: "Includes hc send; paste into another session", keys: ["⌘", "↵"], copy: card,
        hit: (e) => e.key === "enter" && e.modifiers.platform && !e.modifiers.shift },
      { id: "addr", section: "Copy", icon: I("at-sign"), label: "Copy Address", hint: here, keys: ["⌘", "⇧", "C"], copy: here,
        hit: (e) => e.key === "c" && e.modifiers.platform && e.modifiers.shift && !e.modifiers.alt },
      ...([]),
      { id: "send", section: "Copy", icon: I("send"), label: "Copy hc send Command", hint: `hc send ${here} ""`, keys: ["⌘", "⇧", "E"], copy: `hc send ${here} ""`,
        hit: (e) => e.key === "e" && e.modifiers.platform && e.modifiers.shift });
    if (bare && agents().some((a) => a.address === here)) list.push(
      { id: "kc-open", section: "Ka-Chat", icon: I("message-square"), label: "Open in Ka-Chat", keys: [], chat: `kchg-heading.chat:${here}`, hit: () => false });
    if (cwd) list.push({ id: "cwd", section: "Copy", icon: I("folder"), label: "Copy Folder Path", hint: cwd.replace(/^\/Users\/[^/]+/, "~"), keys: ["⌘", "⇧", "F"], copy: cwd,
      hit: (e) => e.key === "f" && e.modifiers.platform && e.modifiers.shift });
    if (r.terms?.length) {
      const on = (shared("agents.pins") ?? []).some((a) => r.terms.includes(a));
      list.push({ id: "pin", section: "Pin", icon: I(on ? "pin-off" : "pin"), label: on ? "Unpin" : "Pin to Top", hint: on ? "" : "Shows under PINNED", keys: ["⌘", "⇧", "P"],
        hit: (e) => e.key === "p" && e.modifiers.platform && e.modifiers.shift && !e.modifiers.alt });
      if (on) list.push(
        { id: "pinup", section: "Pin", icon: I("arrow-up"), label: "Move Pin Up", keys: ["⌃", "⌘", "↑"], hit: (e) => e.key === "up" && e.modifiers.platform && e.modifiers.control });
    }
    list.push({ id: "close", section: "Danger", icon: I("x"), label: "Close Tab", danger: true, keys: ["⌃", "D"],
      hit: (e) => e.key === "d" && e.modifiers.control });
    return list;
  }

  shownActions() {
    const q = this.aq.trim().toLowerCase();
    return this.actionsFor(this.panel).filter((a) => !q || `${a.label} ${a.hint ?? ""}`.toLowerCase().includes(q));
  }

  act(a, r, cx) {
    if (!a || !r) return;
    if (a.id === "setkey") { this.rec = { item: r, stroke: null, conflicts: null, error: null }; this.captureKeys(true); this.aInput.set_value?.(""); this.recHandle.focus();
      cx?.timer.after(40, (cx) => { this.recHandle.focus(); cx.notify(); });
      return cx?.notify(); }
    if (a.id === "pin" || a.id === "pinup") {
      const pins = [...(shared("agents.pins") ?? [])], on = pins.some((x) => r.terms.includes(x));
      let said;
      if (a.id === "pin") { setShared("agents.pins", on ? pins.filter((x) => !r.terms.includes(x)) : [...pins, r.terms[0]]); said = on ? "Unpinned" : "Pinned"; }
      else {
        const i = pins.findIndex((x) => r.terms.includes(x)), away = awayOf(machines()), j = pins.slice(0, Math.max(0, i)).map((x) => !onAway(away, x)).lastIndexOf(true);
        if (i < 0 || j < 0) said = "Already first";
        else { pins.splice(j, 0, ...pins.splice(i, 1)); setShared("agents.pins", pins); said = "Moved up"; }
      }
      this.flash = { key: r.key, text: said };
      cx?.timer.after(1600, (cx) => { if (this.flash?.key === r.key && this.flash.text === said) { this.flash = null; cx.notify(); } });
      if (this.panel) this.togglePanel(null, cx);
      const at = this.items().findIndex((x) => x.key === r.key);
      if (at >= 0) this.light(at);
      cx?.timer.after(16, (cx) => { this.input.focus(); cx.notify(); });
      return cx?.notify();
    }
    const id = props().overlay;
    const work = a.id === "unkey" ? () => this.removeKey(r) : a.copy !== undefined ? () => copyText(a.copy) : null;
    if (work) {
      if (this.leaving) return;
      this.leaving = true;
      return work().then(() => closeOverlay(id));
    }
    closeOverlay(id);
    if (a.chat) return run(a.chat);
    if (a.id === "go" || a.id === "run") return this.choose(r);
    if (a.id === "close") return run(`kchg-tabs.close-tab:${r.p.tab}`);
  }

  togglePanel(r, cx) {
    if (this.rec) { this.rec = null; this.captureKeys(false); }
    this.panel = this.panel ? null : r ?? null;
    this.panelAt = 0;
    this.aq = "";
    this.aInput.set_value?.("");
    (this.panel ? this.aInput : this.input).focus();
    cx?.notify();
  }

  drawRecorder() {
    const t = theme(), r = this.rec, holding = (r.held ?? []).length > 0;
    const caps = holding ? [...r.held, ""] : r.stroke ? keycapsOf(r.stroke) : [];
    const big = keycaps(t, caps, "lg");
    const used = (r.conflicts ?? []).map((x) => `${this.actionName(x.action)}${x.section === "terminal" ? " (in terminals)" : x.section === "global" ? " (everywhere)" : ""}`);
    const line = holding ? div().text_color(t.dim).child("…and a key.")
      : r.error ? div().text_color(statusColor(t, "blocked", t.ansi1)).child(r.error)
      : used.length ? div().text_color(t.ansi3 ?? t.foreground).child(`Already used by ${used.join(", ")}. ${r.conflicts.some((x) => x.section !== "global") ? "Replace it?" : "Use it here instead?"}`)
      : div().text_color(t.dim).child(r.stroke ? "" : "Press the keys you want, e.g. ⌥⌘N.");
    const now = this.bound.get(r.item.bind);
    const head = div().px(12).pt(8).pb(8).text_size(12).text_color(t.dim).truncate().child(`Set Shortcut · ${r.item.label}`);
    const body = v_flex().flex_none()
      .child(v_flex().h(92).mx(10).my(8).gap(10).rounded(8).items_center().justify_center().bg(t.hover)
        .child(caps.length ? big : div().text_size(14).text_color(t.muted).child("Recording…"))
        .child(div().px(12).text_size(12).text_center().child(line)))
      .child(h_flex().h(36).px(12).gap(12).items_center().justify_between().border_t(1).border_color(t.border).text_size(12).text_color(t.muted)
        .child(div().truncate().child(now ? `Now ${keycapsOf(now).join("")}` : "No shortcut yet"))
        .child(h_flex().gap(10).items_center()
          .when(Boolean(used.length && !r.error), (el) => el.child(h_flex().gap(6).items_center().text_color(t.foreground).child("Replace").child(keycaps(t, ["↵"]))))
          .child(h_flex().gap(6).items_center().child("Cancel").child(keycaps(t, ["esc"])))));
    return actionCard(t, { head, body, place: (card) => card.right(10).bottom(54).w(380)
      .track_focus(this.recHandle)
      .on_key_down((e, cx) => { cx.stop_propagation(); this.recordKey(e, cx); })
      .on_modifiers_changed((e, cx) => {
        const m = e.modifiers ?? {};
        this.rec.held = [m.control && "⌃", m.alt && "⌥", m.shift && "⇧", m.platform && "⌘"].filter(Boolean);
        cx.notify();
      })
      .on_mouse_down("left", (_e, cx) => { cx.stop_propagation(); this.recHandle.focus(); }) });
  }

  drawPanel() {
    if (this.rec) return this.drawRecorder();
    const t = theme(), acts = this.shownActions(), pat = Math.min(this.panelAt, Math.max(0, acts.length - 1));
    return actionCard(t, {
      head: div().px(12).pt(8).pb(8).text_size(12).text_color(t.dim).truncate()
        .child(this.panel.cmd ? `${this.panel.label} · ${this.panel.app}` : `${this.panel.label} · ${this.panel.s.name}${this.panel.s.machine ? ` · ${this.panel.s.machine}` : ""}`),
      body: v_flex().flex_none().p(4).children(actionRows(t, acts, pat, {
        onHover: (i, cx) => { this.panelAt = i; cx.notify(); }, onPick: (a, cx) => this.act(a, this.panel, cx) })),
      search: this.aInput,
      onJump: (where, cx) => { this.panelAt = where === "first" ? 0 : Math.max(0, acts.length - 1); cx.notify(); },
      place: (card) => card.right(10).bottom(54).w(380).on_mouse_down("left", (_e, cx) => cx.stop_propagation()),
    });
  }

  grouped(items, ps, at, seen, cx) {
    const t = theme();
    const HEAD = 26;
    const GAP = SECTION_GAP;
    const GROUPS = { [-1]: ["PINNED", t.accent], 0: ["NEEDS YOU", statusColor(t, "blocked", t.ansi1)], 1: ["WORKING", statusColor(t, "working", t.accent)], 2: ["DONE", statusColor(t, "done")], 3: ["OTHERS", t.dim], 4: ["COMMANDS", t.dim] };
    const entries = [];
    const grouping = !this.filter && (items.some((r) => r.urgency < 3) || items.some((r) => r.cmd));
    items.forEach((r, i) => {
      if (grouping && (i === 0 || items[i - 1].urgency !== r.urgency)) {
        const n = items.filter((x) => x.urgency === r.urgency).length;
        entries.push({ head: GROUPS[r.urgency ?? 3], n, gap: i > 0 ? GAP : 0 });
      }
      entries.push({ i });
    });
    const off = [];
    let y = 0;
    const tall = (e) => (e.head ? HEAD + e.gap : ROW);
    for (const e of entries) { off.push(y); y += tall(e); }
    const total = y, max = Math.max(0, total - seen);
    const atE = entries.findIndex((e) => e.i === at);
    let top = Math.max(0, Math.min(this.gTop ?? 0, max));
    if (atE >= 0 && !this.gWheeled) {
      const from = entries[atE - 1]?.head ? off[atE - 1] : off[atE];
      top = Math.max(0, Math.min(top, from), off[atE] + ROW - seen);
    }
    this.afterDraw(cx, () => { this.gWheeled = false; this.gTop = top; });
    const drawn = [];
    entries.forEach((e, k) => {
      const h = tall(e);
      if (off[k] + h <= top || off[k] >= top + seen) return;
      const el = e.head
        ? div().id(`head:${e.head[0]}`).h(h).pt(e.gap).child(sectionHead(t, { id: `head-${e.head[0]}`, name: e.head[0], color: e.head[1] ?? t.dim, count: e.n }))
        : this.row(items[e.i], e.i, ps, at);
      drawn.push(el.absolute().left(0).right(0).top(off[k] - top));
    });
    return div().id("picker-rows").relative().overflow_hidden().flex_none().h(seen)
      .on_scroll_wheel((e, cx) => {
        cx.stop_propagation();
        const next = Math.max(0, Math.min(top - e.delta.y / (Number(settings()?.zoom) || 1), max));
        if (next === top) return;
        this.gTop = next;
        this.gWheeled = true;
        cx.notify();
      })
      .children(drawn)
      .when(top > 1, (el) => el.child(edgeFade(t.popover, "top", FADE.top)));
  }

  render(cx) {
    if (this.off) return div();
    return guarded(this, cx, "kchg-picker", () => this.draw(cx));
  }
  draw(cx) {
    animReset();
    this.ctx = lists();
    const t = theme(), ps = this.ctx.panes;
    drawLap(this, "lists");
    const items = this.items(this.ctx);
    drawLap(this, "items");
    const at = this.litRow(items);
    if (this.at !== null || this.awayMoved()) this.at = at;
    this.lit = { id: rowId(items[at]), away: this.awayNames };
    const open = this.panel, orphan = Boolean(open?.s) && this.away.has(open.s.machine ?? null);
    if (orphan) afterDraw(cx, (cx) => { if (this.panel === open) this.togglePanel(null, cx); });
    const z = Number(settings()?.zoom) || 1, vp = globalThis.window?.viewport_size?.();
    const win = vp ? { w: Math.floor((vp.width * 0.99) / z), h: Math.floor((vp.height * 0.99) / z) } : { w: 1200, h: 800 };
    const box = cardSize(win);
    const listMax = box.h - CHROME;
    const card$1 = focusRoot(this, card(v_flex().id("picker").relative().w(box.w).h(box.h).min_h(0), t).text_size(13).line_height("18px")
      .on_key_down((e, cx) => {
        const isK = e.key === "k" && e.modifiers.platform;
        if (this.rec) { cx.stop_propagation(); return this.recordKey(e, cx); }
        if (this.panel) {
          if (e.key === "escape" || isK) { cx.stop_propagation(); return this.togglePanel(null, cx); }
          const shown = this.shownActions(), mv = step(e, Math.min(this.panelAt, Math.max(0, shown.length - 1)), shown.length);
          if (mv >= 0) { this.panelAt = mv; cx.stop_propagation(); return cx.notify(); }
          const hit = this.actionsFor(this.panel).find((a) => a.hit(e));
          if (hit) { cx.stop_propagation(); return this.act(hit, this.panel, cx); }
          return;
        }
        if (e.key === "escape") return closeOverlay(props().overlay);
        if (isK && items[at]) { cx.stop_propagation(); return this.togglePanel(items[at], cx); }
        const hit = items[at] && this.actionsFor(items[at]).find((a) => a.hit(e));
        if (hit) { cx.stop_propagation(); return this.act(hit, items[at], cx); }
        const to = step(e, at, items.length);
        if (to >= 0) this.light(to);
        else return;
        cx.stop_propagation();
        cx.notify();
      })
      .child(jumpBox(h_flex().h(36).my(6).flex_none().pl(18).pr(20).gap(8).items_center(), (where, cx) => {
        if (this.panel || this.rec || !items.length) return;
        this.light(where === "first" ? 0 : items.length - 1);
        cx.notify();
      })
        .child(svg("mods/kchg-picker/icons/search.svg").size(16).flex_none().text_color(t.dim))
        .child(Input.new(this.input).flex_1().h_full().text_size(13).text_color(t.foreground)))
      .child(div().flex_none().mt(8).mb(8).px(8)

        .when(items.length > 0, (el) => el.child(this.grouped(items, ps, at, listMax, cx)))
        .when(items.length === 0, (el) => el.child(div().h(listMax).flex().items_center().justify_center().text_color(t.dim).child("No matches"))))
      .child(cardFoot(t).justify_between().font_medium().text_color(t.muted)
        .child(h_flex().gap(12).items_center().child(keyHint(t, "Navigate", ["↑", "↓"])))
        .child(h_flex().gap(10).items_center()
          .child(keyHint(t, items[at]?.cmd ? "Run Command" : "Go to Session", ["↵"], t.foreground))
          .child(div().w(1).h(16).bg(t.border))
          .child(h_flex().id("picker-actions").gap(6).px(6).rounded(6).items_center().text_size(12).cursor_pointer()
            .when(Boolean(this.panel), (el) => el.bg(t.hover))
            .hover((st) => st.bg(t.hover))
            .on_click((_e, cx) => this.togglePanel(items[at], cx))
            .child(div().text_color(t.foreground).child("Actions"))
            .child(keycaps(t, ["⌘", "K"], "md")))))
      .when(Boolean(this.panel) && !orphan, (el) => el.child(this.drawPanel())));
    const out = div().id("picker-window").w(win.w).h(win.h).relative()
      .on_mouse_down("left", () => closeOverlay(props().overlay))
      .child(div().absolute().left(box.left).top(box.top).w(box.w).h(box.h)
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .child(card$1));
    this.drawRows = items.length;
    return out;
  }
}

export { cardSize, Picker as default, litOf };
