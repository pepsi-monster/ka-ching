// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { restJob, FACE_SIZE } from './marks.js';
import { View, div, svg } from 'gpui-kit';
import { h_flex } from 'gpui-base';
import { props, nextCommand, shared, setShared, openOverlay, run, focused, notify, panes, exec, layout, settings, theme, spaces, terminals, setBadge, agents } from 'herdr';
import { commandItems } from './commands.js';
import { openRename } from './rename.js';
import { openKeys } from './keylist.js';
import { onSwitchKey } from './switchsteps.js';
import { afterDraw } from './afterdraw.js';
import { markStack, paneMarks, STACK_ROOMY } from './faces.js';
import { overlayOpen } from './overlay.js';
import { windowWidth } from './pocket.js';
import { badgeText } from './badge.js';
import { doneLogJob } from './doneat.js';
import { sessionStatuses } from './tree.js';
import { inPocket as inPocket$1 } from './mode.js';
import { guard } from './drawguard.js';

const inPocket = () => inPocket$1();
const findNode = (n, id) => n?.id === id ? n : (n?.children ?? []).reduce((hit, c) => hit ?? findNode(c, id), null);
const SETTLE = 30;
const sidebarW = (tree = layout()) => { const s = findNode(tree, "sidebar"); return s && !s.hidden ? (Number(s.size?.px) || 0) + 1 : 0; };
const windowW = (raw, zoom) => windowWidth(raw, zoom, inPocket(), sidebarW());
const RENAMES = { "tab.rename": "tab", "space.rename": "space" };
const KEY_ARG = { "pane.split": "direction", "pane.swap": "direction", "layout.toggle": "id", "mod.open": "name" };
function runKey(action) {
  const at = action.indexOf(":"), cmd = at < 0 ? action : action.slice(0, at), arg = at < 0 ? null : action.slice(at + 1);
  if (KEY_ARG[cmd]) return run(cmd, { [KEY_ARG[cmd]]: arg });
  if (RENAMES[cmd]) return openRename(RENAMES[cmd]);
  if (/^(pane|tab|space|layout|app)\./.test(cmd)) return run(cmd);
  run(action);
}

const BADGE = { text: undefined };

class TermHeading extends View {
  init(_props, cx) {
    this.home = "";
    this.seq = 0;
    this.jobs = [];
    cx.spawn(async (cx) => {
      for (;;) {
        if (!this.jobs.length) await new Promise((wake) => { this.wake = wake; });
        this.wake = null;
        for (const job of this.jobs.splice(0)) { try { job(cx); } catch (_) { } }
      }
    });
    if (!props()?.only) return this.headingInit(cx);
    cx.spawn(async (cx) => {
      for (;;) {
        let c = await nextCommand();
        try {
        if (c === "none") continue;
        if (c === "keys") { openKeys(); continue; }
        if (typeof c === "string" && c.startsWith("wide:")) { runKey(c.slice(5)); continue; }
        if (typeof c === "string" && c.startsWith("num:")) c = `nav:kchg-tabs.tab:${c.slice(4)}`;
        if (typeof c === "string" && c.startsWith("cmd:")) { commandItems().find((x) => x.id === c.slice(4))?.run(); continue; }
        if (c === "switch" || c === "switch-back") {
          const n = c === "switch" ? 1 : -1;
          const d = onSwitchKey({ openAt: shared("kchg-switcher.open"), openingAt: shared("kchg-switcher.opening"), steps: shared("kchg-switcher.steps") }, n, Date.now());
          setShared("kchg-switcher.steps", d.steps);
          if (d.open) { setShared("kchg-switcher.opening", Date.now()); openOverlay({ mod: "kchg-switcher", kind: "dialog", frame: "none", width: 0.98, height: 324, props: { dir: n > 0 ? "next" : "back" } }); }
          continue;
        }
        if (c === "close") {
          if (await overlayOpen()) { run("overlay.close"); continue; }
          const owner = shared("keynav.focus") ?? null;
          const f = focused();
          if (f?.terminal && !f.pane) { run("overlay.close"); continue; }
          if (!owner && (true)) run("kchg-tabs.close-pane");
          continue;
        }
        if (typeof c === "string" && c.startsWith("nav:")) {
          const before = shared("keynav.focus") ?? null, term = before ? focused()?.terminal : null;
          if (term) run("pane.focus", { terminal: term });
          run(c.slice(4));
          if (before) cx.timer.after(30, () => { if ((shared("keynav.focus") ?? null) === before) setShared("keynav.focus", null); });
          continue;
        }
        if (typeof c !== "string" || !c.startsWith("go:")) continue;
        const before = shared("keynav.focus") ?? null;
        if (before && this.atEdge(before, c.slice(3))) continue;
        run("pane.go", { direction: c.slice(3) });
        if (before) cx.timer.after(30, () => { if ((shared("keynav.focus") ?? null) === before) setShared("keynav.focus", null); });
        } catch (e) {
          notify({ title: "Couldn't do that", body: String(e?.message ?? e).slice(0, 120), level: "error" });
        }
      }
    });
  }

  headingInit(cx) {
    this.lastTab = null;
    try { this.visits = JSON.parse(localStorage.getItem("visits") ?? "{}"); } catch (_) { this.visits = {}; }
    if (!Object.keys(this.visits).length) {
      const now = Date.now();
      (shared("kchg-switcher.mru") ?? []).forEach((m, i) => { for (const p of panes()) if (p.tab === m.tab) this.visits[p.pane] = now - (i + 1) * 1000; });
    }
    setShared("visit.at", this.visits);
    cx.spawn(async (cx) => {
      try { this.home = (await exec("sh", ["-c", "printf %s \"$HOME\""])).stdout; cx.notify(); } catch (_) { }
    });
  }

  noteFocus() {
    {
      const f = focused();
      if (f?.pane && f.pane !== this.lastPane) {
        this.lastPane = f.pane;
        this.visits[f.pane] = Date.now();
        const keep = Object.entries(this.visits).sort((a, b) => b[1] - a[1]).slice(0, 300);
        this.visits = Object.fromEntries(keep);
        try { localStorage.setItem("visits", JSON.stringify(this.visits)); } catch (_) {}
        setShared("visit.at", { ...this.visits });
      }
      if (!f?.tab || f.tab === this.lastTab) return;
      this.lastTab = f.tab;
      const mru = (shared("kchg-switcher.mru") ?? []).filter((m) => m.tab !== f.tab);
      setShared("kchg-switcher.mru", [{ space: f.space, tab: f.tab }, ...mru].slice(0, 12));
    }
  }

  atEdge(owner, dir) {
    if (owner === "tree" || owner === "activity") {
      if (dir === "left") return true;
      if (dir === "up") return owner === "tree" || findNode(layout(), "tree")?.hidden === true;
      if (dir === "down") return owner === "activity" || findNode(layout(), "activity")?.hidden === true;
      return false;
    }
    return false;
  }

  measured(raw, cx) {
    this.raw = raw;
    this.zoom = Number(settings()?.zoom) || 1;
    const n = ++this.seq;
    this.win = windowW(raw, this.zoom);
    cx.timer.after(SETTLE, (cx) => {
      if (n !== this.seq) return;
      if (shared("kchg-heading.win") !== this.win) setShared("kchg-heading.win", this.win);
    });
  }

  later(fn) { this.jobs?.push(fn); this.wake?.(); }

  paneName() {
    const f = focused(), p = f?.pane ? panes().find((x) => x.pane === f.pane) : null;
    const title = String(p?.title ?? "").replace(/^[^\p{L}\p{N}~\/.]+/u, "").trim();
    if (!title || /^t[0-9a-z]{1,4}$/.test(title)) return String(p?.cwd ?? f?.cwd ?? "").split("/").filter(Boolean).pop() ?? title;
    return title;
  }

  render(cx) {
    const t = theme();
    if (props()?.only) {
      const sp = spaces();
      const statuses = sessionStatuses({ spaces: sp, panes: panes(), terminals: terminals() });
      const j = doneLogJob(this, { spaces: sp, statuses });
      if (j) this.later(j);
      try { const text = badgeText(statuses); if (text !== BADGE.text) { BADGE.text = text; setBadge(text); } } catch (_e) { }
      const r = restJob(this);
      if (r) this.later(r);
    }
    const zoom = Number(settings()?.zoom) || 1;
    if (props()?.only && this.raw && zoom !== this.zoom) this.later((cx) => this.measured(this.raw, cx));
    if (props()?.measure) return div().id("measure").size_full().when(!props()?.only, (el) => el.bg(t.border))
      .on_size_change((size, cx) => { if (props()?.only) this.measured(size.width, cx); });
    const on = !shared("keynav.focus");
    const fo = focused();
    if (((fo?.pane && fo.pane !== this.lastPane) || (fo?.tab && fo.tab !== this.lastTab)) && !this.noting) {
      this.noting = true;
      afterDraw(cx, () => { this.noting = false; this.noteFocus(); });
    }
    const cwd = focused()?.cwd ?? "";
    const where = this.home && cwd.startsWith(this.home) ? `~${cwd.slice(this.home.length)}` : cwd;
    const name = this.paneName();
    const term = focused()?.terminal; term && agents().some((a) => a.address === term) ? term : null;
    return h_flex().id("root").size_full().h(32).px(12).gap(6).items_center().bg(t.background).text_size(12)
      .border_t(1).border_color(t.border)
      .text_color(on ? t.accent : t.dim)
      .child(((ms) => ms.length
        ? markStack(ms, FACE_SIZE.sm, STACK_ROOMY)
        : svg("mods/kchg-icons/terminal.svg").size(12).flex_none().text_color(on ? t.accent : t.dim))(focused()?.tab ? paneMarks(t, focused().tab, FACE_SIZE.sm, focused().pane, null, null, STACK_ROOMY) : []))
      .child(div().flex_none().child("TERMINAL"))
      .when(Boolean(name), (el) => el
        .child(div().flex_none().text_color(t.dim).child("·"))
        .child(div().min_w(0).truncate().text_color(on ? t.foreground : t.muted).child(name)))
      .child(div().flex_1())
      .child(div().min_w(0).truncate().text_size(11).text_color(t.dim).child(where))
      .children([]);
  }
}

guard(TermHeading, "kchg-heading");

export { TermHeading as default, runKey };
