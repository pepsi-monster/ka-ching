// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
import { run, panes } from 'herdr';

function placeOf(s, ps) {
  const tabs = new Set((s.tabs ?? []).map((c) => c.id));
  return ps?.find((p) => tabs.has(p.tab) && p.cwd)?.cwd || s.folder;
}

const newTab = (s) => (s ? run("tab.new", { space: s.id, folder: placeOf(s, panes()) }) : run("space.new", { machine: "" }));

export { newTab, placeOf };
