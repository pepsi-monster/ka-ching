// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
function sessionOrder(spaces, machines) {
  const names = [...new Set([null, ...(machines ?? []).map((m) => m.name).filter((n) => n !== null).sort()])];
  return names.flatMap((m) => (spaces ?? []).filter((s) => (s.machine ?? null) === m).flatMap((s) => (s.tabs ?? []).map((c) => c.id)));
}

function stepFrom(order, at, by) {
  const i = order.indexOf(at);
  if (i < 0) return (by > 0 ? order[0] : order.at(-1)) ?? null;
  return order[i + by] ?? null;
}

export { sessionOrder, stepFrom };
