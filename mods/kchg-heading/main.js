// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { restJob, FACE_SIZE } from './marks.js';
import { View, div, svg } from 'gpui-kit';
import { h_flex } from 'gpui-base';
import { home, shared, props, checking, readTextFile, appHome, layout, nextCommand, setShared, openOverlay, run, focused, notify, panes, agents, spaces, settings, theme, terminals, setBadge } from 'herdr';
import { commandItems } from './commands.js';
import { keepResumeMap, askRestore, runRestore } from './restore.js';
import { fitWidth } from './dialog.js';
import { openRename } from './rename.js';
import { openKeys } from './keylist.js';
import { onSwitchKey } from './switchsteps.js';
import { afterDraw } from './afterdraw.js';
import { markStack, paneMarks, STACK_ROOMY } from './faces.js';
import { closeFront } from './overlay.js';
import { iconButton } from './button.js';
import { MAIN, chatButton, savedWide, wideOf, savedFits, roomTerminal, wideBack, narrowCalls, wideCalls, cameBack, nextRecent, modeFor, narrowNow, startedFrom, kachingDecide, foldDecide, panelWidth, pocketPlan, chatReturns, arrangeAsk, pocketCheckDecide, askStep, windowWidth } from './pocket.js';
import { keepPings } from './pings.js';
import { badgeText } from './badge.js';
import { doneLogJob } from './doneat.js';
import { sessionStatuses } from './tree.js';
import { inPocket as inPocket$1 } from './mode.js';
import { guard } from './drawguard.js';

const inPocket = () => inPocket$1();
const findNode = (n, id) => n?.id === id ? n : (n?.children ?? []).reduce((hit, c) => hit ?? findNode(c, id), null);
const hasMod = (n, mod) => n?.content?.mod === mod || (n?.children ?? []).some((c) => hasMod(c, mod));
function barButtons(tree = layout()) {
  return panels(tree, true);
}
function panels(tree = layout(), withChat = false) {
  const body = findNode(tree, "work-body")?.children ?? [];
  const bar = findNode(tree, "kchg-panel-bar")?.content;
  const known = ["kchg-chat"];
  const mods = bar?.mod === "kchg-panel-bar"
    ? ((o) => [...o, ...known.filter((m) => !o.includes(m))])(shared("kchg-panel-bar.order") ?? bar.props?.order ?? [])
    : known;
  return mods.filter((mod) => withChat || !(mod === "kchg-chat" && inPocket()))
    .map((mod) => ({ mod, id: mod === "kchg-chat" && inPocket() ? POCKET_MAIN : body.find((b) => hasMod(b, mod))?.id }))
    .filter((p) => withChat || p.id);
}
const SETTLE = 30, KC_SETTLE = 500;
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
const columns = (tree = layout()) => (findNode(tree, "work-body")?.children ?? []).map((c) => c.id).filter((id) => id !== "main-col");
const POCKET_MAIN = MAIN;
const panelOf = (mod) => panels().find((p) => p.mod === mod)?.id ?? null;

const BADGE = { text: undefined };

class TermHeading extends View {
  init(_props, cx) {
    this.home = home();
    this.seq = 0;
    this.lastWin = Number(shared("kchg-heading.win")) || 0;
    this.jobs = [];
    cx.spawn(async (cx) => {
      for (;;) {
        if (!this.jobs.length) await new Promise((wake) => { this.wake = wake; });
        this.wake = null;
        for (const job of this.jobs.splice(0)) { try { job(cx); } catch (_) { } }
      }
    });
    if (!props()?.only) return this.headingInit(cx);
    if (!checking()) keepResumeMap(cx, { notify });
    readTextFile(`${appHome()}/layouts/ka-ching.json`).then((txt) => { try { this.fileTree = JSON.parse(txt); } catch (_) { } }).catch(() => {});
    keepPings(cx);
    if (inPocket()) {
      const main = findNode(layout(), POCKET_MAIN), lone = main?.hidden ? this.pocketShown()[0] : null;
      const mod = lone ? panels().find((p) => p.id === lone)?.mod : null;
      if (mod) this.giveKeyboard(mod, cx, lone, null, { limit: 50, fresh: true }); else this.giveKeyboard("kchg-chat", cx, POCKET_MAIN, null, { limit: 50, fresh: true });
    }
    cx.spawn(async (cx) => {
      for (;;) {
        let c = await nextCommand();
        try {
        if (c === "none") continue;
        if (c === "keys") { openKeys(); continue; }
        if (c === "restore") { this.restoreAsk(); continue; }
        if (c === "restore-run") { this.restoreRun(); continue; }
        if (typeof c === "string" && c.startsWith("wide:")) { if (!inPocket()) runKey(c.slice(5)); continue; }
        if (typeof c === "string" && c.startsWith("num:")) c = inPocket() ? `room:${c.slice(4)}` : `nav:kchg-tabs.tab:${c.slice(4)}`;
        if (inPocket() && (c === "switch" || c === "switch-back" || (typeof c === "string" && c.startsWith("nav:")))) continue;
        if (typeof c === "string" && c.startsWith("cmd:")) { commandItems().find((x) => x.id === c.slice(4))?.run(); continue; }
        if (c === "switch" || c === "switch-back") {
          const n = c === "switch" ? 1 : -1;
          const d = onSwitchKey({ openAt: shared("kchg-switcher.open"), openingAt: shared("kchg-switcher.opening"), steps: shared("kchg-switcher.steps") }, n, Date.now());
          setShared("kchg-switcher.steps", d.steps);
          if (d.open) { setShared("kchg-switcher.opening", Date.now()); openOverlay({ mod: "kchg-switcher", kind: "dialog", frame: "none", width: 0.98, height: 324, props: { dir: n > 0 ? "next" : "back" } }); }
          continue;
        }
        if (inPocket() && typeof c === "string" && (c.startsWith("open:") || c.startsWith("panel:") || c.startsWith("pocket:") || c.startsWith("show:"))) {
          const p = c.startsWith("panel:") ? barButtons()[Number(c.slice(6)) - 1] : barButtons().find((x) => x.mod === c.slice(c.indexOf(":") + 1));
          if (!p?.id) continue;
          if (p.mod === "kchg-chat") {
            const { click } = chatButton(Boolean(findNode(layout(), POCKET_MAIN)?.hidden));
            if (click === "bring") this.withChat(cx, () => {}); else this.giveKeyboard("kchg-chat", cx, POCKET_MAIN);
            continue;
          }
          const shown = this.pocketShown(), on = shown.includes(p.id), owns = (shared("keynav.focus") ?? null) === p.mod;
          if (on && (c.startsWith("show:") || (c.startsWith("open:") && !owns))) this.giveKeyboard(p.mod, cx);
          else if (on) this.pocketClose(p.id, cx);
          else { this.pocketArrange([...shown.filter((x) => x !== p.id), p.id], cx, { callerAsks: true }); this.giveKeyboard(p.mod, cx); }
          continue;
        }
        if (inPocket() && typeof c === "string" && c.startsWith("room:")) {
          const n = c.slice(5);
          this.withChat(cx, () => run(`kchg-chat.room:${n}`));
          continue;
        }
        if (typeof c === "string" && (c.startsWith("open:") || c.startsWith("panel:") || c.startsWith("show:"))) {
          const p = c.startsWith("panel:") ? panels()[Number(c.slice(6)) - 1] : panels().find((x) => x.mod === c.slice(c.indexOf(":") + 1));
          if (!p) continue;
          const { mod, id } = p, node = findNode(layout(), id);
          if (!c.startsWith("show:") && node && !node.hidden && (shared("keynav.focus") ?? null) === mod) { this.closePanel(mod, cx); continue; }
          if (node?.hidden) run("layout.show", { id });
          this.giveKeyboard(mod, cx);
          continue;
        }
        if ((c === "chat" || (typeof c === "string" && c.startsWith("chat:")))) {
          this.openChat(c, cx);
          continue;
        }
        if (c === "close") {
          if (await closeFront()) continue;
          const owner = shared("keynav.focus") ?? null;
          if (inPocket()) {
            const shown = this.pocketShown(), mine = owner ? panelOf(owner) : null;
            if (mine && shown.includes(mine)) this.pocketClose(mine, cx);
            else if (shown.length && findNode(layout(), POCKET_MAIN)?.hidden) this.pocketClose(shown[shown.length - 1], cx);
            else run("kchg-chat.back");
            continue;
          }
          const f = focused();
          if (f?.terminal && !f.pane) { run("overlay.close"); continue; }
          if (owner && panelOf(owner)) this.closePanel(owner, cx);
          else if (!owner && f?.pane && (Date.now() - (this.lastPanelClosed ?? 0) > 1000)) run(`kchg-tabs.close-pane:${f.pane}`);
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
        if (inPocket()) { this.pocketGo(c.slice(3), before, cx); continue; }
        if (before && this.atEdge(before, c.slice(3))) continue;
        run("pane.go", { direction: c.slice(3) });
        if (before) cx.timer.after(30, () => { if ((shared("keynav.focus") ?? null) === before) setShared("keynav.focus", null); });
        } catch (e) {
          notify({ title: "Couldn't do that", body: String(e?.message ?? e).slice(0, 120), level: "error" });
        }
      }
    });
  }

  async restoreAsk() {
    const open = (cardProps) => openOverlay({ mod: "kchg-actions", kind: "dialog", frame: "none", width: fitWidth(512), props: cardProps });
    return askRestore({ notify, open });
  }
  async restoreRun() {
    return runRestore({ notify });
  }

  headingInit(cx) {
    this.lastTab = null;
    try { this.visits = JSON.parse(localStorage.getItem("visits") ?? "{}"); } catch (_) { this.visits = {}; }
    if (!Object.keys(this.visits).length) {
      const now = Date.now();
      (shared("kchg-switcher.mru") ?? []).forEach((m, i) => { for (const p of panes()) if (p.tab === m.tab) this.visits[p.pane] = now - (i + 1) * 1000; });
    }
    setShared("visit.at", this.visits);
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

  openChat(c, cx) {
    if (inPocket()) {
      const key = c.startsWith("chat:") ? c.slice(5) : null;
      return this.withChat(cx, () => {
        if (key) setShared("kchg-chat.open", { key, at: Date.now() });
        run("kchg-chat.focus");
      });
    }
    const p = panels().find((x) => x.mod === "kchg-chat");
    if (!p) return;
    const node = findNode(layout(), p.id), shown = node && !node.hidden;
    const f = focused(), ag = c === "chat" && f?.terminal ? agents().find((a) => a.address === f.terminal) : null;
    const key = c.startsWith("chat:") ? c.slice(5) : ag?.address ?? null;
    if (c === "chat" && shown) {
      const room = shared("kchg-chat.room")?.key ?? null;
      if ((key && room === key) || (!key && (shared("keynav.focus") ?? null) === "kchg-chat")) return this.closePanel("kchg-chat", cx);
    }
    if (key) setShared("kchg-chat.open", { key, at: Date.now() });
    if (!shown) run("layout.show", { id: p.id });
    this.giveKeyboard("kchg-chat", cx);
  }

  handOver(cx, brought = null) {
    if (!inPocket()) { const f = focused(), term = brought ?? f?.terminal ?? f?.shown; if (term) run("pane.focus", { terminal: term }); return; }
    const main = findNode(layout(), POCKET_MAIN), lone = main?.hidden ? this.pocketShown()[0] : null;
    const mod = lone ? panels().find((p) => p.id === lone)?.mod : null;
    this.giveKeyboard(mod ?? "kchg-chat", cx, mod ? lone : POCKET_MAIN, null, { limit: 50, fresh: true });
  }
  giveKeyboard(mod, cx, node0 = null, then = null, opts = {}) {
    const ask = (this.asking = (this.asking ?? 0) + 1), where = inPocket();
    let s = { tries: 0, upAt: null, from: shared("keynav.focus") ?? null };
    const go = (cx) => {
      if (ask !== this.asking) return;
      if (inPocket() !== where) return then?.(false);
      const id = node0 ?? panelOf(mod), node = id ? findNode(layout(), id) : null;
      const r = askStep(mod, s, { focus: shared("keynav.focus") ?? null, shown: Boolean(node && !node.hidden) }, opts);
      s = r.s;
      if (r.act === "done") return then?.(true);
      if (r.act === "stop") return then?.(false);
      if (r.act === "ask") run(`${mod}.focus`);
      cx.timer.after(100, go);
    };
    go(cx);
  }
  atEdge(owner, dir) {
    if (owner === "tree" || owner === "activity") {
      if (dir === "left") return true;
      if (dir === "up") return owner === "tree" || findNode(layout(), "tree")?.hidden === true;
      if (dir === "down") return owner === "activity" || findNode(layout(), "activity")?.hidden === true;
      return false;
    }
    const id = panelOf(owner);
    if (!id) return false;
    if (dir === "up" || dir === "down") return true;
    if (dir === "left") return false;
    const tree = layout(), order = (findNode(tree, "work-body")?.children ?? []).map((b) => b.id);
    return !order.slice(order.indexOf(id) + 1).some((b) => { const n = findNode(tree, b); return n && !n.hidden; });
  }

  modeTo(to, { again = false } = {}) {
    const tree = layout();
    if (!tree) return;
    const find = (id) => findNode(tree, id), cols = columns(tree), narrow = to === "pocket";
    const saved = narrow && !again ? savedWide({ ...wideOf(find, cols), win: this.kc?.win }, shared("kchg-heading.narrow")?.chat) : null;
    if (saved && shared("kchg-heading.folded") === true) { saved.sidebar = true; delete saved.win; setShared("kchg-heading.folded", false); }
    const saidBack = savedFits(shared("kchg-heading.wide"), cols) ? shared("kchg-heading.wide") : this.fileWide(cols);
    const alone = narrow ? (shared("kchg-heading.narrow")?.alone ?? null) : null, was = shared("kchg-heading.alone") ?? null;
    const term = narrow || again ? null : roomTerminal({ room: shared("kchg-chat.room"), alone: was,
      chatShown: Boolean(find(MAIN) && !find(MAIN).hidden), agents: agents(), spaces: spaces() });
    const back = narrow ? null : wideBack(saidBack, term);
    const calls = narrow ? narrowCalls(find, cols, alone) : wideCalls(find, back, cols);
    for (const [command, args] of calls) run(command, args);
    if (term) { run("space.select", { id: term.space }); run("tab.select", { id: term.tab }); }
    if (again) return;
    if (!narrow) this.kc = cameBack(saidBack, { shown: panels(tree).map((p) => p.id).filter((id) => back.cols?.[id] && !back.cols[id].hidden), zoom: this.zoom, sidebar: back.sidebar ? (Number(find("sidebar")?.size?.px) || 0) + 1 : 0 });
    const lone = narrow && alone && calls.some(([c, a]) => c === "layout.hide" && a.id === MAIN) ? alone : null;
    this.recent = lone ? [lone] : [];
    setShared("keynav.focus", null);
    if (saved) setShared("kchg-heading.wide", saved);
    if (!narrow) setShared("kchg-heading.narrow", term ? { alone: was, chat: Boolean(saidBack.cols?.[MAIN]?.hidden) } : { alone: was });
    setShared("kchg-heading.alone", lone);
    setShared("kchg-heading.pocket", narrow);
    setShared("kchg-heading.switched", { at: Date.now(), to, ...(term ? { terminal: term.address } : {}) });
  }

  fileWide(cols) {
    const tree = this.fileTree ?? layout(), find = (id) => findNode(tree, id), w = wideOf(find, cols);
    return this.fileTree ? w : { ...w, sidebar: true };
  }

  pocketShown(given) {
    const tree = given ?? layout();
    const ids = panels(tree).map((p) => p.id).filter((id) => findNode(tree, id) && !findNode(tree, id).hidden);
    return nextRecent(this.recent, ids);
  }

  measured(raw, cx) {
    this.raw = raw;
    this.zoom = Number(settings()?.zoom) || 1;
    const n = ++this.seq;
    this.win = windowW(raw, this.zoom);
    {
      const { to } = modeFor(this.win, inPocket());
      if (to) { this.modeTo(to); return; }
      const tree = layout(), find = (id) => findNode(tree, id);
      if (tree && narrowNow(find) !== inPocket()) this.modeTo(inPocket() ? "pocket" : "ka-ching", { again: true });
    }
    cx.timer.after(SETTLE, (cx) => {
      if (n !== this.seq) return;
      if (shared("kchg-heading.win") !== this.win) setShared("kchg-heading.win", this.win);
      this.pocketCheck();
    });
    cx.timer.after(KC_SETTLE, () => { if (n === this.seq) this.kachingCheck(layout(), true); });
  }

  kachingNow(tree, settled = false) {
    return { shown: panels(tree).map((p) => p.id).filter((id) => findNode(tree, id) && !findNode(tree, id).hidden), win: this.win, zoom: this.zoom, sidebar: sidebarW(tree), settled };
  }

  kachingCheck(tree, settled = false) {
    if (inPocket() || !props()?.only || !(this.win > 0)) return;
    const now = this.kachingNow(tree, settled);
    Promise.resolve().then(() => {
      const px = (id) => panelWidth(findNode(tree, id)?.size, null), was = this.kc ?? startedFrom(this.lastWin, now);
      const d = kachingDecide(was, this.kcRecent, now, px);
      this.kc = d.state;
      this.kcRecent = d.recent;
      this.foldCheck(foldDecide(was, d.recent, { ...now, side: (Number(findNode(tree, "sidebar")?.size?.px) || 0) + 1, folded: shared("kchg-heading.folded") === true }, px), d);
      if (!d.hide.length) return;
      const owner = shared("keynav.focus") ?? null;
      if (owner && d.hide.includes(panelOf(owner))) {
        setShared("keynav.focus", null);
        const term = focused()?.terminal;
        if (term) run("pane.focus", { terminal: term });
      }
      for (const id of d.hide) run("layout.hide", { id });
    });
  }

  foldCheck(f, d) {
    if (f.hide.length) { d.hide = [...new Set([...d.hide, ...f.hide])]; this.kcRecent = d.recent.filter((id) => !f.hide.includes(id)); }
    if (f.side === "hide") {
      const owner = shared("keynav.focus") ?? null, term = focused()?.terminal;
      if (owner && !panelOf(owner)) { setShared("keynav.focus", null); if (term) run("pane.focus", { terminal: term }); }
    }
    if (f.side === "hide") run("layout.hide", { id: "sidebar" });
    if (f.side === "show") run("layout.show", { id: "sidebar" });
    if (f.folded !== (shared("kchg-heading.folded") === true)) setShared("kchg-heading.folded", f.folded);
  }

  pocketPx(tree) {
    return (id) => panelWidth(findNode(tree, id)?.size, shared("kchg-heading.panelPx")?.[id]);
  }

  pocketArrange(want, cx, { callerAsks = false } = {}) {
    const tree = layout(), pxOf = this.pocketPx(tree), { show, alone } = pocketPlan(this.win > 0 ? this.win : Infinity, want, pxOf);
    this.recent = show;
    const owner = shared("keynav.focus") ?? null, ownerId = owner ? panelOf(owner) : null;
    const ownerGoes = Boolean(ownerId && !show.includes(ownerId) && findNode(tree, ownerId) && !findNode(tree, ownerId).hidden);
    if (ownerGoes) setShared("keynav.focus", null);
    for (const { id } of panels(tree)) {
      const node = findNode(tree, id), on = show.includes(id);
      if (!node) continue;
      if (on && alone && !node.size?.weight) {
        if (node.size?.px) setShared("kchg-heading.panelPx", { ...(shared("kchg-heading.panelPx") ?? {}), [id]: node.size.px });
        run("layout.resize", { id, weight: 1 });
      }
      if (on && !alone && node.size?.weight) run("layout.resize", { id, px: pxOf(id) });
      if (on && node.hidden) run("layout.show", { id });
      if (!on && !node.hidden) run("layout.hide", { id });
    }
    const lone = alone ? show[0] : null;
    if ((shared("kchg-heading.alone") ?? null) !== lone) setShared("kchg-heading.alone", lone);
    const main = findNode(tree, POCKET_MAIN), back = Boolean(main && chatReturns(this.win > 0 ? this.win : Infinity, want, main.hidden, pxOf));
    if (back) run("layout.show", { id: POCKET_MAIN });
    else if (main && alone && !main.hidden) run("layout.hide", { id: POCKET_MAIN });
    const to = arrangeAsk({ back, ownerGoes, alone, lone, loneMod: panels(tree).find((p) => p.id === lone)?.mod, callerAsks });
    if (to) {
      const ignore = owner ? [owner] : [];
      if (cx) this.giveKeyboard(to.mod, cx, to.id, null, { ignore }); else this.later((cx) => this.giveKeyboard(to.mod, cx, to.id, null, { ignore }));
    }
  }

  later(fn) { this.jobs?.push(fn); this.wake?.(); }

  pocketClose(id, cx) {
    const rest = this.pocketShown().filter((x) => x !== id), mod = panels().find((p) => p.id === id)?.mod;
    setShared("keynav.focus", null);
    this.pocketArrange(rest, null, { callerAsks: true });
    this.giveKeyboard("kchg-chat", cx, POCKET_MAIN, null, { ignore: mod ? [mod] : [] });
  }

  withChat(cx, fn) {
    const main = findNode(layout(), POCKET_MAIN), shown = this.pocketShown();
    if (main?.hidden && shown.length) {
      const mod = panels().find((p) => p.id === shown[shown.length - 1])?.mod;
      setShared("keynav.focus", null);
      this.pocketArrange(shown.slice(0, -1), null, { callerAsks: true });
      return this.giveKeyboard("kchg-chat", cx, POCKET_MAIN, (ok) => { if (ok) fn(); }, { ignore: mod ? [mod] : [], fresh: true });
    }
    fn();
  }

  pocketGo(dir, owner, cx) {
    const tree = layout(), main = findNode(tree, POCKET_MAIN);
    const order = (findNode(tree, "work-body")?.children ?? []).map((b) => b.id);
    const row = [...(main && !main.hidden ? [{ mod: "kchg-chat", id: POCKET_MAIN }] : []),
      ...panels(tree).filter((p) => !findNode(tree, p.id).hidden).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))];
    const at = row.findIndex((x) => x.mod === owner);
    if (at < 0) { if (row.length) this.giveKeyboard(row[0].mod, cx, row[0].id); return; }
    const to = dir === "left" ? row[at - 1] : dir === "right" ? row[at + 1] : null;
    if (to) this.giveKeyboard(to.mod, cx, to.id);
  }

  pocketCheck() {
    if (!inPocket() || !props()?.only || !(this.win > 0)) return;
    const tree = layout(); this.pocketShown(tree); const main = findNode(tree, POCKET_MAIN);
    if (!main) return;
    if (!this.entered) this.later((cx) => {
      if (this.entered) return;
      this.entered = true;
      if (shared("keynav.focus") ?? null) return;
      const t2 = layout(), m2 = findNode(t2, POCKET_MAIN), lone = m2?.hidden ? this.pocketShown(t2)[0] : null;
      const mod = lone ? panels(t2).find((p) => p.id === lone)?.mod : null;
      if (mod) this.giveKeyboard(mod, cx, lone, null, { limit: 50, fresh: true }); else this.giveKeyboard("kchg-chat", cx, POCKET_MAIN, null, { limit: 50, fresh: true });
    });
    const ids = panels(tree).map((p) => p.id).filter((id) => findNode(tree, id) && !findNode(tree, id).hidden);
    const d = pocketCheckDecide({ win: this.win, ids, recent0: this.recent, mainHidden: Boolean(main.hidden),
      stretched: (id) => Boolean(findNode(tree, id)?.size?.weight), pxOf: this.pocketPx(tree) });
    if (d.recent.join() !== (this.recent ?? []).join() || d.arrange) this.later((cx) => {
      const t2 = layout(), m2 = findNode(t2, POCKET_MAIN);
      const ids2 = panels(t2).map((p) => p.id).filter((id) => findNode(t2, id) && !findNode(t2, id).hidden);
      const d2 = pocketCheckDecide({ win: this.win, ids: ids2, recent0: this.recent, mainHidden: Boolean(m2?.hidden),
        stretched: (id) => Boolean(findNode(t2, id)?.size?.weight), pxOf: this.pocketPx(t2) });
      this.recent = d2.recent;
      if (m2 && d2.arrange) this.pocketArrange(d2.recent, cx);
    });
  }

  closePanel(owner, cx) {
    this.asking = (this.asking ?? 0) + 1;
    const tree = layout(), id = panelOf(owner), order = (findNode(tree, "work-body")?.children ?? []).map((b) => b.id);
    const byId = new Map(panels(tree).map((p) => [p.id, p.mod]));
    const shown = order.filter((b) => b !== id && byId.has(b) && !findNode(tree, b).hidden);
    const at = order.indexOf(id), next = shown.find((b) => order.indexOf(b) > at) ?? [...shown].reverse().find((b) => order.indexOf(b) < at);
    const term = focused()?.terminal, mod = next ? byId.get(next) : null;
    setShared("keynav.focus", null);
    if (mod) this.giveKeyboard(mod, cx);
    else { if (term) run("pane.focus", { terminal: term }); this.lastPanelClosed = Date.now(); }
    run("layout.hide", { id });
  }

  paneName() {
    const f = focused(), p = f?.pane ? panes().find((x) => x.pane === f.pane) : null;
    const title = String(p?.title ?? "").replace(/^[^\p{L}\p{N}~\/.]+/u, "").trim();
    if (!title || /^t[0-9a-z]{1,4}$/.test(title)) return String(p?.cwd ?? f?.cwd ?? "").split("/").filter(Boolean).pop() ?? title;
    return title;
  }

  render(cx) {
    const sw = shared("kchg-heading.switched") ;
    if (props()?.only && sw && sw.at !== this.handedAt && Date.now() - sw.at < 5000 && (sw.to === "pocket") === inPocket()) {
      this.handedAt = sw.at;
      afterDraw(cx, async (cx) => this.handOver(cx, sw.terminal ?? null));
    }
    const t = theme();
    if (props()?.only) this.pocketCheck();
    if (props()?.only) this.kachingCheck(layout());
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
    const term = focused()?.terminal, chatOf = term && agents().some((a) => a.address === term) ? term : null;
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
      .children(chatOf ? [iconButton(t, "hd-chat", "mods/kchg-icons/message-square.svg", "Open in Ka-Chat (⌘⇧J)",
        () => run(`kchg-heading.chat:${chatOf}`), { size: "md" })] : []);
  }
}

guard(TermHeading, "kchg-heading");

export { TermHeading as default, runKey };
