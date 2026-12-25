// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "toast" (Apache License 2.0), changed.
const TOAST = { w: 360, h: 56, top: 48, side: 12, gap: 8 };
function toastPlace(win, i, pocket) {
  const w = Math.min(TOAST.w, win - 2 * TOAST.side);
  const x = pocket ? Math.round((win - w) / 2) : win - w - TOAST.side;
  return { x, y: TOAST.top + i * (TOAST.h + TOAST.gap), w };
}

const oneLine = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

function freeSlot(slots, now = Date.now()) {
  const live = slots.filter((s) => s.until > now);
  let i = 0;
  while (live.some((s) => s.i === i)) i++;
  return { i, live };
}

const widthFits = (win, pocket) => win > 0 && (pocket ? win <= 960 : win >= 720);

export { TOAST, freeSlot, oneLine, toastPlace, widthFits };
