// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const stepped = (prev, n, opening) => ({ total: opening ? 0 : (Number(prev?.total) || 0) + n });

const OPEN_MAX = 60000, START_MAX = 1500;

function onSwitchKey({ openAt, openingAt, steps }, n, now) {
  const running = Number(openAt) > 0 && now - Number(openAt) < OPEN_MAX;
  const starting = now - (Number(openingAt) || 0) < START_MAX;
  const open = !running && !starting;
  return { steps: stepped(steps, n, open), open };
}

export { OPEN_MAX, START_MAX, onSwitchKey, stepped };
