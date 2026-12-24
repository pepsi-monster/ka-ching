// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "toast" (Apache License 2.0), changed.
const HERDR_ID = "dev.herdr.app";
const sq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;

function clickCommand(action) {
  if (!action?.name || !/^[A-Za-z0-9_.:-]+$/.test(action.name)) return "";
  return `H="$HOME/.local/bin/herdr-app"; [ -x "$H" ] || H=herdr-app; "$H" do ${action.name} ${sq(JSON.stringify(action.args ?? {}))} >/dev/null 2>&1`;
}

export { HERDR_ID, clickCommand };
