// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
function blockShown(root, id) {
  const walk = (n) => {
    if (!n || n.hidden) return false;
    if (n.id === id) return true;
    const kids = n.children ?? [];
    if (n.type === "stack") return kids.some((c) => c.id === n.active && walk(c));
    return kids.some(walk);
  };
  return walk(root);
}

const must = (n) => Number(n.size?.px ?? n.min) || 0;
function roomFor(root, id, height) {
  const walk = (n, h, stacked) => {
    if (!n || n.hidden) return null;
    const own = stacked ? Math.min(h, Number(n.size?.px ?? n.max) || Infinity) : h;
    if (n.id === id) return own;
    const pad = Array.isArray(n.padding) ? 2 * (Number(n.padding[0]) || 0) : 2 * (Number(n.padding) || 0);
    const kids = n.children ?? [], inner = own - pad;
    if (n.type === "stack") { const c = kids.find((c) => c.id === n.active); return c ? walk(c, inner, false) : null; }
    const column = n.type === "column", shown = kids.filter((c) => !c.hidden);
    const between = Math.max(0, shown.length - 1) * ((Number(n.gap) || 0) + (Number(n.divider?.width) || 0));
    for (const c of shown) {
      const rest = column ? inner - between - shown.reduce((sum, o) => sum + (o === c ? 0 : must(o)), 0) : inner;
      const found = walk(c, rest, column);
      if (found != null) return found;
    }
    return null;
  };
  const room = Number.isFinite(height) ? walk(root, height, false) : null;
  return room == null ? Infinity : Math.max(0, room);
}

export { blockShown, roomFor };
