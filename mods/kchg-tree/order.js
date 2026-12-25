// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const ORDER_KEY = "kchg-tree.machines";
const listOf = (kept) => (Array.isArray(kept) ? kept : []);

function machineSort(kept) {
  const list = listOf(kept), at = (m) => { const i = list.indexOf(m ?? ""); return i < 0 ? list.length : i; };
  return (a, b) => at(a) - at(b) || Number(Boolean(a)) - Number(Boolean(b)) || (a === b || !a ? 0 : a < b ? -1 : 1);
}

function machineNames(machines, kept) {
  return [...new Set([null, ...(machines ?? []).map((m) => m.name)])].sort(machineSort(kept));
}

function movedMachine(names, name, to) {
  const from = names.indexOf(name);
  if (from < 0 || from === to) return null;
  const next = names.filter((_, i) => i !== from);
  next.splice(to, 0, name);
  return next.map((m) => m ?? "");
}

function lostMachines(kept, machines) {
  if (!(machines ?? []).some((m) => m.name === null && m.layout === "ready")) return [];
  return listOf(kept).filter((n) => n !== "" && !machines.some((m) => m.name === n));
}

export { ORDER_KEY, lostMachines, machineNames, machineSort, movedMachine };
