// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
function bySpace(nodes) {
  const out = new Map();
  for (const n of nodes) {
    const list = out.get(n.space);
    if (list) list.push(n); else out.set(n.space, [n]);
  }
  return out;
}

function turnStats(dataNodes) {
  const spaces = new Map();
  let most = 1, maxTurns = 1;
  for (const n of dataNodes) {
    const v = (spaces.get(n.space) ?? 0) + (n.turns ?? 0);
    spaces.set(n.space, v);
    if (v > most) most = v;
    if ((n.turns ?? 0) > maxTurns) maxTurns = n.turns;
  }
  return { spaces, most, maxTurns };
}

const dotRadius = (turns, maxTurns) => 4 + Math.sqrt((turns ?? 0) / maxTurns) * 12;

function circleRadius(list, at, mx, my, stats) {
  let hold = 0, total = 0;
  for (const n of list) {
    const p = at[n.id];
    hold = Math.max(hold, Math.hypot(p.x - mx, p.y - my) + dotRadius(n.turns, stats.maxTurns));
    total += n.turns ?? 0;
  }
  return Math.max(hold + 16, 30 + Math.sqrt(total / stats.most) * 90);
}

function lineGroups(edges, pointOf, style) {
  const groups = new Map();
  for (const e of edges) {
    const a = pointOf(e.a), b = pointOf(e.b);
    if (!a || !b) continue;
    const s = style(e), width = Math.round(s.width * 4) / 4;
    const key = `${s.top ? 1 : 0}|${s.color}|${width}|${s.dashed ? 1 : 0}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { key, color: s.color, width, dashed: Boolean(s.dashed), top: Boolean(s.top), segs: [] }));
    g.segs.push([a.x, a.y, b.x, b.y]);
  }
  return [...groups.values()].sort((x, y) => Number(x.top) - Number(y.top));
}

function placeNames(want) {
  const placed = [], shown = [], lights = [];
  for (const l of want) {
    const box = { x0: l.x - l.w / 2, x1: l.x + l.w / 2, y0: l.y - l.h / 2, y1: l.y + l.h / 2 };
    const clash = placed.some((q) => box.x0 < q.x1 + 2 && box.x1 > q.x0 - 2 && box.y0 < q.y1 + 1 && box.y1 > q.y0 - 1);
    if (clash && l.rank > 1) { lights.push(l); continue; }
    placed.push(box);
    shown.push({ ...l, box });
  }
  return { shown, lights };
}

const nameWidth = (s) => [...s].reduce((w, ch) => w + (ch.codePointAt(0) > 0x2e80 ? 11 : 6.8), 0);

export { bySpace, circleRadius, dotRadius, lineGroups, nameWidth, placeNames, turnStats };
