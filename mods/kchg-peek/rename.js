// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { spaces, agents, panes } from 'herdr';
import { namer } from './name.js';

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

export { tabNamer };
