// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "toast" (Apache License 2.0), changed.
import { clickCommand, HERDR_ID } from './system.js';

function plainNotice(p) {
  const about = p?.action?.args?.terminal;
  if (!about) return null;
  return {
    title: "Herdr",
    message: p.level === "error" ? "A session needs you" : "A session finished",
    group: `kchg-${about}`,
    click: clickCommand(p.action),
  };
}

const PLAIN = [
  'front=$(lsappinfo info -only bundleid "$(lsappinfo front 2>/dev/null)" 2>/dev/null)',
  `case "$front" in *${HERDR_ID}*) exit 0 ;; esac`,
  'PATH="${KCHG_TOAST_PATH:-/opt/homebrew/bin:/usr/local/bin}:$PATH"',
  't="$1"; m="$2"',
  'N=$(command -v terminal-notifier 2>/dev/null)',
  'if [ -n "$N" ]; then',
  `  set -- -title "$t" -message "$m" -group "$3" -activate ${HERDR_ID} \${4:+-execute "$4"}`,
  '  out=$("$N" "$@" 2>&1) && case "$out" in *"turned off"*|*"not allowed"*|*"Could not request"*) ;; *) exit 0 ;; esac',
  "fi",
  "exec osascript -e 'on run argv' -e 'display notification (item 2 of argv) with title (item 1 of argv)' -e 'end run' \"$t\" \"$m\" >/dev/null 2>&1",
].join("\n");

function tellPlain(exec, p) {
  try {
    const n = plainNotice(p);
    if (!n) return Promise.resolve(null);
    return Promise.resolve(exec("sh", ["-c", PLAIN, "kchg-toast", n.title, n.message, n.group, n.click], { timeout: 8000 })).catch(() => null);
  } catch (_e) {
    return Promise.resolve(null);
  }
}

export { PLAIN, plainNotice, tellPlain };
