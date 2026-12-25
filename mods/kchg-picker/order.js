// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const ORDER_KEY = "kchg-tree.machines";
const listOf = (kept) => (Array.isArray(kept) ? kept : []);

function machineSort(kept) {
  const list = listOf(kept), at = (m) => { const i = list.indexOf(m ?? ""); return i < 0 ? list.length : i; };
  return (a, b) => at(a) - at(b) || Number(Boolean(a)) - Number(Boolean(b)) || (a === b || !a ? 0 : a < b ? -1 : 1);
}

function spaceOrder(spaces, kept) {
  const by = machineSort(kept);
  return [...(spaces ?? [])].sort((a, b) => by(a.machine ?? null, b.machine ?? null));
}

export { ORDER_KEY, machineSort, spaceOrder };
