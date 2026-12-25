// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
import { FACE_SIZE, statusLight } from './marks.js';
import { View, svg, div } from 'gpui-kit';
import { h_flex, Popup } from 'gpui-base';
import { edgeFade } from './fade.js';
import { props, nextCommand, run, notify, spaces, panes, terminals, focused, theme, window, layout, settings, openOverlay } from 'herdr';
import { namer, programOf } from './name.js';
import { sessionStatuses } from './tree.js';
import { tip, glow } from './tip.js';
import { detailsCard, detailsLine, detailsWatch, detailsFor, detailsAt } from './details.js';
import { programIcon } from './program.js';
import { lists, markStack, stackWidth, STACK_ROOMY, paneMarks } from './faces.js';
import { stopsInit, within, stop, stopsEnd, focusRoot } from './focus.js';
import { sidebarParts } from './sidebar.js';
import { navigation } from './navigation.js';
import { openRename } from './rename.js';
import { inPocket } from './mode.js';
import { afterDraw } from './afterdraw.js';
import { stripAt, PLUS_W, tabWidths, TAB_MIN, TAB_GAP, stripLength } from './strip.js';
import { wheelStep } from './wheel.js';
import { newTab } from './project.js';
import { guard } from './drawguard.js';

const solid = (over, base) => {
  const hex = (x) => String(x ?? "").replace("#", ""), o = hex(over), b = hex(base);
  if (o.length < 8 || b.length < 6) return `#${(o || b || "1e1e2e").slice(0, 6)}`;
  const a = parseInt(o.slice(6, 8), 16) / 255, ch = (i) => Math.round(parseInt(o.slice(i, i + 2), 16) * a + parseInt(b.slice(i, i + 2), 16) * (1 - a));
  return `#${[0, 2, 4].map((i) => ch(i).toString(16).padStart(2, "0")).join("")}`;
};

const vaultShown = () => sidebarParts(layout()).stack?.active === "inbox";

const mark = (t, s, since = null) => statusLight(s === "working" || s === "blocked" ? s : "done", 1, since);

function barMarks({ spaces, panes, terminals }) {
  const sessions = sessionStatuses({ spaces, panes, terminals }), out = new Map();
  for (const s of spaces) for (const c of s.tabs ?? []) {
    const st = sessions.get(c.id) ?? null;
    out.set(c.id, st === "working" ? null : st);
  }
  return out;
}

const WORDS = { working: "Working", blocked: "Needs you", done: "Done" };
const TAB_CHROME = 57, TAB_CHROME_BARE = 39;

const lit = (view, id, color = theme().dim) => (view.hot === id ? theme().foreground : color);

const leadOf = (mine) => mine.find(p => p.status != null) ?? mine.find(p => p.focused) ?? mine[0];
const tabIds = () => new Set(spaces().flatMap((s) => (s.tabs ?? []).map((c) => c.id)));
function forget(view, alive) {
  for (const map of [view.born, view.nameW]) if (map) for (const id of Object.keys(map)) if (!alive.has(id)) delete map[id];
}
const nameOf = (c, lead, name) => c.named ? c.name : lead ? name(lead) : "Terminal";

class Tabs extends View {
  init(_props, cx) {
    this.pressed = null;
    this.over = null;
    this.strip = 0;
    this.nameW = {};
    this.wheel = {};
    this.born = null;
    this.navigation = navigation((cx) => {
      this.overTab = this.hot = null;
      detailsFor(this, null, cx);
      cx.notify();
    });
    this.dragKeys = cx.focus_handle();
    if (!props()?.part) { const watch = (cx) => cx.timer.after(1000, (cx) => { if (inPocket()) this.hidden = true; watch(cx); }); watch(cx); }
    if (props()?.part !== "measure") stopsInit(this, cx);
    if (!props()?.part) cx.spawn(async (cx) => {
      for (;;) {
        const command = await nextCommand();
        try {
          if (command === "sidebar") run("layout.select", { stack: "sidebar-lists", child: vaultShown() ? "lists" : "inbox" });
          else await this.navigation.handle(command, cx);
        } catch (e) {
          notify({ title: "Couldn't do that", body: String(e?.message ?? e).slice(0, 120), level: "error" });
        }
      }
    });
  }

  afterDraw(cx, shown, strip) {
    this.pending = { shown, strip };
    if (this.queued) return;
    this.queued = true;
    afterDraw(cx, () => {
      this.queued = false;
      const { shown, strip } = this.pending;
      if (this.born === null) this.born = Object.fromEntries(shown.map((c) => [c.id, 0]));
      else for (const c of shown) if (!(c.id in this.born)) this.born[c.id] = Date.now();
      forget(this, tabIds());
      if (this.hot?.startsWith("close-") && !shown.some(c => this.hot === `close-${c.id}`)) this.hot = null;
      this.strip = strip.strip;
      this.revealed = strip.revealed;
      if (!props()?.part) {
        if (this.hidden && !inPocket()) { this.hidden = false; this.navigation.resume(); }
        this.navigation.track();
      }
    });
  }

  stripOf(shown, widths) {
    const walked = shown.findIndex(c => within(this, [`tab-${c.id}`, `close-${c.id}`]));
    const i = walked >= 0 ? walked : shown.findIndex(c => c.active);
    return stripAt({ strip: this.strip, revealed: this.revealed }, shown, widths, Math.max(0, (this.room ?? 0) - PLUS_W), i, shown.every(c => this.nameW[c.id]?.w));
  }

  sidebarToggle(t, stopPress) {
    const sp = spaces(), ps = panes(), sessions = sessionStatuses({ spaces: sp, panes: ps, terminals: terminals() });
    const each = sp.flatMap((s) => s.tabs ?? []).map((c) => sessions.get(c.id) ?? null);
    const counts = ["blocked", "working", "done"].map(s => [s, each.filter(x => x === s).length]).filter(([, n]) => n > 0);
    const words = { blocked: "needing you", working: "working", done: "done" };
    const summary = counts.map(([s, n]) => `${n} ${words[s]}`).join(" · ");
    return tip(this, t, "sidebar-toggle", "Show sidebar", stop(this, t, "sidebar-toggle", h_flex().id("sidebar-toggle").h(28).px(6).mr(8).gap(8).flex_none().items_center().rounded(8)
      .text_size(12).text_color(lit(this, "sidebar-toggle")).hover(s => s.bg(t.hover)).on_hover(glow(this, "sidebar-toggle"))
      .role("button").accessibility_label(summary ? `Show sidebar, ${summary}` : "Show sidebar")
      .on_mouse_down("left", stopPress).on_click(() => { this.hot = null; run("layout.toggle", { id: "sidebar" }); })
      .child(svg("mods/kchg-tabs/icons/panel-left.svg").size(16).flex_none())
      .children(counts.map(([s, n]) => h_flex().id(`agents-${s}`).gap(4).items_center().child(mark(t, s)).child(div().text_color(t.muted).child(String(n))))), 8), { action: "layout.toggle:sidebar", below: true });
  }

  close() {
    stopsEnd(this);
  }

  endDrag() {
    const moved = this.over !== null;
    this.pressed = this.over = null;
    const back = moved ? focused() : null;
    if (back?.pane) run("pane.focus", { pane: back.pane });
    else if (back?.terminal) run("pane.focus", { terminal: back.terminal });
  }

  render(cx) {
    if (props()?.part === "measure") return div().id("bar-measure").size_full();
    const t = theme(), w = window();
    const stopPress = (_e, cx) => cx.stop_propagation();
    const button = (id, glyph, label, action, key, size = 24) => tip(this, t, id, label, stop(this, t, id, div().id(id).size(size).flex_none().flex().items_center().justify_center().rounded(8).text_color(lit(this, id)).hover(s => s.bg(t.hover)).on_hover(glow(this, id))
      .role("button").accessibility_label(label)
      .on_mouse_down("left", stopPress).on_click(action).child(glyph), 8), { action: key, below: true });
    const space = spaces().find(p => p.active);
    const shown = this.navigation.tabs();
    const ps = panes(), tabName = namer();
    const marks = barMarks({ spaces: spaces(), panes: ps, terminals: terminals() });
    const markOf = (c) => marks.get(c.id) ?? null;
    const litPane = focused()?.pane ?? null;
    const ctx = lists();
    const marksOf = new Map();
    const facesOf = (c) => {
      let m = marksOf.get(c.id);
      if (!m) { m = paneMarks(t, c.id, FACE_SIZE.sm, c.active ? litPane : null, null, ctx, STACK_ROOMY); marksOf.set(c.id, m); }
      return m;
    };
    const faceSlot = (c) => Math.max(FACE_SIZE.sm, stackWidth(Math.min(STACK_ROOMY, facesOf(c).length), FACE_SIZE.sm));
    const chromeOf = (c) => (markOf(c) != null ? TAB_CHROME : TAB_CHROME_BARE) + faceSlot(c) - FACE_SIZE.sm;
    const labelOf = (c) => { const n = nameOf(c, leadOf(ps.filter(p => p.tab === c.id)), tabName); return c.zoomed ? `${n} Z` : n; };
    const nameWidth = (c) => { const l = labelOf(c), m = this.nameW[c.id]; return m && m.label === l ? m.w : [...l].reduce((w, ch) => w + (ch.codePointAt(0) > 0x2e80 ? 12 : 7.2), 0); };
    const widths = tabWidths(shown, (c) => Math.max(TAB_MIN, Math.ceil(nameWidth(c)) + chromeOf(c)), this.room);
    const strip = this.stripOf(shown, widths);
    const hotGone = this.hot?.startsWith("close-") && !shown.some(c => this.hot === `close-${c.id}`);
    this.afterDraw(cx, shown, strip);
    const pressedAt = shown.findIndex(c => c.id === this.pressed);
    const item = (c, i) => {
      const lead = leadOf(ps.filter(p => p.tab === c.id));
      const program = lead && programOf(lead);
      const name = nameOf(c, lead, tabName);
      const status = markOf(c), label = c.zoomed ? `${name} Z` : name;
      const tabId = `tab-${c.id}`, closeId = `close-${c.id}`;
      const over = this.overTab === c.id || within(this, [tabId, closeId]);
      const glyph = programIcon(program, 12, t.muted) ?? svg("mods/kchg-tabs/icons/terminal.svg").size(12).text_color(t.muted);
      const says = status || !(widths.get(c.id) >= Math.ceil(nameWidth(c)) + chromeOf(c));
      const cut = !(widths.get(c.id) >= Math.ceil(nameWidth(c)) + chromeOf(c));
      const tabBg = solid(c.active ? t.selected : over ? t.hover : t.chrome, t.chrome);
      const details = Popup.new(`details-${c.id}`, div()).absolute().bottom(0).left(6 + faceSlot(c) + 2 - (1 + 12)).size(1)
        .when(( (this).details === c.id && this.pressed === null) || (this).detailsOut === c.id, pop => pop.content(div().mt(4)
          .child(detailsCard(this, t, c.id, name, [status ? detailsLine(t, mark(t, status, c.changed_at), WORDS[status]) : null], { slide: "top", hide: Boolean(this.hot && !hotGone) }))));
      const tab = h_flex().id(tabId).relative().h(24).w(widths.get(c.id)).px(8).gap(2).rounded(6).items_center().flex_none().text_size(12)
        .bg(c.active ? t.selected : t.chrome).text_color(c.active || over ? t.foreground : t.muted)
        .role("button").accessibility_label(name)
        .on_hover((on, cx) => {
          if (on && Date.now() - (this.born?.[c.id] ?? 0) < 1200) return;
          if (on) { this.overTab = c.id; detailsWatch(this, c.id, cx); }
          else if (this.overTab === c.id) { this.overTab = null; detailsFor(this, null, cx); }
          cx.notify();
        })
        .when(!c.active, el => el.hover(s => s.bg(t.hover)))
        .when(pressedAt === i && this.over !== null && this.over !== c.id, el => el.opacity(0.5))
        .when(pressedAt >= 0 && this.over === c.id && pressedAt !== i, el => el.child(
          div().absolute().top(0).bottom(0).w(2).bg(t.accent)
            .when(pressedAt < i, line => line.right(0))
            .when(pressedAt > i, line => line.left(0)),
        ))
        .on_mouse_down("left", (e, cx) => { cx.stop_propagation(); detailsFor(this, null, cx); this.pressed = c.id; this.over = null; this.pressAt = e.position; if (e.click_count === 2) openRename("tab", c.id); })
        .on_mouse_move((e, cx) => {
          detailsAt(this, c.id, e);
          const held = shown.find(x => x.id === this.pressed);
          if (!held || this.over === c.id) return;
          if (this.over === null && Math.hypot(e.position.x - this.pressAt.x, e.position.y - this.pressAt.y) < 6 * settings().zoom) return;
          if (this.over === null) this.dragKeys.focus();
          this.over = c.id;
          cx.notify();
        })
        .on_mouse_up("left", (_e, cx) => {
          const from = this.pressed, to = this.over;
          if (from === null) return;
          this.endDrag();
          if (from !== to && shown.some(x => x.id === from) && shown.some(x => x.id === to)) run("tab.move", { id: from, index: shown.findIndex(x => x.id === to) + 1 });
          else if (shown.some(x => x.id === from)) run("tab.select", { id: from });
          cx.notify();
        })
        .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); detailsFor(this, null, cx); openOverlay({ mod: "kchg-menu", kind: "popup", frame: "none", at: "pointer", width: 220, props: { tab: "tab", target: { id: c.id, space: space.id } } }); })
        .child(div().id(`name-${c.id}`).absolute().top(0).left(0).h(0).overflow_hidden().whitespace_nowrap().child(label)
          .on_size_change((size, cx) => { this.nameW[c.id] = { label, w: size.width / settings().zoom }; cx.notify(); }))
        .child(h_flex().id(`label-${c.id}`).flex_1().min_w(0).h_full().gap(6).items_center()
          .on_hover((on, cx) => { detailsFor(this, on && says ? c.id : null, cx); cx.notify(); })
          .child(((fs) => fs.length
            ? markStack(fs, FACE_SIZE.sm, STACK_ROOMY)
            : div().size(16).flex_none().flex().items_center().justify_center().child(glyph))(facesOf(c)))
          .child(div().relative().flex_1().min_w(0).h_full().flex().items_center().overflow_hidden().whitespace_nowrap().child(label)
            .when(cut, el => el.child(edgeFade(tabBg, "right", 36).right(0)))))
        .when(status == null && over, el => el.child(edgeFade(tabBg, "right", 40).right(22)))
        .when(status != null || over, el => el.child(((x) => status == null ? div().absolute().right(6).top(4).child(x) : x)(tip(this, t, closeId, "Close tab", div().id(closeId).size(16).flex_none().flex().items_center().justify_center().rounded(6)
          .when(status == null, x => x.bg(tabBg)).hover(s => s.bg(t.raised)).on_hover(glow(this, closeId))
          .role("button").accessibility_label(`Close ${name}`)
          .on_mouse_down("left", stopPress).on_click((_e, cx) => { cx.stop_propagation(); run(`kchg-tabs.close-tab:${c.id}`); })
          .when(over, el => el.child(svg("mods/kchg-tabs/icons/x.svg").size(12).text_color(t.foreground)))
          .when(!over && status != null, el => el.child(mark(t, status, c.changed_at)))
          .when(over, el => stop(this, t, closeId, el, 4)), { action: c.active ? "kchg-tabs.close-tab" : undefined, below: true, delay: 500 }))))
        .when([this.overTab, (this).details, (this).detailsOut].includes(c.id), el => el.child(details));
      return stop(this, t, tabId, tab, 6, { enter: () => run("tab.select", { id: c.id }) });
    };
    const root = layout(), { rail: sidebar } = sidebarParts(root);
    const lightsPadding = w?.platform === "macos" && w.titlebar === "none" && !w.fullscreen && root?.traffic_lights
      ? Math.max(8, (root.traffic_lights[0] + 64) / settings().zoom - (sidebar?.hidden ? 0 : sidebar?.size?.px ?? 0))
      : 8;
    return focusRoot(this, h_flex().size_full().min_w(0).pl(lightsPadding).pr(4).gap(4).items_center().bg(t.chrome)
      .when(this.over !== null, el => el.track_focus(this.dragKeys).on_key_down((e, cx) => {
        if (e.keystroke !== "escape" || this.over === null) return;
        cx.stop_propagation();
        this.endDrag();
        cx.notify();
      }))
      .on_mouse_up("left", (_e, cx) => { this.endDrag(); cx.notify(); })
      .on_hover((on, cx) => {
        if (on || this.pressed === null) return;
        this.endDrag();
        cx.notify();
      })
      .on_scroll_wheel((e, cx) => {
        if (Math.abs(e.delta.x) > Math.abs(e.delta.y)) { this.strip -= e.delta.x / settings().zoom; cx.notify(); return; }
        const by = wheelStep(this.wheel, e);
        if (by) this.navigation.handle(by > 0 ? "tab-next" : "tab-prev", cx).catch((err) => console.error("kchg-tabs: the wheel", err));
      })
      .when(Boolean(sidebar?.hidden), el => el.child(this.sidebarToggle(t, stopPress)))
      .child(h_flex().id("tab-scroll").flex_1().min_w(0).h_full().items_center()
        .on_size_change((size, cx) => { this.room = size.width / settings().zoom; cx.notify(); })
        .child(div().id("tab-clip").relative().min_w(0).h_full().overflow_hidden()
          .child(h_flex().id("tab-strip").flex_none().h_full().items_center().gap(TAB_GAP).relative().left(-strip.strip).children(shown.map(item)))
          .when(strip.strip > 1, el => el.child(edgeFade(t.chrome, "left", 24)))
          .when(strip.strip < stripLength(shown, widths) - Math.max(0, (this.room ?? 0) - PLUS_W) - 1, el => el.child(edgeFade(t.chrome, "right", 24).right(0))))
        .child(div().flex_none().ml(TAB_GAP + 2).child(button("tab-new", svg("mods/kchg-tabs/icons/plus.svg").size(14), "New tab", () => newTab(spaces().find(s => s.active)), "kchg-tabs.new")))));
  }
}

guard(Tabs, "kchg-tabs");

export { barMarks, Tabs as default, forget };
