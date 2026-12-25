// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { BIG_COL, statusSprite, statusColor, FACE_SIZE } from './marks.js';
import { View, div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import { checking, layout, spaces, machines, terminals, panes, agents, exec, theme, run } from 'herdr';
import { ago } from './time.js';
import { nextBrief, finishedOf } from './vaultlist.js';
import { doneAt } from './doneat.js';
import { agentFace } from './faces.js';
import { sectionHead, note } from './heading.js';
import { brief } from './brief.js';
import { fadeScroll } from './fade.js';
import { sessionStatuses } from './tree.js';
import { awayOf } from './away.js';
import { blockShown } from './sidebar.js';
import { windowShown } from './onscreen.js';
import { guard } from './drawguard.js';

class Vault extends View {
  init(_props, cx) {
    this.briefs = {};
    this.reading = new Set();
    if (checking()) return;
    this.jobs = [];
    cx.spawn(async (cx) => {
      for (;;) {
        if (!this.jobs.length) await new Promise((wake) => { this.wake = wake; });
        this.wake = null;
        for (const job of this.jobs.splice(0)) { try { job(cx); } catch (_) { } }
      }
    });
    cx.timer.every(15000, (cx) => {
      if (!windowShown() || !blockShown(layout(), "inbox")) return;
      const shown = this.finished().map((it) => `${it.tab}:${it.fresh}:${ago(it.at)}`).join("|");
      if (shown !== this.shown) { this.shown = shown; cx.notify(); }
    });
  }

  later(fn) { this.jobs?.push(fn); this.wake?.(); }

  keep(cx) {
    if (!blockShown(layout(), "inbox")) return;
    const list = this.finished(), shown = new Set(list.map((it) => it.ag.address));
    for (const addr of Object.keys(this.briefs)) if (!shown.has(addr)) delete this.briefs[addr];
    const due = this.due(list);
    if (due) this.read(due, cx);
  }

  due(list) { return nextBrief(list , this.briefs, this.reading); }

  finished() {
    const sp = spaces(), ms = machines();
    return finishedOf({ spaces: sp, agents: agents(), sessions: sessionStatuses({ spaces: sp, panes: panes(), terminals: terminals(), machines: ms }), kept: doneAt(), away: awayOf(ms) });
  }

  read(it, cx) {
    const addr = it.ag.address;
    this.reading.add(addr);
    cx.spawn(async (cx) => {
      const r = await exec("sh", ["-c", 'hc read "$1" 2>/dev/null | tail -n 400', "sh", addr]).catch(() => null);
      this.reading.delete(addr);
      this.briefs[addr] = r?.code === 0 ? { at: it.at, ...brief(r.stdout ?? "") } : { at: it.at, failed: true };
      cx.notify();
    });
  }

  card(t, it) {
    const b = this.briefs[it.ag.address] ?? {};
    const go = () => { run("space.select", { id: it.space }); run("tab.select", { id: it.tab }); };
    return v_flex().id(`vault-${it.tab}`).flex_none().px(8).py(8).gap(4).cursor_pointer()
      .hover((s) => s.bg(t.hover))
      .on_click(() => go())
      .child(h_flex().gap(8).items_center()
        .child(div().flex_none().child(agentFace(it.ag, FACE_SIZE.md)))
        .child(v_flex().flex_1().min_w(0)
          .child(div().truncate().text_size(12).when(it.fresh, (d) => d.font_weight(700)).when(!it.fresh, (d) => d.font_medium()).text_color(t.foreground).child(it.name))
          .child(div().truncate().text_size(11).text_color(t.dim).child(`${it.machine ? `${it.machine} · ` : ""}${it.where}`)))
        .child(div().w(32).flex_none().flex().justify_end().text_size(12).text_color(t.dim).child(ago(it.at)))
        .child(div().w(BIG_COL).ml(6).flex_none().flex().items_center().justify_center().when(it.fresh, (el) => el.child(statusSprite("done", it.at)))))
      .when(Boolean(b.prompt), (el) => el.child(h_flex().gap(6).items_start()
        .child(div().flex_none().w(24).text_size(11).line_height("15px").text_color(t.dim).child("you"))
        .child(div().flex_1().min_w(0).truncate().text_size(12).line_height("15px").text_color(t.muted).child(b.prompt))))
      .when(Boolean(b.reply), (el) => el.child(div().max_h(32).overflow_hidden().text_size(12).line_height("16px").text_color(t.foreground).child(b.reply)));
  }

  render(_cx) {
    const t = theme(), list = this.finished(), done = statusColor(t);
    const todo = this.due(list) !== null;
    if (todo && !this.queued) { this.queued = true; this.later((cx) => { this.queued = false; this.keep(cx); }); }
    const fresh = list.filter((x) => x.fresh).length;
    return v_flex().size_full().bg(t.chrome ?? t.surface)
      .child(sectionHead(t, { id: "vault-head", name: "Vault", color: done, count: list.length || "", detail: fresh ? `${fresh} new` : "today", detailColor: fresh ? done : t.dim, open: null }))
      .child(list.length
        ? fadeScroll(this, "vault", v_flex().pb(8).gap(2).children(list.map((it) => this.card(t, it))), t.chrome ?? t.surface)
        : note(t, "Nothing finished today yet"));
  }
}

guard(Vault, "kchg-vault");

export { Vault as default };
