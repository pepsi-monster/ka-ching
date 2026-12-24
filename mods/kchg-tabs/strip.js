// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
const TAB_GAP = 4;
const TAB_FLOOR = 144, TAB_ACTIVE = 240, TAB_MIN = 64;
const PLUS_W = TAB_GAP + 2 + 24;

function fairCap(wants, room) {
  const sorted = [...wants].sort((a, b) => a - b);
  for (let i = 0; i < sorted.length; i++) {
    const share = room / (sorted.length - i);
    if (sorted[i] > share) return share;
    room -= sorted[i];
  }
  return Infinity;
}

function tabWidths(shown, want, room) {
  room = (room ?? 0) - TAB_GAP * (shown.length - 1) - PLUS_W;
  const active = shown.find(c => c.active);
  let cap = fairCap(shown.map(want), room), held = active && want(active);
  if (active && held > cap) {
    held = Math.min(held, Math.max(cap, TAB_ACTIVE));
    cap = fairCap(shown.filter(c => c !== active).map(want), room - held);
  }
  return new Map(shown.map(c => [c.id, c === active ? held : Math.min(want(c), Math.max(cap, TAB_FLOOR))]));
}

const stripLength = (shown, widths) => shown.reduce((sum, c) => sum + (widths.get(c.id) ?? 0) + TAB_GAP, -TAB_GAP);

function stripAt(mem, shown, widths, room, i, ready = true) {
  let { strip = 0, revealed = null } = mem ?? {};
  const width = (c) => widths.get(c.id) ?? 0;
  const key = `${shown[i]?.id}:${i}:${room}:${i >= 0 ? width(shown[i]) : 0}`;
  if (i >= 0 && room > 0 && key !== revealed && ready) {
    revealed = key;
    const left = shown.slice(0, i).reduce((sum, c) => sum + width(c) + TAB_GAP, 0), right = left + width(shown[i]);
    if (left < strip) strip = left;
    else if (right > strip + room) strip = Math.min(left, right - room);
  }
  const all = stripLength(shown, widths);
  return { strip: Math.max(0, Math.min(strip, all - room)), revealed };
}

export { PLUS_W, TAB_ACTIVE, TAB_FLOOR, TAB_GAP, TAB_MIN, fairCap, stripAt, stripLength, tabWidths };
