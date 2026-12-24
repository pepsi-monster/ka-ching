// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { ANIM_MS, animating, statusColor, BIG_COL, statusSprite, FACE_SIZE, animReset } from './marks.js';
import { View, div, svg } from 'gpui-kit';
import { h_flex, v_flex } from 'gpui-base';
import { layout, spaces, terminals, panes, theme, run } from 'herdr';
import { lists, face, agentKey } from './faces.js';
import { keynavInit, keynavBegin, keynavGap, keynavMark, keynavPress, keynavKeys, keynavScroll } from './keynav.js';
import { took, ago } from './time.js';
import { SECTION_GAP, sectionHead, note, NOTE_H } from './heading.js';
import { sessionStatuses, subAgentStatuses } from './tree.js';
import { subRowsOf, tabRowsOf, NAV } from './rows.js';
import { finishedAt } from './doneat.js';
import { sessionMark } from './program.js';
import { blockShown } from './sidebar.js';
import { windowShown } from './onscreen.js';
import { openPeek } from './peek.js';
import { guard } from './drawguard.js';
import { faceKind, faceKey } from './facelogic.js';

const ICON = (n) => `mods/kchg-icons/${n}.svg`;
const ROW = NAV.row;


class HerdrActivity extends View {
  init(_props, cx) {
    keynavInit(this, cx, "activity");
    this.open = { blocked: true, working: true, done: true };
    try { Object.assign(this.open, JSON.parse(localStorage.getItem("open") || "{}")); } catch (_e) { }
    cx.timer.every(ANIM_MS, (cx) => { if (animating() && windowShown() && blockShown(layout(), "activity")) cx.notify(); });
    cx.timer.every(1000, (cx) => {
      if (!windowShown() || !blockShown(layout(), "activity")) return;
      const now = this.labels();
      if (now !== this.shownLabels) { this.shownLabels = now; cx.notify(); }
    });
  }

  labels() {
    const sp = spaces(), sessions = sessionStatuses({ spaces: sp, panes: panes(), terminals: terminals() });
    const out = [];
    for (const s of sp) for (const tab of s.tabs ?? []) {
      const st = sessions.get(tab.id);
      if (st === "working") out.push(tab.working_since ? took(tab.working_since) : "");
      else if (st === "done") out.push(ago(tab.changed_at));
    }
    return out.join("|");
  }

  toggle(key, cx) {
    this.open[key] = !this.open[key];
    try { localStorage.setItem("open", JSON.stringify(this.open)); } catch (_e) { }
    cx.notify();
  }

  badge(t, app, program) { return sessionMark(program ?? (app ? { name: app } : null), FACE_SIZE.md); }


  render(_cx) {
    animReset();
    this.fades = { bottom: !blockShown(layout(), "usage") };
    const t = theme();
    const bg = t.chrome ?? t.surface;
    const ctx = lists(), all = ctx.agents;
    const sp = spaces();
    const tabOf = (a) => sp.find((s) => s.id === a.space)?.tabs.find((x) => x.id === a.tab);
    const machineOf = (a) => sp.find((s) => s.id === a.space)?.machine ?? null;

    const ps = ctx.panes, terms = ctx.terminals;
    const subs = subRowsOf({ spaces: sp, panes: ps, terminals: terms, kidStatus: subAgentStatuses({ panes: ps, terminals: terms }) });
    const sessions = sessionStatuses({ spaces: sp, panes: ps, terminals: terms });
    const lift = (a) => sessions.get(a.tab) ?? null;

    const tabRows = tabRowsOf({ spaces: sp, agents: all, panes: ps, terminals: terms, sessions });
    const groups = [
      { key: "blocked", title: "NEEDS YOU", color: statusColor(t, "blocked", t.ansi1), tabs: tabRows.filter((a) => lift(a) === "blocked"), subs: subs.filter((a) => a.status === "blocked") },
      { key: "working", title: "WORKING", color: statusColor(t, "working", t.accent), tabs: tabRows.filter((a) => lift(a) === "working"), subs: subs.filter((a) => a.status === "working") },
      { key: "done", title: "DONE", color: statusColor(t, "done"), tabs: tabRows.filter((a) => lift(a) === "done"), subs: [] },
    ].map((g) => ({ ...g, list: [...g.tabs, ...g.subs] }));

    const rows = [];
    const kb = keynavBegin(this);
    for (const g of groups) {
      const n = g.tabs.length;
      if (g.key === "blocked" && g.list.length === 0) continue;
      const open = this.open[g.key];
      if (rows.length) { rows.push(div().h(SECTION_GAP).flex_none()); keynavGap(this, SECTION_GAP); }
      rows.push(
        sectionHead(t, { id: `g:${g.key}`, name: g.title, color: n ? g.color : undefined, count: n,
          open, onToggle: (cx) => this.toggle(g.key, cx), bg, pl: 10, pr: 16 }));
      const gi = keynavMark(this, rows, { key: `g:${g.key}`, enter: (cx) => this.toggle(g.key, cx),
        left: (cx) => { if (open) this.toggle(g.key, cx); }, right: (cx) => { if (!open) this.toggle(g.key, cx); } }, kb, t, NAV.head);
      if (!open) continue;
      if (g.list.length === 0) {
        rows.push(note(t, g.key === "working" ? "Nothing running" : "All caught up"));
        keynavGap(this, NOTE_H);
        continue;
      }
      const doneTime = (tab) => finishedAt(tab) ?? tab?.changed_at ?? null;
      const when = (a) => (g.key === "working" ? tabOf(a)?.working_since : doneTime(tabOf(a))) ?? 0;
      for (const a of [...g.list].sort((x, y) => when(y) - when(x) || (y.seq ?? 0) - (x.seq ?? 0))) {
        const tab = tabOf(a);
        const since = a.sub ? a.since : g.key === "working" ? tab?.working_since : doneTime(tab);
        const where = `${a.sub ? `from ${a.from} · ` : ""}${machineOf(a) ? `${machineOf(a)} · ` : ""}${a.space_name}`;
        const name = a.sub ? a.title : tab?.named ? tab.name : (a.title || a.tab_name);
        const open = () => { run("space.select", { id: a.space }); run("tab.select", { id: a.tab }); if (a.sub) openPeek(a.address); };
        rows.push(
          h_flex().id(`a:${a.address}:${a.space}`).h(ROW).pl(12).pr(8).gap(8).items_center().cursor_pointer()
            .bg(a.focused ? t.selected : bg)
            .hover((s) => s.bg(a.focused ? t.selected : t.hover))
            .on_click(() => open())
            .child(face(a.sub ? faceKey.term(a.address) : agentKey(a, ctx.agents, ctx.terminals), faceKind(a.app, a.program), FACE_SIZE.md) ?? this.badge(t, a.app, a.program))
            .child(v_flex().flex_1().min_w(0)
              .child(div().truncate().text_color(a.focused ? t.foreground : t.muted).child(name))
              .child(div().truncate().text_size(11).text_color(t.dim).child(where)))
            .child(div().w(32).flex_none().flex().justify_end().text_size(12).text_color(t.dim).child(g.key === "working" ? (since ? took(since).replace(" ", "") : "") : ago(since)))
            .child(div().w(BIG_COL).ml(6).flex_none().flex().items_center().justify_center().child(statusSprite(g.key, since))));
        keynavMark(this, rows, { key: a.sub ? `k:${a.address}` : `t:${a.tab}`, active: Boolean(a.focused), enter: () => open(), left: () => { this.cur = gi; } }, kb, t, ROW);
      }
    }

    return v_flex().id("root").size_full().bg(bg).text_size(12)
      .track_focus(this.keys).on_mouse_down("left", () => keynavPress(this)).on_key_down((e, cx) => keynavKeys(this, e, cx))
      .child(h_flex().h(32).px(10).gap(6).items_center().text_color(kb ? t.accent : t.dim)
        .child(svg(ICON("clock")).size(12).text_color(kb ? t.accent : t.dim)).child("ACTIVITY"))
      .child(keynavScroll(this, "list", rows));
  }
}

guard(HerdrActivity, "kchg-activity");

export { HerdrActivity as default };
