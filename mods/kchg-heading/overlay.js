// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { exec } from 'herdr';

function overlayIn(status) {
  try { return JSON.parse(status).overlays.some((name) => name !== "kchg-toast"); } catch (_) { return false; }
}
async function overlayOpen() {
  const r = await exec("sh", ["-c", 'H="$HOME/.local/bin/herdr-app"; [ -x "$H" ] || H=herdr-app; "$H" status'], { timeout: 2000 }).catch(() => null);
  return overlayIn(r?.stdout);
}

export { overlayIn, overlayOpen };
