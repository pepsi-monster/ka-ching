// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { View, div, svg } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import { layout, settings, shared, theme, appHome, home } from 'herdr';
import { note } from './heading.js';
import { programDot } from './program.js';
import { USAGE, liveAccounts, resetsIn, usageLines, resetNote } from './usage.js';
import { blockShown, roomFor } from './sidebar.js';
import { windowShown } from './onscreen.js';
import { fadeScroll } from './fade.js';
import { guard } from './drawguard.js';
import { copyText } from './clipboard.js';

const NAME = { claude: "Claude Code", codex: "Codex", agy: "Antigravity" };
const PRODUCT = 72;
const TELL = {
  link: { word: "Copy how to link", tip: "Claude Code tells its limits only to its status line.\nClick to copy the line that links it here; put it in ~/.claude/settings.json.\nYou have a status line? The README says how both go together." },
  wait: { word: "after its next answer", tip: "Claude Code's status line is linked. The numbers come with a session's next answer,\nif its login has limits (an API key has none)." },
};
function copyLink() {
  const file = `${appHome()}/mods/kchg-usage/claude-limits.pl`, short = file.startsWith(`${home()}/`) ? `~/${file.slice(home().length + 1)}` : file;
  const command = `perl ${/^[\w~./-]+$/.test(short) ? short : `'${file}'`}`;
  copyText(`"statusLine": { "type": "command", "command": ${JSON.stringify(command)} }`, { title: "Copied", body: "Paste it into ~/.claude/settings.json" });
}

class HerdrUsage extends View {
  init(_props, cx) {
    cx.timer.every(30000, (cx) => {
      if (!windowShown() || !blockShown(layout(), "usage")) return;
      const now = `${this.shownAt(Date.now() / 1000)}|${this.room()}`;
      if (now !== this.shown) { this.shown = now; cx.notify(); }
    });
  }

  room() {
    let tall;
    try { tall = globalThis.window?.viewport_size?.()?.height; } catch (_e) { }
    return Math.max(USAGE.head + 2 * USAGE.row, roomFor(layout(), "usage", tall / (Number(settings().zoom) || 1)));
  }

  shownAt(now) {
    const live = liveAccounts( (shared("usage.limits")) ?? {}, now);
    return live.map((a) => [a.key, a.note, a.h5 ?? "-", a.wk, resetsIn(a.x.h5_reset, now), resetsIn(a.x.wk_reset, now)].join(",")).join("|");
  }

  render() {
    const t = theme(), bg = t.chrome ?? t.surface, now = Date.now() / 1000;
    const tone = (p) => (p >= 90 ? t.blocked : p >= 75 ? t.ansi3 : t.muted);
    const fill = (p) => (p >= 90 ? t.blocked : p >= 75 ? t.ansi3 : t.dim);
    const data = (shared("usage.limits")) ?? {};
    const num = (v, color) => h_flex().w(USAGE.num).flex_none().justify_end().items_end().text_color(v == null ? t.dim : color)
      .child(div().text_size(11).child(v == null ? "–" : `${v}%`));
    const line = (id) => h_flex().id(id).h(USAGE.row).flex_none().pl(10).pr(10).gap(6).items_center();
    const told = (el, text) => el.hover((s) => s.bg(t.hover)).tooltip(text);
    const dot = (agent) => div().flex_none().size(16).flex().items_center().justify_center().child(programDot(agent, 12));
    const slot = () => div().flex_none().size(16);
    const hotOf = (a) => Math.max(a.h5 ?? 0, a.wk);
    const bar = (a) => div().flex_1().min_w(0).h(4).rounded_full().bg(t.border)
      .child(div().h_full().rounded_full().w_full().max_w(`${Math.max(3, Math.min(100, a.shown.pct))}%`).bg(fill(hotOf(a))));
    const rows = usageLines(liveAccounts(data, now)).map((l) => {
      {
        const a = l.a, tell = TELL[a.note];
        const el = line(`u:${a.machine}:${a.key}`).child(l.dot ? dot(a.agent) : slot())
          .child(div().w(PRODUCT).flex_none().truncate().when(l.dot, (e) => e.font_medium()).text_color(l.dot ? t.foreground : t.muted).child(a.label));
        if (tell) {
          return told(el, tell.tip).child(div().flex_1().min_w(0).flex().justify_end().child(div().truncate().text_size(11).text_color(t.dim).child(tell.word)))
            .when(a.note === "link", (e) => e.cursor_pointer().on_click(() => copyLink()));
        }
        const week = a.wk == null ? "week not said" : `week ${a.wk}%${resetNote(a.x.wk_reset, now)}`, five = a.h5 == null ? "5h: no window now (the bar is the week)" : `5h ${a.h5}%${resetNote(a.x.h5_reset, now)}`;
        return told(el, `${NAME[a.agent]}${a.of ? ` (${a.of})` : ""}: ${five}, ${week}`).child(bar(a)).child(num(a.h5, tone(hotOf(a)))).child(num(a.wk, a.wk >= 75 ? tone(a.wk) : t.dim));
      }
    });
    const room = this.room();
    return v_flex().id("root").size_full().when(Number.isFinite(room), (el) => el.max_h(room)).bg(bg).text_size(12)
      .child(h_flex().h(USAGE.head).flex_none().pl(10).pr(10).gap(6).items_center().text_color(t.dim)
        .child(h_flex().flex_1().gap(6).items_center().child(svg("mods/kchg-usage/gauge.svg").size(12).text_color(t.dim)).child("USAGE"))
        .child(div().w(USAGE.num).flex_none().flex().justify_end().text_size(11).child("5H"))
        .child(div().w(USAGE.num).flex_none().flex().justify_end().text_size(11).child("WK")))
      .child(fadeScroll(this, "u:lines", v_flex().pb(4)
        .children(rows.length ? rows : [note(t, data.local ? "No readings yet" : "Reading…", { h: USAGE.row })]), bg));
  }
}

guard(HerdrUsage, "kchg-usage");

export { HerdrUsage as default };
