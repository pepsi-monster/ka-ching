// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
function sidebarParts(root) {
  let rail = root?.id === "sidebar" ? root : undefined;
  let stack = root?.id === "sidebar-lists" ? root : undefined;
  for (const child of root?.children ?? []) {
    const found = sidebarParts(child);
    rail ??= found.rail;
    stack ??= found.stack;
    if (rail && stack) break;
  }
  return { rail, stack };
}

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

export { blockShown, sidebarParts };
