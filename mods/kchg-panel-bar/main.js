// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { View, div, image, svg } from 'gpui-kit';
import { h_flex } from 'gpui-base';
import { livePings, PINGS } from './pingdata.js';
import { awayOf, onAway } from './away.js';
import { layout, shared, run, props, settings, setShared, appHome, readTextFile, writeTextFile, theme, machines, agents } from 'herdr';
import { inPocket } from './mode.js';
import { columnsInOrder, buttonsIn, dropOrder, mergeOrder, keyNumber, badgeOf } from './panelorder.js';
import { guard } from './drawguard.js';

const ITEMS = {

  "kchg-chat": { panel: "chat-panel", label: "Ka-Chat!", icon: { image: "mods/kchg-chat/logo.svg", size: 16 } },
  ...({ timed: { panel: "timed-panel", label: "Ka-Tick!", icon: { image: "mods/timed/logo.svg", size: 16 } } } ),
};
const BAR = "kchg-panel-bar", GAP = 6, PAD = 6;
const REACH = 48;
const LAYOUT = () => "ka-ching";
const PAD_R = 12;
const findNode = (n, id) => n?.id === id ? n : (n?.children ?? []).reduce((h, c) => h ?? findNode(c, id), null);
const hasMod = (n, mod) => n?.content?.mod === mod || (n?.children ?? []).some((c) => hasMod(c, mod));

class PanelBar extends View {
  init(_props, cx) {
    this.widths = {};
    this.drag = null;
    cx.timer.after(900, () => {
      const tree = layout(), body = findNode(tree, "work-body"), order = shared("kchg-panel-bar.order");
      if (!tree || !body || !order) return;
      const want = order.map((m) => ITEMS[m]?.panel).filter(Boolean);
      const next = columnsInOrder(body.children.map((c) => c.id), want);
      if (!next) return;
      const copy = JSON.parse(JSON.stringify(tree)), b2 = findNode(copy, "work-body");
      b2.children = next.map((id) => b2.children.find((c) => c.id === id));
      run("layout.set", { layout: copy });
    });
  }

  fullOrder() {
    const o = (shared("kchg-panel-bar.order") ?? props()?.order ?? []).filter((m) => ITEMS[m]);
    return [...o, ...Object.keys(ITEMS).filter((m) => !o.includes(m))];
  }

  order() { return buttonsIn(this.fullOrder(), inPocket()); }

  follow(e, cx, anywhere) {
    const d = this.drag;
    if (!d) return;
    if (anywhere && e.pressed_button !== "left") { this.drag = null; return cx.notify(); }
    const z = Number(settings()?.zoom) || 1;
    d.x = e.local_position.x / z; d.y = e.local_position.y / z;
    if (d.x0 === null) { d.x0 = d.x; d.y0 = d.y; }
    if (Math.abs(d.x - d.x0) > 4 || Math.abs(d.y - d.y0) > 4) d.moved = true;
    const h = (e.bounds?.height ?? 36 * z) / z;
    d.near = d.y > -REACH && d.y < h + REACH;
    cx.notify();
  }

  release(cx, order, pocket) {
    const drg = this.drag;
    this.drag = null;
    if (!drg) return;
    if (!drg.moved) run(pocket ? `kchg-heading.pocket:${order[drg.from]}` : "layout.toggle", pocket ? undefined : { id: ITEMS[order[drg.from]].panel });
    else if (drg.near !== false) {
      const next = dropOrder(order, drg.from, this.slot(drg.x, order));
      if (next) this.reorder(next).catch(() => { });
    }
    cx.notify();
  }

  slot(x, order) {
    const row = order.reduce((w, m) => w + (this.widths[m] ?? 90), 0) + GAP * Math.max(0, order.length - 1);
    let left = inPocket() && this.availW ? Math.max(PAD, this.availW - PAD_R - row) : PAD;
    for (let i = 0; i < order.length; i++) {
      const w = this.widths[order[i]] ?? 90;
      if (x < left + w / 2) return i;
      left += w + GAP;
    }
    return order.length;
  }

  async reorder(next) {
    const all = mergeOrder(this.fullOrder(), next);
    setShared("kchg-panel-bar.order", all);
    const path = `${appHome()}/layouts/${LAYOUT()}.json`;
    const before = await readTextFile(path);
    if (!before) return;
    const d = JSON.parse(before);
    const bar = findNode(d, BAR), body = findNode(d, "work-body");
    if (!bar || !body) return;
    bar.content.props = { ...(bar.content.props ?? {}), order: all };
    const panelOf = (m) => body.children.find((c) => hasMod(c, m));
    const panels = next.map(panelOf).filter(Boolean), others = body.children.filter((c) => !panels.includes(c));
    body.children = [...others, ...panels];
    try { await writeTextFile(path, `${JSON.stringify(d, null, 2)}\n`, before); } catch (_) { }
  }

  render(_cx) {
    const t = theme(), tree = layout(), order = this.order(), dr = this.drag;
    const pocket = inPocket();
    const guess = order.reduce((w, m) => w + 16 + 6 + 8 * ITEMS[m].label.length + 16, 0) + GAP * Math.max(0, order.length - 1) + PAD + PAD_R;
    const compact = pocket && Boolean(this.availW) && (this.fullW ?? guess) > this.availW;
    const target = dr?.moved && dr.near !== false ? this.slot(dr.x, order) : null;
    const px = findNode(tree, BAR)?.size?.px;
    if (!pocket && this.barW && px !== this.barW) { const w = this.barW; Promise.resolve().then(() => run("layout.resize", { id: BAR, px: w })); }
    const buttons = [];
    order.forEach((m, i) => {
      if (target === i && dr.from !== i && dr.from !== i - 1) buttons.push(div().w(2).h(20).flex_none().rounded_full().bg(t.accent));
      buttons.push(this.button(t, m, i, tree, this.countOf(m), compact));
    });
    if (target === order.length && dr.from !== order.length - 1) buttons.push(div().w(2).h(20).flex_none().rounded_full().bg(t.accent));
    return h_flex().id("kchg-panel-bar").size_full().pl(PAD).pr(PAD_R).gap(GAP).items_center().bg(t.chrome)
      .when(pocket, (el) => el.justify_end().on_size_change((size, cx) => {
        const w = size.width / (Number(settings()?.zoom) || 1);
        if (Math.abs(w - (this.availW ?? 0)) >= 1) { this.availW = w; cx.notify(); }
      }))
      .on_mouse_move((e, cx) => this.follow(e, cx, false))
      .on_mouse_up("left", (_e, cx) => this.release(cx, order, pocket))
      .when(Boolean(dr), (el) => el.on_window_mouse_move((e, cx) => this.follow(e, cx, true)).on_window_mouse_up("left", (_e, cx) => this.release(cx, order, pocket)))
      .child(h_flex().flex_none().gap(GAP).items_center()
        .on_size_change((size, cx) => {
          const px = Math.ceil(size.width / (Number(settings()?.zoom) || 1)) + PAD + PAD_R;
          if (pocket) { if (!compact && px !== this.fullW) { this.fullW = px; cx.notify(); } return; }
          if (px !== this.barW) { this.barW = px; run("layout.resize", { id: BAR, px }); }
        })
        .children(buttons));
  }

  countOf(m) {
    if (m === "kchg-chat") return this.liveAsks();
    return 0;
  }
  liveAsks() {
    const away = awayOf(machines()), live = new Set(agents().map((a) => a.address).filter((a) => !onAway(away, a)));
    return Object.keys(livePings(shared(PINGS) ?? {}, (a) => live.has(a))).length;
  }
  button(t, m, i, tree, badge, compact) {
    const it = ITEMS[m], node = findNode(tree, it.panel), on = Boolean(node && !node.hidden), dragging = this.drag?.moved && this.drag.from === i;
    const icon = it.icon.image ? image(it.icon.image).w(it.icon.size).h(it.icon.size) : svg(it.icon.svg).size(it.icon.size).text_color(t.accent);
    const key = `⌥⌘${keyNumber(this.fullOrder(), m)}`;
    const fill = this.hot === m ? t.hover : on ? t.selected : t.chrome;
    const b = badgeOf(m, badge, { compact });
    return h_flex().id(`pb-${m}`).h(24).when(compact, (el) => el.w(24).justify_center().relative()).when(!compact, (el) => el.px(8).gap(6))
      .flex_none().items_center().rounded(6).cursor_pointer()
      .text_size(12).bg(on ? t.selected : t.chrome).text_color(on ? t.foreground : t.muted)
      .hover((s) => s.bg(t.hover))
      .on_hover((over, cx) => { const h = over ? m : this.hot === m ? null : this.hot; if (h !== this.hot) { this.hot = h; cx.notify(); } })
      .when(dragging, (el) => el.opacity(0.5).border(1).border_color(t.accent))
      .on_size_change((size) => { this.widths[m] = size.width / (Number(settings()?.zoom) || 1); })
      .on_mouse_down("left", (_e, cx) => { cx.stop_propagation(); this.drag = { from: i, x0: null, y0: null, x: 0, y: 0, moved: false, near: true }; cx.notify(); })
      .child(h_flex().w(16).h(16).flex_none().items_center().justify_center().child(icon))
      .when(!compact, (el) => el.child(it.label))
      .when(compact, (el) => el.tooltip(`${it.label} (${key})`))
      .when(b.show && b.n > 0 && !compact, (el) => el.child(div().text_size(11).text_color(b.kind === "count" ? t.muted : t.accent).child(String(b.n))))
      .when(b.show && b.kind === "news" && compact, (el) => el.child(div().absolute().left(15).top(1).size(8).rounded_full()
        .bg(t.foreground).border(1.5).border_color(fill)));
  }
}

guard(PanelBar, "kchg-panel-bar");

export { PanelBar as default };
