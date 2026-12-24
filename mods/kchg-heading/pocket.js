// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const windowWidth = (raw, zoom, pocket, sidebar) => Math.round(raw / (zoom || 1) + (sidebar));

export { windowWidth };
