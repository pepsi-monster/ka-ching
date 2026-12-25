// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
import { focused, run, spaces, terminals, agents, panes, shared, machines, hc, exec, openOverlay, closeOverlay, notify } from 'herdr';
import { namer } from './name.js';
import { newTab } from './project.js';
import { fitWidth } from './dialog.js';
import { closeFront } from './overlay.js';
import { stepFrom, sessionOrder, ORDER_KEY, spaceOrder } from './order.js';

function navigation(beforeAsk = (_cx) => {}) {
  const trail = {}, owed = new Map();
  let going, inView, unread, focusWas, zoomOff, asking;
  const nameOf = (c, lead, name) => c.named ? c.name : lead ? name(lead) : "Terminal";

  function step(command) {
    const at = spaces().find(s => s.active)?.tabs.find(c => c.active)?.id;
    const to = stepFrom(sessionOrder(spaces(), machines(), shared(ORDER_KEY)), at, command === "next" ? 1 : -1);
    if (to && to !== at) run("tab.select", { id: to });
  }
  function showSpace(s) {
    const back = trail[s.id]?.find(id => s.tabs.some(c => c.id === id));
    run(back ? "tab.select" : "space.select", { id: back ?? s.id });
  }
  function selectSpace(index) {
    const s = spaceOrder(spaces(), shared(ORDER_KEY))[index - 1];
    if (s) showSpace(s);
  }
  function walkSpaces(by) {
    const list = spaceOrder(spaces(), shared(ORDER_KEY));
    if (!list.length) return;
    const i = list.findIndex(s => s.active);
    showSpace(list[i < 0 ? (by > 0 ? 0 : list.length - 1) : (i + by + list.length) % list.length]);
  }

  const SHELL = /^-?(zsh|bash|fish|sh|dash|ksh|tcsh|nu)$/;
  async function jobs(terminal) {
    try {
      const r = await hc(["get", terminal, "--json"]), k = r.code === 0 ? JSON.parse(r.stdout) : {};
      if (!Number.isInteger(k.pid) || !Number.isInteger(k.foreground?.pid)) return "unknown";
      if (k.foreground.pid !== k.pid || !SHELL.test(k.foreground.name)) return "busy";
      const at = terminal.lastIndexOf("/"), kids = await exec("pgrep", ["-P", String(k.pid)], { on: at < 0 ? null : terminal.slice(0, at), timeout: 5000 });
      return kids.code === 1 ? "empty" : kids.code === 0 ? "busy" : "unknown";
    } catch { return "unknown"; }
  }

  function ask(names, more, command, cx, unsure = false) {
    beforeAsk(cx);
    if (asking) closeOverlay(asking);
    const [title, detail] = names.length === 1
      ? [`Close terminal "${names[0]}"?`, unsure ? "Couldn't tell whether something is running in it. Closing stops it and clears its history." : "This stops the running process and clears its history."]
      : [`Close ${names.length} terminals?`, `${unsure ? "Couldn't tell whether something is running in all of them. Closing stops it and clears their histories" : "This stops their running processes and clears their histories"}: ${names.map(n => `"${n}"`).join(", ")}.`];
    asking = openOverlay({ mod: "kchg-actions", kind: "dialog", frame: "none", width: fitWidth(512), props: { actions: "confirm", title, detail: detail + more, command: { name: command } } });
  }

  function askSpace(space, detail, command, cx) {
    beforeAsk(cx);
    if (asking) closeOverlay(asking);
    asking = openOverlay({ mod: "kchg-actions", kind: "dialog", frame: "none", width: fitWidth(512), props: { actions: "confirm", title: `Close space "${space.name}"?`, detail, command: { name: command } } });
  }

  async function closeTab(id, cx) {
    const terms = () => panes().filter(p => p.tab === id && p.terminal), state = new Map();
    await Promise.all(terms().map(async p => state.set(p.terminal, await jobs(p.terminal))));
    const space = spaces().find(s => s.tabs.some(c => c.id === id));
    if (!space) return;
    const c = space.tabs.find(c => c.id === id), mine = panes().filter(p => p.tab === id);
    const full = terms().filter(p => state.get(p.terminal) !== "empty");
    const name = namer();
    const names = full.map(p => mine.length === 1 ? nameOf(c, p, name) : name(p)), unsure = full.some(p => state.get(p.terminal) !== "busy");
    const last = space.tabs.length === 1;
    if (names.length === 0 && !last) return closeTabNow(id, {});
    if (names.length === 0) return askSpace(space, "It's the space's last tab, so the space closes too.", `kchg-tabs.close-tab-now:${id}`, cx);
    ask(names, last ? " It's the space's last tab, so the space closes too." : "", `kchg-tabs.close-tab-now:${id}`, cx, unsure);
  }

  function closeTabNow(id, args) {
    leave(id);
    run("tab.close", { id, ...args });
  }

  function closePaneNow(pane) {
    const ps = panes(), tab = ps.find(p => p.pane === pane)?.tab;
    if (ps.filter(p => p.tab === tab).length === 1) leave(tab);
    run("pane.close", { pane });
  }

  async function writeLabel(address, key, value, quiet = false) {
    const r = await hc(["label", address, `${key}=${value}`]).catch(e => ({ code: 1, stderr: String(e) }));
    if (r.code === 0) return true;
    if (!quiet) notify({ title: "Couldn't update the agent", body: r.stderr.trim(), level: "error" });
    return false;
  }

  function leave(id) {
    const space = spaces().find(s => s.active);
    if (!space?.tabs.find(c => c.id === id)?.active || space.tabs.length === 1) return;
    goBack(space.id, id);
  }

  function goBack(space, from) {
    const back = trail[space]?.find(id => id !== from && spaces().some(s => s.tabs.some(c => c.id === id)));
    if (!back) return;
    going = { tab: back, until: Date.now() + 500 };
    run("tab.select", { id: back });
  }

  async function closePane(pane, cx) {
    const terminal = panes().find(p => p.pane === pane)?.terminal, state = terminal ? await jobs(terminal) : "empty";
    const ps = panes(), p = ps.find(p => p.pane === pane);
    if (!p) return;
    const tabs = spaces().find(s => s.tabs.some(c => c.id === p.tab))?.tabs.map(c => c.id) ?? [];
    if (ps.filter(q => tabs.includes(q.tab)).length === 1) return closeTab(p.tab, cx);
    if (state === "empty") return closePaneNow(pane);
    const c = spaces().flatMap(s => s.tabs).find(c => c.id === p.tab), name = namer();
    ask([ps.filter(q => q.tab === p.tab).length === 1 ? nameOf(c, p, name) : name(p)], "", `kchg-tabs.close-pane-now:${pane}`, cx, state === "unknown");
  }

  function track() {
    const all = spaces(), space = all.find(s => s.active), tab = space?.tabs.find(c => c.active);
    const alive = (id) => all.some(s => s.tabs.some(c => c.id === id));
    const was = inView;
    const terms = terminals(), every = agents();
    if (was && !alive(was.tab)) {
      if (space?.id === was.space) goBack(was.space, was.tab);
      for (const a of every.filter(a => a.tab === tab?.id)) {
        const before = unread?.get(a.address);
        if (before) owed.set(a.address, { ...before, until: Date.now() + 3000 });
      }
    }
    zoomFollows(every);
    payBack(tab, terms, every);
    unread = new Map(every.filter(a => a.status === "done").map(a => [a.address, { turn: terms.find(k => k.address === a.address)?.turn ?? 0 }]));
    if (going && (tab?.id === going.tab || Date.now() > going.until)) going = null;
    if (space && tab && !going) trail[space.id] = [tab.id, ...(trail[space.id] ?? []).filter(id => id !== tab.id && alive(id))];
    for (const id of Object.keys(trail)) if (!all.some(s => s.id === id)) delete trail[id];
    inView = tab ? { tab: tab.id, space: space.id } : null;
  }

  function zoomFollows(every) {
    const ps = panes(), f = ps.find(p => p.focused), z = f && ps.find(p => p.tab === f.tab && p.zoomed), was = focusWas;
    const off = z && z.pane !== f.pane ? `${f.pane}:${z.pane}` : null, told = zoomOff;
    focusWas = f?.pane; zoomOff = off;
    if (!off || off === told) return;
    if (was === f.pane) return run("pane.focus", { pane: z.pane });
    run("pane.zoom", { pane: f.pane });
    const before = unread?.get(z.terminal);
    if (before && every.some(a => a.address === z.terminal)) owed.set(z.terminal, { ...before, until: Date.now() + 3000 });
  }

  function payBack(tab, terms, every) {
    for (const [addr, o] of owed) {
      const k = terms.find(k => k.address === addr), a = every.find(a => a.address === addr);
      if (!k || (k.turn ?? 0) !== o.turn || o.turn < 1) { owed.delete(addr); continue; }
      if (a?.status === "done") o.seen = true;
      const covered = panes().some(p => p.tab === a?.tab && p.zoomed && p.terminal !== addr);
      if (a?.tab === tab?.id && !covered) { if (Date.now() > o.until) owed.delete(addr); continue; }
      if (!o.seen && !o.seenWriting && Number(k.labels?.["herdr.seen"]) >= o.turn) {
        o.seenWriting = true;
        writeLabel(addr, "herdr.seen", String(o.turn - 1), o.seenTold).then(ok => { o.seenWriting = false; if (ok) o.seen = true; });
        o.seenTold = true;
      }
      if (o.seen || Date.now() > o.until) owed.delete(addr);
    }
  }

  const visibleTabs = () => spaces().find(s => s.active)?.tabs ?? [];

  function walkTabs(by) {
    const list = visibleTabs();
    if (!list.length) return;
    run("tab.select", { id: list[(list.findIndex(c => c.active) + by + list.length) % list.length].id });
  }

  return {
    async handle(command, cx) {
      let f = focused();
      if (command === "close-tab" || command === "close-pane") {
        if (f?.terminal && !f.pane) return run("overlay.close");
        if (await closeFront()) return;
        f = focused();
      }
      if (command === "close-tab") await closeTab(f?.tab, cx);
      else if (command === "close-pane") await closePane(f?.pane, cx);
      else if (command.startsWith("close-tab:")) await closeTab(command.slice("close-tab:".length), cx);
      else if (command.startsWith("close-pane:")) await closePane(command.slice("close-pane:".length), cx);
      else if (command.startsWith("close-tab-now:")) closeTabNow(command.slice("close-tab-now:".length), { confirmed: true });
      else if (command.startsWith("close-pane-now:")) closePaneNow(command.slice("close-pane-now:".length));
      else if (command === "next" || command === "prev") step(command);
      else if (command === "new") newTab(spaces().find(s => s.active));
      else if (command.startsWith("space:")) selectSpace(Number(command.slice("space:".length)));
      else if (command === "space-next") walkSpaces(1);
      else if (command === "space-prev") walkSpaces(-1);
      else if (command.startsWith("tab:")) {
        const c = visibleTabs()[Number(command.slice("tab:".length)) - 1];
        if (c) run("tab.select", { id: c.id });
      }
      else if (command === "tab-next") walkTabs(1);
      else if (command === "tab-prev") walkTabs(-1);
    },
    tabs: visibleTabs,
    resume() { inView = unread = going = null; focusWas = zoomOff = undefined; owed.clear(); },
    track,
    trailed: () => Object.keys(trail),
  };
}

export { navigation };
