// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { run, panes } from 'herdr';

function zoomTo(found) {
  const ps = panes(), p = ps.find(found);
  if (p && !p.zoomed && ps.some(q => q.tab === p.tab && q.zoomed)) run("pane.zoom", { pane: p.pane });
}
function focusPane(pane) {
  zoomTo(p => p.pane === pane);
  run("pane.focus", { pane });
}

export { focusPane };
