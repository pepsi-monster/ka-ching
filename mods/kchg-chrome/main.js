// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { View, div, svg, image } from 'gpui-kit';
import { h_flex } from 'gpui-base';
import { props, checking, home, layout, run, theme, updates, settings, window, setShared, exec, watchFolder } from 'herdr';
import { tip, glow } from './tip.js';
import { stopsEnd, stopsInit, stop, focusRoot } from './focus.js';
import { blockShown, sidebarParts } from './sidebar.js';
import { windowShown } from './onscreen.js';
import { readLimits, readAgy } from './limits.js';
import { watchLoop, liveAccounts, pacedRead, nextLimits, usageHeight, usageLines } from './usage.js';
import { kbFill } from './tokens.js';
import { openMachineAdd } from './machine.js';
import { guard } from './drawguard.js';
import { LIMITS } from './ours.js';
import { STOP } from './limitsread.js';

function layoutHidden(node, id) {
  const find = (n) => n?.id === id ? n : (n?.children ?? []).map(find).find(Boolean);
  const hit = find(node);
  return !hit || Boolean(hit.hidden);
}
const PX = "mods/kchg-icons/px/";
const WORDMARKS = {
  "term7-small": { file: "kw6-wordmark-term7-small.svg", w: 56, h: 9 },

};
const WORDMARK = "term7-small", SCALE = 1.5;
function wordmark() {
  const [name, scale] = [];
  const m = WORDMARKS[name] ?? WORDMARKS[WORDMARK], k = m.k ?? (Number(scale) || SCALE);
  return image(PX + m.file).flex_none().w(m.w * k).h(m.h * k);
}
const vaultShown = () => sidebarParts(layout()).stack?.active === "inbox";
class WorkspaceChrome extends View {
  async close() { stopsEnd(this); }

  init(_props, cx) {
    stopsInit(this, cx);
    if (props()?.footer && !checking()) {
      this.limits = { local: null, agy: null };
      const sleep = (cx) => (ms) => new Promise((done) => cx.timer.after(ms, () => done()));
      const fromFiles = (on) => (cx) => readLimits(on, sleep(cx));
      const read = async (cx, key, get) => {
        try {
          const got = await get(cx);
          if (got === null) return false;
          const next = nextLimits(this.limits, key, got), same = next === null;
          if (!same) { this.limits = next; setShared("usage.limits", this.limits); }
          const px = usageHeight(usageLines(liveAccounts(this.limits, Date.now() / 1000)).length);
          if (px !== this.usagePx) { this.usagePx = px; run("layout.resize", { id: "usage", px }); }
          if (!same) cx.notify();
          return true;
        } catch (_e) {
          return false;
        }
      };
      const busy = {}, again = {};
      const readOne = (cx, key, get) => {
        if (busy[key]) { again[key] = true; return Promise.resolve(true); }
        busy[key] = true;
        return read(cx, key, get).then((ok) => {
          busy[key] = false;
          if (again[key]) { again[key] = false; readOne(cx, key, get); }
          return ok;
        });
      };
      this.missed = false;
      let localAt = 0, localDue = false;
      const shown = () => windowShown() && blockShown(layout(), "sidebar");
      const readLocal = (cx) => {
        localAt = Date.now(); localDue = false;
        if (shown()) readOne(cx, "local", fromFiles(null)); else this.missed = true;
      };
      this.readLocal = readLocal;
      readLocal(cx);
      const wait = (ms) => new Promise((done) => cx.timer.after(ms, () => done()));
      for (const dir of [`${home()}/${LIMITS}`, `${home()}/.codex/sessions`]) {
        cx.spawn(async (cx) => watchLoop({ watch: async () => {
          if (dir.endsWith(LIMITS)) await exec("mkdir", ["-p", dir]).catch(() => {});
          return watchFolder(dir);
        }, wait, onChange: () => {
          const since = Date.now() - localAt;
          if (since >= 30000) readLocal(cx);
          else if (!localDue) { localDue = true; cx.timer.after(30000 - since, (cx) => readLocal(cx)); }
        } }));
      }
      const AGY_GAP = 5 * 60000, AGY_CLOCK = 30 * 60000;
      let agyOff = false;
      const askAgy = async () => {
        const got = await readAgy();
        if (got !== STOP) return got;
        agyOff = true;
        return null;
      };
      const agy = pacedRead({ gap: AGY_GAP, can: () => agyOff || shown(), miss: () => { this.missed = true; },
        run: (cx) => { if (!agyOff) readOne(cx, "agy", askAgy); }, after: (ms, go, cx) => cx.timer.after(ms, (cx) => go(cx)) });
      agy.go(cx);
      cx.timer.every(AGY_CLOCK, (cx) => agy.ask(cx));
      cx.spawn(async (cx) => watchLoop({ watch: () => watchFolder(`${home()}/.gemini/antigravity-cli/conversations`), wait, onChange: () => agy.ask(cx) }));
      this.readAll = (cx) => { readLocal(cx); agy.ask(cx); };
      this.jobs = [];
      cx.spawn(async (cx) => {
        for (;;) {
          if (!this.jobs.length) await new Promise((wake) => { this.wake = wake; });
          this.wake = null;
          for (const job of this.jobs.splice(0)) { try { job(cx); } catch (_) { } }
        }
      });
    }
  }

  later(fn) { this.jobs?.push(fn); this.wake?.(); }

  usageButton(t, lit, room = Infinity) {
    const L = this.limits ?? {}, now = Date.now() / 1000;
    const live = liveAccounts(L, now);
    if (!live.length && layoutHidden(layout(), "usage")) return null;
    const groups = [], names = [];
    const MACHINE = {};
    let lastMachine = null;
    for (const a of live) {
      if (!a.glance) continue;
      if (lastMachine !== a.machine) { groups.push([]); names.push(MACHINE[a.machine] ?? a.machine); }
      lastMachine = a.machine;
      groups.at(-1).push(a.glance);
    }
    const CH = 7.3, wide = (p) => `${p.pct}%`.length * CH + (p.win === "wk" ? 3 + 2 * 6.7 : 0);
    const widthOf = (gs, gauge, cut) => 18 + (gauge ? 21 : 0) + (cut ? 12 : 0) + gs.reduce((w, g, i) => w + (i ? 11 : 0) + g.reduce((v, p, j) => v + (j ? 5 : 0) + wide(p), 0), 0);
    const top = (g) => g.reduce((m, p) => (p.pct > m.pct ? p : m));
    const tiers = [[groups, true], [groups.map((g) => [top(g)]), true], [groups.length ? [[top(groups.flat())]] : [], true], [groups.length ? [[top(groups.flat())]] : [], false]];
    const at = tiers.findIndex(([gs, g], i) => widthOf(gs, g, i > 0) <= room);
    const [fit, gauge] = tiers[at < 0 ? tiers.length - 1 : at], cut = at !== 0 && groups.flat().length > fit.flat().length;
    const words = (p) => `${p.pct}%${p.win === "wk" ? " wk" : ""}`;
    const full = live.filter((a) => a.glance).map((a) => `${a.label} ${words(a.glance)}`).join(" · ");
    const parts = [];
    fit.forEach((g, i) => {
      if (i) parts.push(div().w(1).h(12).bg(t.border));
      for (const p of g) {
        parts.push(h_flex().gap(2).items_end().text_color(p.pct >= 90 ? t.blocked : p.pct >= 75 ? t.ansi3 : lit("usage"))
          .child(div().text_size(12).child(`${p.pct}%`))
          .when(p.win === "wk", (el) => el.child(div().text_size(11).text_color(t.dim).child("wk"))));
      }
    });
    if (cut) parts.push(h_flex().gap(4).items_center().child(parts.pop()).child(div().text_size(12).text_color(t.dim).child("…")));
    const shown = !layoutHidden(layout(), "usage");
    const weekly = groups.flat().some((p) => p.win === "wk");
    const label = `${shown ? "Hide usage" : "Usage limits"}${full ? ` · ${full}` : ""}${weekly ? " (wk: no 5-hour window, the week's use)" : ""}`;
    return tip(this, t, "usage", label, stop(this, t, "usage", h_flex().id("usage").h(32).pl(8).pr(10).gap(6).flex_none().items_center().rounded(8)
      .text_size(12).text_color(lit("usage", shown ? t.foreground : t.dim)).bg(shown ? t.hover : t.chrome).hover(s => s.bg(t.hover)).on_hover(glow(this, "usage"))
      .role("button").accessibility_label(label)
      .on_click((_e, cx) => { this.hot = null; run("layout.toggle", { id: "usage" }); cx.notify(); })
      .when(gauge, (el) => el.child(svg("mods/kchg-usage/gauge.svg").size(14).mr(2)))
      .children(parts.length || true ? parts : [div().child("–")]), 8));
  }

  render() {
    if (props()?.footer && this.missed && windowShown() && blockShown(layout(), "sidebar")) { this.missed = false; this.later((cx) => this.readAll?.(cx)); }
    const t = theme();
    const lit = (id, color = t.dim) => (this.hot === id ? t.foreground : color);
    if (props()?.footer) {
      const ready = updates().app.ready;
      const button = (id, glyph, label, action, key) => tip(this, t, id, label, stop(this, t, id, div().id(id).size(32).flex_none().flex().items_center().justify_center().rounded(8)
        .text_color(lit(id)).hover(s => s.bg(t.hover)).on_hover(glow(this, id))
        .role("button").accessibility_label(label)
        .on_click((_e, cx) => { this.hot = null; action(); cx.notify(); })
        .child(glyph), 8), { action: key });
      const zoom = Number(settings()?.zoom) || 1;
      const room = (this.footW ? this.footW - 16 - 64 - 8 - 12 - (ready ? 80 : 0) : Infinity) ;
      let foot = div().size_full().bg(t.chrome).px(8).pt(4);
      foot = foot.on_size_change((size, cx) => { const w = size.width / zoom; if (Math.abs((this.footW ?? 0) - w) > 0.5) { this.footW = w; cx.notify(); } });
      return focusRoot(this, foot
        .child(h_flex().h(32).gap(4).items_center()
        .child(button("settings", svg("mods/kchg-chrome/icons/settings.svg").size(14), "Settings", () => run("app.settings"), "app.settings"))
        .child(button("add-machine", svg("mods/kchg-chrome/icons/server.svg").size(14), "Add machine", () => (openMachineAdd() )))
        .children([this.usageButton(t, lit, room)].filter(Boolean) )
        .child(div().flex_1())
        .when(Boolean(ready), el => el.child(tip(this, t, "app-update", `Update ${ready} downloaded. Click to restart`, stop(this, t, "app-update", div().id("app-update").h(32).px(12).flex_none().flex().items_center()
          .rounded_full().bg(kbFill(t)).text_size(12).text_color(t.accent).hover(s => s.bg(t.accent + "40")).on_hover(glow(this, "app-update"))
          .role("button").accessibility_label(`Restart into Herdr ${ready}`)
          .on_click(() => run("app.update")).child("Update"), 16))))));
    }
    const inbox = vaultShown(), w = window();
    const left = w?.platform === "macos" && !w?.fullscreen ? (68 + 16 - 2) / (settings().zoom || 1) - 6 : 8;
    const name = tip(this, t, "home", "Collect all done coins!", h_flex().id("home").h(28).min_w(0).pl(6).items_center()
      .role("image").accessibility_label("Ka-Ching!").on_hover(glow(this, "home")).child(wordmark()), { below: true });
    if (props()?.pocket) return h_flex().id("brand").size_full().bg(t.chrome).pl(left).pr(8).items_center().child(name);
    return focusRoot(this, h_flex().id("brand").size_full().bg(t.chrome).pl(left).pr(8).items_center()
      .child(name)
      .child(div().flex_1())
      .child(tip(this, t, "sidebar-mode", inbox ? "Show lists" : "Show vault", stop(this, t, "sidebar-mode", div().id("sidebar-mode").size(28).flex_none().flex().items_center().justify_center().rounded(8)
        .text_color(lit("sidebar-mode")).hover(s => s.bg(t.hover)).on_hover(glow(this, "sidebar-mode"))
        .role("button").accessibility_label(inbox ? "Show lists" : "Show vault")
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .on_click(() => run("kchg-tabs.sidebar"))
        .child(svg(`mods/kchg-chrome/icons/${inbox ? "layout-list" : "circle-check"}.svg`).size(16)), 8), { action: "kchg-tabs.sidebar", below: true }))
      .child(tip(this, t, "sidebar-toggle", "Hide sidebar", stop(this, t, "sidebar-toggle", div().id("sidebar-toggle").size(28).flex_none().flex().items_center().justify_center().rounded(8)
        .text_color(lit("sidebar-toggle")).hover(s => s.bg(t.hover)).on_hover(glow(this, "sidebar-toggle"))
        .role("button").accessibility_label("Hide sidebar")
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .on_click(() => { this.hot = null; run("layout.toggle", { id: "sidebar" }); })
        .child(svg("mods/kchg-chrome/icons/panel-left.svg").size(16)), 8), { action: "layout.toggle:sidebar", below: true })));
  }
}

guard(WorkspaceChrome, "kchg-chrome");

export { WorkspaceChrome as default };
