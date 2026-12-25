// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { ANIM_MS, animating, statusLight, FACE_SIZE, animReset } from './marks.js';
import { tip } from './tip.js';
import { sessionStatuses, subAgentStatuses } from './tree.js';
import { rowMenu, rowKey, nameLoud, tabSubs, subLight } from './children.js';
import { doneAt } from './doneat.js';
import { spaceTile } from './spacetile.js';
import { View, div, svg } from 'gpui-kit';
import { InputState, h_flex, Input, v_flex } from 'gpui-base';
import { nextCommand, shared, machines, setShared, layout, run, theme, spaces, agents, panes, terminals, setAgentOrder, window, openOverlay } from 'herdr';
import { keepFaces, faceMap, paneMarks, face, markStack, STACK_TIGHT } from './faces.js';
import { keynavInit, keynavFocus, keynavPress, keynavBegin, keynavKeys, keynavScroll, keynavMark, keynavGap } from './keynav.js';
import { foldChevron, sectionHead } from './heading.js';
import { programMark } from './program.js';
import { blockShown } from './sidebar.js';
import { windowShown } from './onscreen.js';
import { openPeek } from './peek.js';
import { guard } from './drawguard.js';
import { ORDER_KEY, lostMachines, movedMachine, machineNames, machineSort } from './order.js';
import { faceIndex, faceKind, faceKey } from './facelogic.js';
import { agentKids } from './status.js';

const LINE = 0.6;
const AWAY = 0.5;
const ICON = (n) => `mods/kchg-icons/${n}.svg`;
const APP = { "claude-code": "claude", codex: "codex", antigravity: "agy", pi: "pi" };

const TAB_H = 24, SUB_H = 24, FACE = FACE_SIZE.sm;


class HerdrTree extends View {
  init(_props, cx) {
    keynavInit(this, cx, "tree", { commands: false });
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c === "focus") { keynavFocus(this); cx.notify(); }
      }
    });
    this.fades = { bottom: false };
    this.renaming = null;
    this.nameInput = InputState.new({ placeholder: "Name" });
    this.nameInput.on("submit", (_e, cx) => this.commitRename(cx));
    this.nameInput.on("blur", (_e, cx) => { if (this.renaming) { this.renaming = null; cx.notify(); } });
    this.open = {};
    try { this.open = JSON.parse(localStorage.getItem("open") || "{}"); } catch (_e) { this.open = {}; }
    this.drag = null;
    this.over = null;
    try { this.top = Number(localStorage.getItem("top")) || 0; } catch (_e) { }
    keepFaces(cx);
    this.lost = [];
    cx.timer.every(60 * 1000, () => {
      const kept = shared(ORDER_KEY), lost = lostMachines(kept, machines()), gone = lost.filter((n) => this.lost.includes(n));
      this.lost = lost;
      if (gone.length) setShared(ORDER_KEY, kept.filter((n) => !gone.includes(n)));
    });
    cx.timer.every(ANIM_MS, (cx) => { if (animating() && windowShown() && blockShown(layout(), "tree")) cx.notify(); });
  }

  startRename(row, cx) {
    if (!row?.rename) return;
    this.renaming = { kind: row.rename.kind, id: row.rename.id };
    this.nameInput.set_value(row.rename.name ?? "");
    this.nameInput.focus();
    cx.notify();
  }

  commitRename(cx) {
    const r = this.renaming;
    if (!r) return;
    const name = this.nameInput.value().trim();
    run(r.kind === "space" ? "space.rename" : "tab.rename", { id: r.id, name });
    this.renaming = null;
    this.keys.focus();
    cx.notify();
  }

  nameCell(t, kind, id, el) {
    if (this.renaming?.kind !== kind || this.renaming.id !== id) return el;
    return h_flex().flex_1().min_w(0).h(20).px(4).items_center().rounded(6).border_1().border_color(t.accent).bg(t.background ?? t.raised)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_key_down((e, cx) => { if (e.key === "escape") { cx.stop_propagation(); this.renaming = null; this.keys.focus(); cx.notify(); } })
      .child(Input.new(this.nameInput).flex_1().h_full().text_size(12).text_color(t.foreground));
  }

  isOpen(key) {
    const v = this.open[key];
    return v === undefined ? key.startsWith("m:") || key.startsWith("c:") : v;
  }

  toggle(key, cx) {
    this.open[key] = !this.isOpen(key);
    try { localStorage.setItem("open", JSON.stringify(this.open)); } catch (_e) { }
    cx.notify();
  }

  status(t, status, since = null) {
    return statusLight(status, 1, since)?.top(0.5).left(0.5);
  }

  rowEnd(t, status, chevron = null, since = null) {
    return [this.statusCol(t, status, since), chevron ?? this.chevCol(t, null)].filter(Boolean);
  }
  statusCol(t, status, since = null) {
    if (status !== "working" && status !== "blocked" && status !== "done") return null;
    return div().w(10).flex_none().flex().items_center().justify_center().child(this.status(t, status, since));
  }
  chevCol(t, open) {
    return open === null ? div().w(12).flex_none() : foldChevron(t, open);
  }
  hoverOn(key) {
    return (on, cx) => {
      const to = on ? key : this.hover === key ? null : this.hover;
      if (to !== this.hover) { this.hover = to; cx.notify(); }
    };
  }

  branch(c, h, cells) {
    return h_flex().flex_none().h(h).opacity(LINE).children(cells.map(([k, w, x]) => {
      let cell = div().relative().flex_none().w(w).h(h);
      if (k === "blank") return cell;
      const mid = Math.floor(h / 2);
      if (k === "dtee" || k === "dend") {
        const vEnd = k === "dend" ? mid + 1 : h;
        for (let y = 0; y < vEnd; y += 4) cell = cell.child(div().absolute().left(x).w(1).top(y).h(Math.min(2, vEnd - y)).bg(c));
        for (let xx = x + 2; xx < w - 2; xx += 4) cell = cell.child(div().absolute().left(xx).top(mid).w(Math.min(2, w - 2 - xx)).h(1).bg(c));
        return cell;
      }
      cell = cell.child(div().absolute().left(x).w(1).top(0).h(k === "end" ? mid + 1 : h).bg(c));
      if (k !== "pipe") cell = cell.child(div().absolute().left(x).right(2).top(mid).h(1).bg(c));
      return cell;
    }));
  }
  stem(c, h, w, el, on, from) {
    return div().relative().flex_none().w(w).h(h).flex().items_center().justify_center().child(el)
      .when(on, (d) => d.child(div().absolute().left(Math.floor(w / 2)).w(1).top(from).bottom(0).bg(c).opacity(LINE)));
  }

  avatar(t, s, colors) { return spaceTile(t, s, colors); }

  draggable(el, item, onClick) {
    return el.relative()
      .on_mouse_down("left", (e) => { keynavPress(this); this.drag = { ...item, onClick, at: e.position, moved: false }; this.over = null; });
  }
  block(t, item, rows) {
    const d = this.drag, held = Boolean(d?.moved) && d.kind === item.kind && d.id === item.id;
    const fits = () => this.drag?.kind === item.kind && this.drag.group === item.group;
    return v_flex().id(`block:${item.kind}:${item.id}`).relative().children(rows)
      .when(held, (e) => e.opacity(0.45))
      .when(Boolean(d?.moved) && !held && fits() && this.over === item.id, (e) => e.child(div().absolute().left(0).right(0).h(2).bg(t.accent)
        .when(d.index < item.index, (l) => l.bottom(item.gap ?? 0))
        .when(d.index > item.index, (l) => l.top(0))))
      .on_mouse_move(() => { if (fits()) this.hit = item.id; })
      .on_mouse_up("left", (_e, cx) => {
        const from = this.drag;
        if (!from?.moved || !fits() || this.over !== item.id) return;
        this.drag = null;
        if (from.id !== item.id) {
          if (item.kind !== "machine") run(item.kind === "space" ? "space.move" : "tab.move", { id: from.id, index: item.index });
          else { const next = movedMachine(item.names, from.name, item.index); if (next) setShared(ORDER_KEY, next); }
        }
        cx.notify();
      });
  }
  dragOver(e, cx) {
    const d = this.drag, over = this.hit ?? null;
    this.hit = null;
    if (!d) return;
    const began = !d.moved && Math.hypot(e.position.x - d.at.x, e.position.y - d.at.y) > 4;
    if (began) d.moved = true;
    if (!d.moved || (!began && this.over === over)) return;
    this.over = over;
    cx.notify();
  }
  dragEnd(cx) {
    const from = this.drag;
    if (!from) return;
    this.drag = null;
    if (!from.moved) from.onClick(cx);
    cx.notify();
  }

  badge(t, app, program) {
    return programMark(t, app, program, { slot: FACE_SIZE.sm });
  }

  render(_cx) {
    animReset();
    const t = theme();
    const bg = t.chrome ?? t.surface;
    const line = t.dim ?? t.border;
    const all = spaces();
    const ags = agents();
    const ps = panes();
    const terms = terminals();
    const index = faceIndex(ags, terms, ps);
    const ctx = { agents: ags, panes: ps, terminals: terms, faces: faceMap(), index };
    const agentOfTab = new Map();
    for (const a of ags) if (a.tab && !agentOfTab.has(a.tab)) agentOfTab.set(a.tab, a);
    const sessions = sessionStatuses({ spaces: all, panes: ps, terminals: terms });
    const kidSt = subAgentStatuses({ panes: ps, terminals: terms });
    const paned = new Set(ps.map((p) => p.terminal).filter(Boolean));
    const unpaned = terms.filter((x) => !paned.has(x.address));
    const kidsOf = (addr) => agentKids(unpaned, addr);
    const colors = shared("space.colors") ?? {};
    const done = doneAt();
    const ms = machines(), kept = shared(ORDER_KEY), names = machineNames(ms, kept);
    const homes = new Map(all.map((s) => [s.id, s.machine ?? null])), inTree = machineSort(kept);
    const walk = [...ags].sort((a, b) => inTree(homes.get(a.space), homes.get(b.space))).map((a) => a.address), order = walk.join(" ");
    if (order !== this.agentOrder) { this.agentOrder = order; setAgentOrder(walk); }

    const state = Object.fromEntries(ms.map((m) => [m.name ?? "", m.layout]));
    const groups = names.map((m) => ({ machine: m, spaces: all.filter((s) => (s.machine ?? null) === m) }));

    const rows = [];
    const kb = keynavBegin(this);
    const blocks = (itemOf, draw) => (x, i) => { const from = rows.length, item = itemOf(x, i); draw(x, i, item); rows.push(this.block(t, item, rows.splice(from))); };
    groups.forEach(blocks((g, gi) => ({ kind: "machine", id: `m:${g.machine ?? ""}`, group: "", index: gi, name: g.machine, names }), (g, gi, item) => {
      const mkey = item.id;
      const mopen = this.isOpen(mkey);
      const offline = state[g.machine ?? ""] === "unavailable";
      const fold = (cx) => this.toggle(mkey, cx), many = groups.length > 1;
      const head = sectionHead(t, { id: mkey, px: 8, gap: 8, bg, onHover: this.hoverOn(mkey), onToggle: many ? undefined : fold, open: mopen,
        lead: this.stem(line, 26, 12, svg(ICON(g.machine === null ? "monitor" : "server")).size(12).text_color(offline ? t.dim : t.accent), mopen && g.spaces.length > 0, 19),
        name: g.machine ?? (window()?.platform === "macos" ? "This Mac" : "This computer"), color: offline ? t.dim : undefined, detail: offline ? "offline" : "",
        tail: (this.hover === mkey || (g.machine === null && !g.spaces.length)) && !offline ? [tip(this, t, `new-space-${mkey}`, "New space", div().id(`new-space-${mkey}`).size(18).flex_none()
          .flex().items_center().justify_center().rounded(6).cursor_pointer().hover((st) => st.bg(t.hover))
          .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
          .on_click((_e, cx) => { cx.stop_propagation(); run("space.new", { machine: g.machine ?? "" }); })
          .child(svg(ICON("plus")).size(12).text_color(t.muted)), { action: "space.new" })] : [] });
      rows.push(many ? this.draggable(head.cursor_pointer().hover((st) => st.bg(t.hover)), item, fold) : head);
      const mi = keynavMark(this, rows, { key: rowKey.machine(mkey), enter: (cx) => this.toggle(mkey, cx),
        left: (cx) => { if (mopen) this.toggle(mkey, cx); }, right: (cx) => { if (!mopen) this.toggle(mkey, cx); else this.cur++; } }, kb, t, 26);
      if (!mopen) return;
      const under = rows.length;

      g.spaces.forEach(blocks((s) => ({ kind: "space", id: s.id, group: g.machine ?? "", index: all.findIndex((x) => x.id === s.id) + 1 }), (s, si, item) => {
        const lastSpace = si === g.spaces.length - 1;
        const skey = `s:${s.id}`;
        const sopen = this.isOpen(skey);
        rows.push(
          this.draggable(h_flex().id(skey).h(26).pl(10).pr(10).gap(6).items_center().cursor_pointer()
            .bg(bg)
            .hover((st) => st.bg(t.hover))
            .on_hover(this.hoverOn(skey)),
            item, (cx) => this.toggle(skey, cx))
            .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); openOverlay(rowMenu("space", { id: s.id })); })
            .child(this.branch(line, 26, [[lastSpace ? "end" : "tee", 16, 4]]))
            .child(this.stem(line, 26, 16, this.avatar(t, s, colors), sopen && s.tabs.length > 0, 21))
            .child(this.nameCell(t, "space", s.id, div().flex_1().truncate().text_color(s.active ? t.foreground : t.muted)
              .font_weight(s.active ? 700 : 400).child(s.name)))
            .child(this.chevCol(t, sopen)));
        const si2 = keynavMark(this, rows, { key: rowKey.space(s.id), active: Boolean(s.active && !sopen), rename: { kind: "space", id: s.id, name: s.name }, enter: (cx) => this.toggle(skey, cx),
          left: (cx) => { if (sopen) this.toggle(skey, cx); else this.cur = mi; },
          right: (cx) => { if (!sopen) this.toggle(skey, cx); else this.cur++; } }, kb, t, 26);
        if (!sopen) return;

        s.tabs.forEach(blocks((tab) => ({ kind: "tab", id: tab.id, group: s.id, index: tab.index }), (tab, ti, item) => {
          const lastTab = ti === s.tabs.length - 1;
          const ag = agentOfTab.get(tab.id);
          const tabPanes = index.byTab.get(tab.id) ?? [];
          const marks = paneMarks(t, tab.id, FACE, null, tabPanes.length >= 2 ? (pane) => { run("space.select", { id: s.id }); run("tab.select", { id: tab.id }); run("pane.focus", { pane }); } : null, ctx, Infinity);
          const pane = tabPanes[0];
          const program = ag?.program ?? pane?.program;
          const app = ag ? (APP[ag.app] ?? ag.app ?? program?.name) : (program?.name ?? "");
          const name = tab.named ? tab.name : (ag?.title || app || tab.name);
          const on = s.active && tab.active;
          const loud = nameLoud(sessions.get(tab.id));
          const split = [...tabPanes].sort((x, y) => (y.pane === ag?.pane) - (x.pane === ag?.pane));
          const mine = new Set(split.map((p) => p.terminal).filter(Boolean));
          const kstate = (k) => subLight(kidSt, k);
          const when = (k) => k.status_ms ?? k.created_ms ?? 0;
          const fkey = `f:${tab.id}`, showAll = this.isOpen(fkey);
          const { busy, quietShown, hidden } = tabSubs({ paneTerminals: [...mine], terminals: terms, kidStatus: kidSt, showAll });
          const withKids = (k, depth, seen = new Set()) => {
            if (seen.has(k.address) || depth > 6) return [];
            seen.add(k.address);
            const under = kidsOf(k.address).sort((x, y) => when(y) - when(x));
            return [{ kind: "sub", k, depth }, ...under.flatMap((x) => withKids(x, depth + 1, seen))];
          };
          const children = [
            ...busy.flatMap((k) => withKids(k, 0)), ...quietShown.flatMap((k) => withKids(k, 0)),
            ...(hidden > 0 ? [{ kind: "more", n: hidden }] : []),
          ];
          const ckey = `c:${tab.id}`, copen = children.length > 0 && this.isOpen(ckey);
          const select = () => { run("space.select", { id: s.id }); run("tab.select", { id: tab.id }); };
          rows.push(
            this.draggable(h_flex().id(`t:${tab.id}`).h(TAB_H).pl(10).pr(10).gap(6).items_center().cursor_pointer()
              .bg(on ? t.selected : bg)
              .hover((st) => st.bg(on ? t.selected : t.hover)),
              item, select)
              .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); openOverlay(rowMenu("tab", { id: tab.id, space: s.id })); })
              .child(this.branch(line, TAB_H, [[lastSpace ? "blank" : "pipe", 16, 4], [lastTab ? "end" : "tee", 22, 14]]))
              .child(this.stem(line, TAB_H, FACE, marks[0] ?? face(faceKey.tab(tab.id), faceKind(ag?.app, program), FACE, ctx.faces) ?? this.badge(t, ag?.app ?? null, program), copen, (TAB_H + FACE) / 2))
              .when(marks.length > 1, (el) => el.child(div().flex_none().ml(-8).child(markStack(marks.slice(1), FACE_SIZE.sm, STACK_TIGHT - 1))))
              .child(this.nameCell(t, "tab", tab.id, div().flex_1().truncate().text_color(on || loud ? t.foreground : t.muted).child(name)))
              .children(this.rowEnd(t, sessions.get(tab.id), children.length
                ? div().id(`cv:${tab.id}`).flex_none()
                  .on_mouse_down("left", (_e, cx) => { cx.stop_propagation(); this.toggle(ckey, cx); })
                  .child(foldChevron(t, copen))
                : null, done[tab.id] ?? null)));
          const ti2 = keynavMark(this, rows, { key: rowKey.tab(tab.id), active: on, rename: { kind: "tab", id: tab.id, name }, enter: select,
            left: (cx) => { if (copen) this.toggle(ckey, cx); else this.cur = si2; },
            right: (cx) => { if (children.length && !copen) this.toggle(ckey, cx); else if (copen) this.cur++; } }, kb, t, TAB_H);
          if (!copen) return;

          children.forEach((c, ci) => {
            const lastKid = ci === children.length - 1;
            const lines = this.branch(line, SUB_H, [[lastSpace ? "blank" : "pipe", 16, 4], [lastTab ? "blank" : "pipe", 22, 14],
              [lastKid ? "dend" : "dtee", FACE / 2 + 16, FACE / 2 + 6]]);
            const row = (id) => h_flex().id(id).h(SUB_H).pl(10).pr(10).gap(6).items_center().cursor_pointer().child(lines);
            if (c.kind === "more") {
              rows.push(row(`more:${tab.id}`).bg(bg).hover((st) => st.bg(t.hover))
                .on_click((_e, cx) => this.toggle(fkey, cx))
                .child(div().flex_1().text_size(11).text_color(t.dim).child(showAll ? "show fewer" : `${c.n} more${offline ? "" : " finished"}`)));
              keynavMark(this, rows, { key: rowKey.more(tab.id), enter: (cx) => this.toggle(fkey, cx), left: () => { this.cur = ti2; } }, kb, t, SUB_H);
              return;
            }
            const k = c.k;
            const peek = () => { select(); openPeek(k.address); };
            rows.push(row(`k:${k.address}`).bg(bg).hover((st) => st.bg(t.hover))
              .on_click(() => peek())
              .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); openOverlay(rowMenu("sub", { terminal: k.address })); })
              .when(c.depth > 0, (el) => el.child(this.branch(line, SUB_H, [["blank", 12 * (c.depth - 1), 0], ["dend", 14, 2]])))
              .child(div().flex_none().opacity(0.8).child(face(faceKey.term(k.address), faceKind(k.status?.app, k.program), FACE_SIZE.sm, ctx.faces) ?? this.badge(t, k.status?.app ?? k.program?.key ?? null, k.program)))
              .child(div().flex_1().truncate().text_size(12).text_color(kstate(k) === null ? t.dim : t.muted).child(k.name || k.title || k.address))
              .children(this.rowEnd(t, kstate(k))));
            keynavMark(this, rows, { key: rowKey.sub(k.address), enter: () => peek(), left: () => { this.cur = ti2; } }, kb, t, SUB_H);
          });
        }));
      }));
      if (offline) rows.push(...rows.splice(under).map((r) => r.opacity(AWAY)));
      if (gi < groups.length - 1) { item.gap = 8; rows.push(div().h(item.gap)); keynavGap(this, item.gap); }
    }));

    return v_flex().id("root").size_full().bg(bg).text_size(12)
      .track_focus(this.keys).on_mouse_down("left", () => keynavPress(this)).on_key_down((e, cx) => {
        if (this.renaming) return;
        if (e.key === "r" && e.modifiers?.platform && !e.modifiers.shift && !e.modifiers.alt) {
          cx.stop_propagation();
          return this.startRename(this.nav[Math.min(this.cur, this.nav.length - 1)], cx);
        }
        keynavKeys(this, e, cx);
      })
      .child(h_flex().h(32).px(10).gap(6).items_center().border_t(1).border_color(t.border).text_color(kb ? t.accent : t.dim)
        .child(svg(ICON("layers")).size(12).text_color(kb ? t.accent : t.dim)).child("SESSIONS"))
      .child(keynavScroll(this, "tree", rows)
        .on_mouse_move((e, cx) => this.dragOver(e, cx))
        .on_mouse_up("left", (_e, cx) => this.dragEnd(cx))
        .when(Boolean(this.drag?.moved), (el) => el.on_window_mouse_up("left", (_e, cx) => { cx.timer.after(0, (cx) => this.dragEnd(cx)); })));
  }
}

guard(HerdrTree, "kchg-tree");

export { HerdrTree as default };
