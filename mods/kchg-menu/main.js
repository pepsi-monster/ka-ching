// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "menu" (Apache License 2.0), changed.
import { View } from 'gpui-kit';
import { card } from './card.js';
import { windowKeys, keycapsOf, bestKeys } from './keycap.js';
import { actionRows } from './actionmenu.js';
import { v_flex } from 'gpui-base';
import { props, spaces, closeOverlay, run, openOverlay, theme, terminals, agents, panes, keys, exec } from 'herdr';
import { chooseAvatar, agentKey } from './faces.js';
import { menuJump } from './list.js';
import { placeOf } from './project.js';
import { openPeek } from './peek.js';
import { openRename } from './rename.js';
import { openKeys } from './keylist.js';
import { openWorktree } from './worktree.js';
import { copyText } from './clipboard.js';
import { fitWidth } from './dialog.js';
import { guard } from './drawguard.js';
import { tabFaceAgent, faceKind, faceKey } from './facelogic.js';

function place(s) {
  const tabs = new Set((s.tabs ?? []).map((c) => c.id));
  return panes().find((p) => tabs.has(p.tab) && p.cwd)?.cwd || s.folder;
}

async function checkout(folder, on) {
  const top = await exec("git", ["rev-parse", "--show-toplevel"], { cwd: folder, on });
  const common = await exec("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: folder, on });
  if (top.code !== 0 || common.code !== 0) return null;
  return common.stdout.trim() === `${top.stdout.trim()}/.git` ? "main" : "linked";
}

const tabName = (tab, ag) => (tab?.named ? tab.name : ag?.title || ag?.program?.name || tab?.name || "");

function items(p, git) {
  p = p ?? {};
  const tg = p.target ?? {};
  switch (p.tab) {
    case "pane": {
      const all = terminals();
      const term = all.find((t) => t.address === tg.terminal);
      const parent = term?.parent && all.find((t) => t.address === term.parent);
      const toProgram = term?.labels?.["herdr.right-click"] === "program";
      const inTab = panes().some((pane) => pane.pane === tg.pane);
      return [
        ...(inTab
          ? [
              ["Split right", "pane.split", { direction: "right", pane: tg.pane }],
              ["Split down", "pane.split", { direction: "down", pane: tg.pane }],
              ["Zoom", "pane.zoom", { pane: tg.pane }],
            ]
          : []),
        ...(term && agents().some((a) => a.address === term.address)
          ? [["Open in Ka-Chat", `kchg-heading.chat:${term.address}`, {}]]
          : []),
        ...(() => {
          const ag = term && agents().find((a) => a.address === term.address), kind = ag && faceKind(ag.app, ag.program);
          if (!kind) return [];
          const sp = spaces().find((s) => s.tabs?.some((x) => x.id === ag.tab));
          return [["Change avatar…", "avatar", { key: agentKey(ag), kind, name: tabName(sp?.tabs?.find((x) => x.id === ag.tab), tabFaceAgent(ag.tab, agents(), terminals()) ?? ag), where: sp?.name }]];
        })(),
        ...(term ? [["Copy address", "copy", { text: term.address }]] : []),
        ...(term
          ? [
              toProgram
                ? ["Use Herdr right-click menu", "terminal.right_click", { terminal: term.address, to: "menu" }]
                : ["Send right-clicks to pane", "terminal.right_click", { terminal: term.address, to: "program" }],
            ]
          : []),
        ...(parent ? [[`Send back to ${parent.name || parent.address}`, "terminal.park", { terminal: term.address }]] : []),
        ...(inTab ? [["Close pane", "pane.close", { pane: tg.pane }]] : []),
      ];
    }
    case "sub": {
      const k = terminals().find((x) => x.address === tg.terminal);
      if (!k) return [];
      const label = k.name || k.title || k.address;
      return [
        ["Peek", "peek", { terminal: k.address }],
        ["Open as tab", "terminal.keep", { terminal: k.address, place: "tab" }],
        ...([["Message…", "message", { terminal: k.address, name: label }]] ),
        ...(faceKind(k.status?.app, k.program) ? [
          ["Change avatar…", "avatar", { key: faceKey.term(k.address), kind: faceKind(k.status?.app, k.program), name: label, where: k.address }]] : []),
        ["Copy address", "copy", { text: k.address }],
        ["Stop", "stop", { terminal: k.address, name: label }],
      ];
    }
    case "tab": {
      const sp = spaces().find((s) => (tg.space ? s.id === tg.space : s.active));
      const ag = tabFaceAgent(tg.id, agents(), terminals());
      return [
        ["Rename", "tab.rename", { id: tg.id }],
        ...(ag && faceKind(ag.app, ag.program) ? [
          ["Change avatar…", "avatar", { key: faceKey.tab(tg.id), kind: faceKind(ag.app, ag.program), name: tabName(sp?.tabs?.find((x) => x.id === tg.id), ag), where: sp?.name }]] : []),
        ["New tab", "tab.new", { space: tg.space, folder: sp && placeOf(sp, panes()) }],
        ["Close", "tab.close", { id: tg.id }],
      ];
    }
    case "space":
      return [
        ["Rename", "space.rename", { id: tg.id }],
        ...(git ? [["New worktree", "worktree", { space: tg.id, action: "new" }], ["Open worktree", "worktree", { space: tg.id, action: "open" }]] : []),
        ...(git === "linked" ? [["Remove worktree", "worktree", { space: tg.id, action: "remove" }]] : []),
        ["Close", "space.close", { id: tg.id }],
      ];
    default:
      return [
        ["New space", "space.new", {}],
        ["Keyboard shortcuts", "app.help", {}],
        ["Theme: ka-ching", "app.theme", { name: "ka-ching" }],
        ["Theme: graphite", "app.theme", { name: "graphite" }],
        ["Theme: ink", "app.theme", { name: "ink" }],
        ["Theme: moss", "app.theme", { name: "moss" }],
        ["Theme: atom one dark", "app.theme", { name: "atom-one-dark" }],
      ];
  }
}

const ICONS = {
  copy: "copy", avatar: "dice-five", ...({ message: "chat-circle-dots" } ), stop: "stop-circle",
  "terminal.keep": "arrow-square-out", "terminal.park": "arrow-u-up-left", "terminal.peek": "eye", peek: "eye", "terminal.right_click": "mouse-right-click",
  "app.help": "keyboard", "app.theme": "palette", "pane.zoom": "arrows-out-simple", worktree: "git-branch",
};
function menuIcon(command, args) {
  if (command.startsWith("kchg-heading.chat:")) return "mods/kchg-menu/icons/chat-centered.svg";
  if (command === "pane.split") return `mods/kchg-menu/icons/square-split-${args?.direction === "down" ? "vertical" : "horizontal"}.svg`;
  const name = ICONS[command] ?? (command.endsWith(".close") ? "x" : command.endsWith(".rename") ? "note-pencil" : command.endsWith(".new") ? "plus" : null);
  return name ? `mods/kchg-menu/icons/${name}.svg` : null;
}

const SAME = { "tab.close": ["kchg-tabs.close-tab"], "pane.close": ["kchg-heading.close", "kchg-tabs.close-pane"], "tab.new": ["kchg-tabs.new"], "app.help": ["kchg-heading.keys"] };
function shortcut(shown, name, args) {
  const value = args && Object.values(args)[0];
  return bestKeys([...(SAME[name] ?? []), name, `${name}:${value}`].map((a) => shown.get(a)));
}

class Menu extends View {
  init(_props, cx) {
    this.at = -1;
    this.git = null;
    this.handle = cx.focus_handle();
    this.handle.focus();
    const p = props();
    const space = p?.tab === "space" && spaces().find((s) => s.id === p.target?.id);
    const folder = space && place(space);
    if (folder)
      cx.spawn(async (cx) => {
        this.git = await checkout(folder, space.machine).catch(() => null);
        cx.notify();
      });
  }

  choose(i, cx) {
    const it = (items(props(), this.git)[i]);
    if (!it) return;
    const id = props()?.overlay;
    if (it[1] === "copy") { copyText(it[2].text, { title: "Address copied" }).then(() => closeOverlay(id)); return; }
    closeOverlay(id);
    if (it[1] === "worktree") {
      openWorktree(it[2]);
    }
    else if (it[1] === "tab.close") run(`kchg-tabs.close-tab:${it[2].id}`);
    else if (it[1] === "pane.close") run(`kchg-tabs.close-pane:${it[2].pane}`);
    else if (it[1] === "space.close") {
      const sp = spaces().find((s) => s.id === it[2].id), n = sp?.tabs?.length ?? 0;
      openOverlay({ mod: "kchg-actions", kind: "dialog", frame: "none", width: fitWidth(512), props: { actions: "confirm",
        title: `Close space "${sp?.name ?? "this space"}"?`, detail: `Its ${n === 1 ? "tab closes" : `${n} tabs close`}, and every program running there ends.`,
        command: { name: "space.close", args: { id: it[2].id, confirmed: true } } } });
    }
    else if (it[1] === "peek") openPeek(it[2].terminal);
    else if (it[1] === "app.help") openKeys();
    else if (it[1] === "tab.rename") openRename("tab", it[2].id);
    else if (it[1] === "space.rename") openRename("space", it[2].id);
    else if (it[1] === "avatar") chooseAvatar(it[2].key, it[2]);
    else if (it[1] === "message") openOverlay({ mod: "kchg-say", kind: "dialog", frame: "none", width: fitWidth(520), height: 300, props: it[2] });
    else if (it[1] === "stop") openOverlay({ mod: "kchg-actions", kind: "dialog", frame: "none", width: fitWidth(512),
      props: { actions: "confirm", title: `Stop ${it[2].name}?`, detail: "It ends, with its own sub-agents. This can't be undone.", yes: "Stop", command: { name: "terminal.kill", args: { terminal: it[2].terminal } } } });
    else run(it[1], it[2]);
  }

  render() {
    const t = theme();
    const list = items(props(), this.git);
    return card(v_flex()
      .id("menu")
      .track_focus(this.handle)
      .w_full()
      .min_h(0)
      .p(4), t)
      .text_size(13)
      .on_key_down((e, cx) => {
        if (e.key === "enter") { if (this.at >= 0) this.choose(this.at, cx); }
        else if (e.key === "escape") closeOverlay(props().overlay);
        else {
          const to = menuJump(this, e, list.map((it) => it[0]), this.at);
          if (to < 0) return;
          this.at = to;
        }
        cx.notify();
      })
      .children(actionRows(t, menuActions(list), this.at, {
        onHover: (i, cx) => { this.at = i; cx.notify(); },
        onPick: (a, cx) => this.choose(a.index, cx),
      }));
  }
}

function menuActions(list) {
  const { shown } = windowKeys(keys());
  return list.map((it, i) => ({
    id: `mi-${i}`, index: i, label: it[0], icon: menuIcon(it[1], it[2]),
    section: it[1].endsWith(".close") || it[1] === "stop" ? "end" : it[1] === "app.help" ? "help" : it[1] === "app.theme" ? "theme" : "main",
    danger: it[1].endsWith(".close") || it[1] === "stop" || it[2]?.action === "remove",
    detail: it[1] === "copy" ? it[2].text : undefined,
    keys: it[1] === "copy" ? [] : keycapsOf(shortcut(shown, it[1], it[2])),
  }));
}

guard(Menu, "kchg-menu");

export { Menu as default, items, menuActions, menuIcon };
