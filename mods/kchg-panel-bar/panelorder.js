// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
function mergeOrder(full, next) {
  const slots = full.map((m, i) => (next.includes(m) ? i : -1)).filter((i) => i >= 0);
  if (slots.length !== next.length) return [...full.filter((m) => !next.includes(m)), ...next];
  const res = [...full];
  slots.forEach((at, k) => { res[at] = next[k]; });
  return res;
}

function dropOrder(order, from, to) {
  if (!(from >= 0 && from < order.length)) return null;
  const next = order.filter((_, i) => i !== from);
  next.splice(Math.min(Math.max(to > from ? to - 1 : to, 0), next.length), 0, order[from]);
  return next.join() === order.join() ? null : next;
}

function columnsInOrder(children, panelOrder) {
  const isPanel = (id) => panelOrder.includes(id);
  const slots = children.map((id, i) => (isPanel(id) ? i : -1)).filter((i) => i >= 0);
  const want = panelOrder.filter((id) => children.includes(id));
  const out = [...children];
  slots.forEach((at, k) => { out[at] = want[k]; });
  return out.join() === children.join() ? null : out;
}

const NOT_IN_POCKET = [];
const buttonsIn = (order, pocket) => order.filter((m) => !(pocket && NOT_IN_POCKET.includes(m)));

const keyNumber = (order, m) => order.indexOf(m) + 1;

function badgeOf(mod, n, { compact = false } = {}) {
  if (!n) return { kind: "news", n: 0, show: false };
  return { kind: "news", n, show: true };
}

export { NOT_IN_POCKET, badgeOf, buttonsIn, columnsInOrder, dropOrder, keyNumber, mergeOrder };
