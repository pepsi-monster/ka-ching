// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "menu" (Apache License 2.0), changed.
import { spaces, openOverlay, shared, agents, panes } from 'herdr';
import { fitWidth } from './dialog.js';
import { namer } from './name.js';

const RENAME_W = 400;

function tabNamer() {
  const name = namer(), tabs = new Map(spaces().flatMap((s) => (s.tabs ?? []).map((c) => [c.id, c])));
  return (id) => {
    const c = tabs.get(id);
    if (!c) return null;
    if (c.named) return c.name;
    const lead = agents().find((a) => a.tab === id) ?? panes().find((p) => p.tab === id);
    return (lead && name(lead)) || c.name || null;
  };
}

function renameFacts(kind, id, { spaces: all = [], tabName = () => null } = {}) {
  const shown = all.find((s) => s.active) ?? all[0];
  if (kind === "space") {
    const s = id ? all.find((x) => x.id === id) : shown;
    if (!s) return null;
    return { kind, id: s.id, title: "Rename space", value: s.named ? s.name : "", placeholder: s.name || "Space name",
      hint: "Leave it empty to name it after its folder again.", command: "space.rename" };
  }
  const tabs = all.flatMap((s) => s.tabs ?? []);
  const c = id ? tabs.find((x) => x.id === id) : (shown?.tabs ?? []).find((x) => x.active) ?? shown?.tabs?.[0];
  if (!c) return null;
  return { kind: "tab", id: c.id, title: "Rename tab", value: c.named ? c.name : "", placeholder: tabName(c.id) || c.name || "Tab name",
    hint: "Leave it empty to name it after what runs in it again.", command: "tab.rename" };
}

const renameOverlay = (facts, back = null) => ({ mod: "kchg-rename", kind: "dialog", frame: "none", width: fitWidth(RENAME_W),
  props: { ...facts, back } });

function openRename(kind, id = null) {
  const facts = renameFacts(kind, id, { spaces: spaces(), tabName: tabNamer() });
  if (!facts) return null;
  return openOverlay(renameOverlay(facts, shared("keynav.focus") ?? null));
}

export { RENAME_W, openRename, renameFacts, renameOverlay, tabNamer };
