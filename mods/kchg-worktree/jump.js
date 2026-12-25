// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "worktree" (Apache License 2.0), changed.
const JUMP_BOX = "KchgJumpBox";
const JUMP_FIRST = "kchg_jump_first", JUMP_LAST = "kchg_jump_last";
const REBIND_MS = 10 * 60 * 1000;

function jumpKey(e) {
  const m = e?.modifiers ?? {};
  if (m.control || m.alt) return null;
  if ((e.key === "home" || e.key === "end") && !m.platform) return e.key === "home" ? "first" : "last";
  if ((e.key === "up" || e.key === "down") && m.platform && !m.shift) return e.key === "up" ? "first" : "last";
  return null;
}

function jumpTo(e, n) {
  const j = jumpKey(e);
  if (!j || !(n > 0)) return -1;
  return j === "first" ? 0 : n - 1;
}

function jumpKeysInit(cx, context = JUMP_BOX, now = Date.now()) {
  const at = (globalThis.kchgJumpKeysAt ??= {});
  if (now - (at[context] ?? -REBIND_MS) < REBIND_MS) return false;
  try {
    cx.bind_keys([{ keystroke: "cmd-up", action: JUMP_FIRST, context: `${context} > Input` }, { keystroke: "cmd-down", action: JUMP_LAST, context: `${context} > Input` }]);
  } catch (_e) {
    return false;
  }
  at[context] = now;
  return true;
}

function jumpActions(el, go) {
  return el.on_action(JUMP_FIRST, (_e, cx) => go("first", cx)).on_action(JUMP_LAST, (_e, cx) => go("last", cx));
}

function jumpBox(el, go) {
  return jumpActions(el.key_context(JUMP_BOX), go);
}

export { JUMP_BOX, JUMP_FIRST, JUMP_LAST, jumpActions, jumpBox, jumpKey, jumpKeysInit, jumpTo };
