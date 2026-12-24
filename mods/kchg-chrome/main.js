// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { View, div, svg, image } from 'gpui-kit';
import { h_flex } from 'gpui-base';
import { theme, props, updates, settings, run, window, layout } from 'herdr';
import { tip, glow } from './tip.js';
import { stopsEnd, stopsInit, focusRoot, stop } from './focus.js';
import { sidebarParts } from './sidebar.js';
import { kbFill } from './tokens.js';
import { guard } from './drawguard.js';

const PX = "mods/kchg-icons/px/";
const WORDMARKS = {
  "term7-small": { file: "kw6-wordmark-term7-small.svg", w: 56, h: 9 },
  ...({}),
};
const WORDMARK = "term7-small", SCALE = 1.5;
function wordmark() {
  const [name, scale] = String("").split(":");
  const m = WORDMARKS[name] ?? WORDMARKS[WORDMARK], k = m.k ?? (Number(scale) || SCALE);
  return image(PX + m.file).flex_none().w(m.w * k).h(m.h * k);
}
const vaultShown = () => sidebarParts(layout()).stack?.active === "inbox";
class WorkspaceChrome extends View {
  async close() { stopsEnd(this); }

  init(_props, cx) {
    stopsInit(this, cx);
  }

  render() {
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
      this.footW ? this.footW - 16 - 64 - 8 - 12 - (ready ? 80 : 0) : Infinity;
      return focusRoot(this, div().size_full().bg(t.chrome).px(8).pt(4)
        .on_size_change((size, cx) => { const w = size.width / zoom; if (Math.abs((this.footW ?? 0) - w) > 0.5) { this.footW = w; cx.notify(); } })
        .child(h_flex().h(32).gap(4).items_center()
        .child(button("settings", svg("mods/kchg-chrome/icons/settings.svg").size(14), "Settings", () => run("app.settings"), "app.settings"))
        .child(button("add-machine", svg("mods/kchg-chrome/icons/server.svg").size(14), "Add machine", () => (run("mod.open", { name: "machine-add" }))))
        .children([])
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
