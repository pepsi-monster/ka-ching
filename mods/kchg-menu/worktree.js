// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "menu" (Apache License 2.0), changed.
import { openOverlay, shared } from 'herdr';
import { fitWidth } from './dialog.js';

const WORKTREE_W = { new: 440, remove: 440, open: 560 };
const WORKTREE_OPEN_H = 480;

function worktreeOverlay(p, back = null) {
  const action = ["new", "open", "remove"].includes(p?.action) ? p.action : "new";
  return { mod: "kchg-worktree", kind: "dialog", frame: "none", width: fitWidth(WORKTREE_W[action]),
    ...(action === "open" ? { height: WORKTREE_OPEN_H } : {}), props: { ...p, action, back } };
}

function openWorktree(p) {
  return openOverlay(worktreeOverlay(p, shared("keynav.focus") ?? null));
}

export { WORKTREE_OPEN_H, WORKTREE_W, openWorktree, worktreeOverlay };
