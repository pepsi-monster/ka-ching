// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { run, focused, agents, spaces } from 'herdr';
import { openRename } from './rename.js';
import { openKeys } from './keylist.js';
import { chooseAvatar, agentKey } from './faces.js';
import { faceKind } from './facelogic.js';

function changeFocusedAvatar() {
  const f = focused(), ag = f && agents().find((a) => a.address === f.terminal), kind = ag && faceKind(ag.app, ag.program);
  if (!kind) return;
  const sp = spaces().find((s) => (s.tabs ?? []).some((x) => x.id === ag.tab)), tab = sp?.tabs?.find((x) => x.id === ag.tab);
  chooseAvatar(agentKey(ag), { kind, name: tab?.named ? tab.name : ag.title || tab?.name, where: sp?.name });
}

function commandItems() {
  const c = (app, icon, label, action, fn, fav = false) => {
    const id = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return { key: `cmd:${label}`, id, cmd: true, app, icon, label, action, bind: action ?? `kchg-heading.cmd:${id}`,
      run: fn ?? (() => run(action)), fav, words: [app, label, action ?? ""] };
  };
  return [
    ...([]),
    ...([]),
    c("KA-CHING!", "smiley", "Change avatar…", null, changeFocusedAvatar),
    ...([]),
    ...([]),
    ...([]),
    ...([]),
    c("Herdr", "layers-plus", "New space", "space.new"),
    c("Herdr", "plus", "New tab", "kchg-tabs.new"),
    c("Herdr", "pencil", "Rename tab", "tab.rename", () => openRename("tab")),
    c("Herdr", "pencil", "Rename space", "space.rename", () => openRename("space")),
    c("Herdr", "x", "Close tab", "kchg-tabs.close-tab"),
    c("Herdr", "columns", "Split right", "pane.split:right", () => run("pane.split", { direction: "right" })),
    c("Herdr", "rows", "Split down", "pane.split:down", () => run("pane.split", { direction: "down" })),
    c("Herdr", "maximize", "Zoom pane", "pane.zoom"),
    c("Herdr", "search", "Search in terminal", "terminal.search"),
    c("Herdr", "panel-left", "Toggle sidebar", "layout.toggle:sidebar", () => run("layout.toggle", { id: "sidebar" })),
    c("Herdr", "minimize", "Minimize window", "window.minimize"),
    c("Herdr", "zoom-in", "Zoom in", "app.zoom_in"),
    c("Herdr", "zoom-out", "Zoom out", "app.zoom_out"),
    c("Herdr", "scan", "Actual size", "app.zoom_reset"),
    c("Herdr", "settings", "Settings", "app.settings"),
    c("KA-CHING!", "keyboard", "Keyboard shortcuts", "kchg-heading.keys", openKeys),
    c("Herdr", "download", "Check for updates", "app.check_updates"),
  ];
}

export { commandItems };
