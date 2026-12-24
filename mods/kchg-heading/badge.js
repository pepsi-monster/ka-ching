// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
function badgeText(statuses) {
  let n = 0;
  for (const w of statuses?.values?.() ?? []) if (w === "blocked") n++;
  return n === 0 ? null : n > 99 ? "99+" : String(n);
}

export { badgeText };
