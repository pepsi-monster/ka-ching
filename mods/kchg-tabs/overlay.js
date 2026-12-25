// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "tabs" (Apache License 2.0), changed.
import { exec, run, notify } from 'herdr';

function overlayIn(status) {
  try { return JSON.parse(status).overlays.some((name) => name !== "kchg-toast"); } catch (_) { return null; }
}
async function closeFront() {
  const r = await exec("sh", ["-c", 'H="$HOME/.local/bin/herdr-app"; [ -x "$H" ] || H=herdr-app; "$H" status'], { timeout: 2000 }).catch(() => null);
  const open = overlayIn(r?.stdout);
  if (open === false) return false;
  run("overlay.close");
  if (open === null) notify({ title: "No pane or tab was closed", body: "Herdr didn't say if a dialog is in front.", level: "warning", timeout: 5000 });
  return true;
}

export { closeFront, overlayIn };
