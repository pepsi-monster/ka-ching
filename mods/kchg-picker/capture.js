// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const CAPTURE = "kchg-picker.key:";

const hasCapture = (ks) => (ks ?? []).some((k) => k.section === "mod:kchg-picker" && String(k.action ?? "").startsWith(CAPTURE));

const RESERVED = ["cmd-q", "cmd-w", "cmd-h", "cmd-m", "cmd-c", "cmd-v", "cmd-x", "cmd-a", "cmd-z", "cmd-shift-z", "cmd-tab",
  "cmd-space", "cmd-,", "cmd-`", "escape", "enter"];
const TERMINAL_CTRL = /^ctrl-(shift-)?([a-z]|\[|\]|\\|space|@|\/|-)$/;

function reservedWhy(s) {
  if (RESERVED.includes(s)) return "is kept for macOS and editing";
  if (TERMINAL_CTRL.test(s)) return "is a terminal's own key";
  return null;
}

function inOrder(fn) {
  let last = Promise.resolve();
  return (...args) => {
    const next = last.then(() => fn(...args));
    last = next.catch(() => {});
    return next;
  };
}

export { CAPTURE, RESERVED, TERMINAL_CTRL, hasCapture, inOrder, reservedWhy };
