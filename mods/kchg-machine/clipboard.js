// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "machine-add" (Apache License 2.0), changed.
import { exec, notify } from 'herdr';

function copyText(text, { title = "Copied", body } = {}) {
  const s = String(text ?? "");
  const what = body ?? (s.split("\n")[0].slice(0, 80) + (s.length > 80 || s.includes("\n") ? "…" : ""));
  return exec("sh", ["-c", 'printf %s "$1" | LANG=en_US.UTF-8 pbcopy', "sh", s])
    .then((r) => r.code === 0, () => false)
    .then((ok) => { notify(ok ? { title, body: what, level: "success", timeout: 2500 } : { title: "Not copied", body: what, level: "error" }); return ok; });
}

export { copyText };
