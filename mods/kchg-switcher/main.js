// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { statusLight, FACE_SIZE } from './marks.js';
import { keyHint } from './keycap.js';
import { card, cardFoot } from './card.js';
import { View, div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import { props, closeOverlay, focused, machines, spaces, checking, setShared, exec, agents, panes, shared, run, theme, settings } from 'herdr';
import { ago } from './time.js';
import { agentFace } from './faces.js';
import { sessionMark } from './program.js';
import { brief, NOISE } from './brief.js';
import { namer } from './name.js';
import { awayOf } from './away.js';
import { kbFill } from './tokens.js';
import { inPocket } from './mode.js';
import { litCard } from './switchsteps.js';
import { sectionHead } from './heading.js';
import { guard } from './drawguard.js';

const SHOWN = 5;



class Switcher extends View {
  init(_props, cx) {
    if (inPocket()) { this.off = true; if (props()?.overlay) closeOverlay(props().overlay); return; }
    this.items = this.recent();
    const now = focused()?.tab, k = this.items.findIndex((x) => x.tab === now);
    if (k > 0) this.items.unshift(...this.items.splice(k, 1));
    const away = awayOf(machines());
    this.cardless = spaces().some((s) => s.active && away.has(s.machine ?? null));
    this.start = this.items.length > 1 && !this.cardless ? 1 : 0;
    this.moved = 0;
    this.previews = {};
    this.handle = cx.focus_handle();
    this.handle.focus();
    for (const ms of [16, 100, 250, 500]) cx.timer.after(ms, (cx) => { if (!this.handle.is_focused()) { this.handle.focus(); cx.notify(); } });
    if (checking()) return;
    setShared("kchg-switcher.open", Date.now());
    setShared("kchg-switcher.opening", 0);
    for (const it of this.items) {
      if (!it.address || (false)) continue;
      cx.spawn(async (cx) => {
        const r = await exec("sh", ["-c", 'hc get "$1" --json 2>/dev/null; printf "\n@@SCREEN@@\n"; hc read "$1" 2>/dev/null | tail -n 400', "sh", it.address]);
        const [head, screen = ""] = (r.stdout ?? "").split("@@SCREEN@@");
        let msg = null;
        try { msg = JSON.parse(head).status?.msg ?? null; } catch (_e) { }
        const b = brief(screen);
        const raw = screen.split("\n").map((l) => l.replace(/\s+$/, "")).filter((l) => l.trim() && !NOISE.test(l.trim())).slice(-4);
        this.previews[it.tab] = { ...b, msg, raw };
        cx.notify();
      });
    }
  }

  recent() {
    const away = awayOf(machines()), sp = spaces().filter((s) => !away.has(s.machine ?? null)), ags = agents(), ps = panes(), name = namer();
    const titleOf = (tab, ag) => tab.named ? tab.name : (ag?.title || ((p) => (p ? name(p) : null))(ps.find((p) => p.tab === tab.id && p.focused) ?? ps.find((p) => p.tab === tab.id)) || tab.name);
    const out = [];
    for (const m of shared("kchg-switcher.mru") ?? []) {
      const s = sp.find((x) => x.id === m.space), tab = s?.tabs.find((x) => x.id === m.tab);
      if (!tab) continue;
      const ag = ags.find((a) => a.tab === tab.id), pane = ps.find((p) => p.tab === tab.id);
      out.push({
        space: s.id, tab: tab.id, spaceName: s.name, machine: s.machine,
        name: titleOf(tab, ag),
        app: ag?.app ?? ag?.program?.key ?? null, status: tab.status, address: ag?.address ?? pane?.terminal ?? null,
        since: tab.status === "working" ? tab.working_since : tab.changed_at,
      });
      if (out.length === SHOWN) break;
    }
    if (out.length < SHOWN) {
      const seen = new Set(out.map((o) => o.tab));
      const rest = sp.flatMap((s) => s.tabs.map((tab) => ({ s, tab }))).filter(({ tab }) => !seen.has(tab.id));
      const runs = (x) => Number(ags.some((a) => a.tab === x.tab.id));
      rest.sort((a, b) => runs(b) - runs(a) || (b.tab.changed_at ?? 0) - (a.tab.changed_at ?? 0));
      for (const { s, tab } of rest) {
        if (out.length === SHOWN) break;
        const ag = ags.find((a) => a.tab === tab.id), pane = ps.find((p) => p.tab === tab.id);
        out.push({ space: s.id, tab: tab.id, spaceName: s.name, machine: s.machine, name: titleOf(tab, ag),
          app: ag?.app ?? ag?.program?.key ?? null, status: tab.status, address: ag?.address ?? pane?.terminal ?? null,
          since: tab.status === "working" ? tab.working_since : tab.changed_at });
      }
    }
    return out;
  }

  done(cx) {
    setShared("kchg-switcher.open", 0);
    closeOverlay(props().overlay);
  }

  choose(i, cx) {
    const it = this.items[i];
    if (it) { run("space.select", { id: it.space }); run("tab.select", { id: it.tab }); }
    this.done(cx);
  }

  step(n, cx) {
    this.moved += n;
    cx.notify();
  }

  at() { return litCard(this.start, this.moved, shared("kchg-switcher.steps")?.total, this.items.length); }

  async close(_cx) { setShared("kchg-switcher.open", 0); }

  body(t, it, on) {
    const p = this.previews[it.tab];
    const box = v_flex().flex_1().min_h(0).overflow_hidden().px(12).py(8).gap(8).bg(t.background);
    if (!p) return box.child(div().text_size(11).text_color(t.dim).child(!it.address ? "no terminal" : "…"));
    if (!p.prompt && !p.reply && !(it.status === "working" && p.msg)) {
      return box.children(p.raw.map((l) => div().truncate().text_size(11).line_height("14px").text_color(t.muted).child(l)));
    }
    return box
      .when(Boolean(p.prompt), (el) => el.child(h_flex().gap(6).items_start()
        .child(div().flex_none().w(24).text_size(11).line_height("16px").text_color(t.dim).child("you"))
        .child(div().flex_1().min_w(0).truncate().text_size(12).line_height("16px").text_color(t.muted).child(p.prompt))))
      .child(it.status === "working" && p.msg
        ? h_flex().gap(6).items_start()
          .child(div().mt(4).flex_none().child(statusLight("working")))
          .child(div().flex_1().min_w(0).h(48).overflow_hidden().text_size(12).line_height("16px").text_color(t.foreground).child(p.msg))
        : div().h(48).overflow_hidden().text_size(12).line_height("16px").text_color(t.foreground).child(p.reply ?? ""));
  }

  status(t, st, since = null) {
    const words = { working: "working", blocked: "needs you", done: "done" };
    if (!words[st]) return div();
    return h_flex().gap(6).items_center().child(statusLight(st, 1, since)).child(words[st]);
  }

  render(cx) {
    if (this.off) return div();
    const t = theme();
    const lit = this.at();

    const z = Number(settings()?.zoom) || 1, vp = globalThis.window?.viewport_size?.();
    const avail = vp ? (vp.width * 0.98) / z : 1260;
    const n = Math.max(1, this.items.length);
    const CW = Math.round(Math.max(150, Math.min(232, (avail - 32 - 12 * (n - 1) - 40) / n)));
    const litLine = t.accent + "66";
    const cards = this.items.map((it, i) => {
      const on = i === lit;
      this.previews[it.tab];
      return v_flex().id(`card-${it.tab}`).w(CW).h(188).flex_none().rounded(8).overflow_hidden().cursor_pointer()
        .border(1).border_color(on ? t.accent : t.border)
        .bg(on ? kbFill(t) : t.chrome ?? t.surface)
        .on_click((_e, cx) => this.choose(i, cx))
        .child(h_flex().px(12).py(8).gap(6).items_start().flex_none().border_b(1).border_color(on ? litLine : t.border)
          .child(div().pt(1).flex_none().child(agentFace({ address: it.address, app: it.app }, FACE_SIZE.sm) ?? sessionMark(it.app ? { name: it.app } : null, FACE_SIZE.sm)))
          .child(v_flex().flex_1().min_w(0).gap(2)
            .child(div().truncate().text_size(13).line_height("18px").font_weight(on ? 700 : 500).text_color(t.foreground).child(it.name))
            .child(div().truncate().text_size(11).line_height("14px").text_color(t.dim).child(`${it.machine ? `${it.machine} · ` : ""}${it.spaceName}`))))
        .child(this.body(t, it, on))
        .child(h_flex().h(28).px(12).items_center().flex_none().border_t(1).border_color(on ? litLine : t.border).text_size(11).text_color(t.dim)
          .child(this.status(t, it.status, it.status === "done" ? it.since : null)).child(div().flex_1())
          .child(div().child(i === 0 && !this.cardless ? "now" : ago(it.since))));
    });

    return v_flex().id("kchg-switcher").size_full().items_center().justify_center()
      .track_focus(this.handle)
      .on_modifiers_changed((e, cx) => { if (!e.modifiers?.control) this.choose(this.at(), cx); })
      .on_key_down((e, cx) => {
        const k = e.key;
        if (k === "escape") { cx.stop_propagation(); return this.done(cx); }
        if (k === "enter") { cx.stop_propagation(); return this.choose(this.at(), cx); }
        if (k === "tab" || k === "right") { cx.stop_propagation(); return this.step(e.modifiers?.shift ? -1 : 1, cx); }
        if (k === "left") { cx.stop_propagation(); return this.step(-1, cx); }
      })
      .child(card(v_flex(), t)
        .child(v_flex().p(16).gap(12)
          .child(sectionHead(t, { id: "recent-head", name: "Recent sessions", icon: "mods/kchg-icons/clock.svg", iconColor: t.accent, px: 0 }))
          .child(this.items.length
            ? h_flex().gap(12).children(cards)
            : div().w(400).py(30).text_center().text_color(t.dim).child("No recent sessions yet.")))
        .child(cardFoot(t).child(keyHint(t, "Next", ["tab"])).child(keyHint(t, "Back", ["⇧", "tab"]))
          .child(keyHint(t, "Go", ["release ⌃"])).child(keyHint(t, "Close", ["esc"]))));
  }
}

guard(Switcher, "kchg-switcher");

export { Switcher as default };
