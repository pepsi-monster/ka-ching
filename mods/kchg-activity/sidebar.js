// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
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

export { blockShown };
