// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
const ORDER_KEY = "kchg-tree.machines";
const listOf = (kept) => (Array.isArray(kept) ? kept : []);

function machineSort(kept) {
  const list = listOf(kept), at = (m) => { const i = list.indexOf(m ?? ""); return i < 0 ? list.length : i; };
  return (a, b) => at(a) - at(b) || Number(Boolean(a)) - Number(Boolean(b)) || (a === b || !a ? 0 : a < b ? -1 : 1);
}

function machineNames(machines, kept) {
  return [...new Set([null, ...(machines ?? []).map((m) => m.name)])].sort(machineSort(kept));
}

function spaceOrder(spaces, kept) {
  const by = machineSort(kept);
  return [...(spaces ?? [])].sort((a, b) => by(a.machine ?? null, b.machine ?? null));
}

function sessionOrder(spaces, machines, kept) {
  return machineNames(machines, kept).flatMap((m) => (spaces ?? []).filter((s) => (s.machine ?? null) === m).flatMap((s) => (s.tabs ?? []).map((c) => c.id)));
}

function stepFrom(order, at, by) {
  const i = order.indexOf(at);
  if (i < 0) return (by > 0 ? order[0] : order.at(-1)) ?? null;
  return order[i + by] ?? null;
}

export { ORDER_KEY, machineNames, machineSort, sessionOrder, spaceOrder, stepFrom };
