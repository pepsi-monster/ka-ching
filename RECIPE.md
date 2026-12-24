# KA-CHING!

> **Adding the files to a Herdr home? Copy `themes/ka-ching.json` to `themes/` too, before `layout.switch`.** The layout
> names that theme. Without it Herdr doesn't apply the layout and says `theme "ka-ching" is not one of …`. Copied it
> later? Run `layout.switch` again.

A dark, quiet window where every agent session is a small pixel person. On the left a tree of machines, spaces and
sessions, and under it the same sessions sorted by what they need: a red block asks for you, a yellow snake works, a
green coin is done. On the right the space's tabs, one heading line and the terminals, nothing else.

![KA-CHING!](preview.png)

## What you see

Two columns, a 1px line in the theme's `border` between them. Type: the UI font at 13, 12 in lists, 11 for the small
print. Corners 4, 6, 8 or 12. Chrome `#14141f`, terminals `#1e1e2e`, text `#cdd6f4`, accent `#cba6f7` (Catppuccin
Mocha); in light mode Herdr's `paper`.

**Sidebar**, 232px (up to 480):

1. **Top row**, 40px, also the window's drag handle: the traffic lights, the wordmark KA-CHING! in pixel capitals
   (`#5af08c`), a button that swaps the lists for the Vault, a button that hides the sidebar.
2. **SESSIONS**, the rest of the height, at least 160px. A 32px heading, then a tree with 1px branch lines: a machine in
   capitals (the one you sit at is THIS MAC), its spaces with a 16px pixel letter tile in the space's colour, and 24px
   rows for the sessions, which are tabs: a 16px face, the name, a light, 8px across, near the right edge. Sub-agents hang
   under their tab on a dashed line. The open session is a filled row. Machines start open, spaces folded.
3. **ACTIVITY**, 300px (120 to 600, drag its top edge). NEEDS YOU, WORKING and DONE, each with its count. A row is a 32px
   face, the name over its space, how long, and the status as a moving 24px picture.
4. **Bottom row**, 44px: settings, add a machine, and an update when Herdr has one.

**The Vault** takes the place of 2 and 3: what finished today, newest first. A card has the face, the name, its space, the
time, what you last asked and the start of the answer.

**Right side:**

1. **Tabs**, 40px: the open space's tabs, each with up to eight faces of its sessions, its name and light, then +. With
   the sidebar hidden, the button that brings it back and the counts of who needs you, works and is done come first.
2. **Heading**, 32px: the face, TERMINAL and the folder. It is in the accent colour while the terminal has the keyboard.
3. **The terminals**, with Herdr's splits. The panes you are not in are dimmed by 0.3.

**A face** is 16 by 16 squares, drawn at 16, 32 or 48px so that a square is a whole number of pixels: skin, hair, eyes,
mouth and clothes always; a beard, glasses, an accessory or a hat sometimes. At its lower right sits its program with a
gap one square wide: a dot at 16px (orange Claude Code, blue Codex, green Antigravity), that program's pixel mark from
32px. A shell is a small pixel terminal, any other program the same window with its first letter.

## How it behaves

| Status | Light (tree, tabs) | Picture (ACTIVITY, Vault) | Elsewhere |
|---|---|---|---|
| working | yellow, blinks in steps | a yellow snake chasing its tail, 200ms a step | under WORKING, with how long |
| blocked | red, flashes twice, then holds | a red block with a "!" that bumps | under NEEDS YOU, a notice for 10 s, the Dock's badge |
| done | green, glints for a minute, then rests | a green coin with a check that turns for a minute | under DONE until you look, a notice for 6 s, the Vault for the day |
| idle | none | none | the tree and tabs only |

- **Click** a session to go there, a machine or space to fold it. Drag spaces and tabs to put them in order. Right-click a
  machine, space, tab, session or terminal for its menu.
- **Hover** a tab for a card with the session's details; a heading for its tools.
- **⌘P** opens one search over sessions and commands: who needs you first, then working, then done. ⌘K on a row shows what
  can be done with it. A command has *Set Shortcut…* there: press the keys, and if they are taken it says by what and
  asks. Only this layout's keys ever change.
- **⌃Tab** shows the last five sessions as cards with the end of their screens; let go of ⌃ to go there.
- **⌘W** closes what is in front: a dialog, else the pane, and it asks first when something still runs in it.
- **Change avatar…** (a session's menu) shows the face at 192px: ‹ › through each part, the colours, *Random*, *Save*. A
  look another session already has can't be saved.
- **A notice** is 360 by 56px at the top right, 48px down, one below the other. While Herdr isn't in front, macOS shows
  "A session needs you" or "A session finished" and nothing more.
- Nothing moves while nothing is new, so an idle window isn't redrawn.

## Built from

**Layout** `layouts/ka-ching.json`: a row `root` with

- `sidebar` (column): `brand` (`kchg-chrome`), `sidebar-lists` (a stack: `lists` with `tree` (`kchg-tree`) over
  `activity` (`kchg-activity`), or `inbox` (`kchg-vault`)), `sidebar-footer` (`kchg-chrome`, props `footer: true`);
- `work` (column): `tabs-row` with `tabs` (`kchg-tabs`), and `work-body` with `kchg-heading` over `main`, the terminals.
  `bar-measure` (`kchg-tabs`, `part: "measure"`) and `win-measure` (`kchg-heading`, `only`) draw nothing: the second one
  runs the layout's key commands.

It also sets `toast: kchg-toast`, `terminal_menu: kchg-menu`, `titlebar: "none"` and the theme pair `paper` / `ka-ching`.

**Mods opened on top:** `kchg-picker` (⌘P), `kchg-switcher` (⌃Tab), `kchg-menu` (every right-click), `kchg-actions` (the
one confirm card), `kchg-rename`, `kchg-keys` (⌘/), `kchg-face` (Change avatar), `kchg-peek` (a sub-agent's terminal over
yours), `kchg-toast`. `kchg-icons` has no code: the icons, pixel art, fonts and face parts. Of Herdr's own it opens the
settings, Add machine and the worktree dialog.

**From `herdr`:** `spaces`, `panes`, `agents`, `terminals`, `machines`, `focused`, `layout`, `keys`, `theme`, `window`,
`shared`/`setShared`, `run`, `openOverlay`/`closeOverlay`, `notify`, `nextCommand`, `setBadge`, `setAgentOrder`,
`updates`, `settings`, `props`, `home`, `appHome`, `fonts`, `checking`, `readTextFile`/`writeTextFile`, `hc`, `exec`; from
`fs/promises`, `mkdir`, `readdir` and `unlink`, in the mods' own `data/` folders.

**Programs:** `hc get`, `hc read` (the end of a session's screen), `hc label` (Herdr's own `herdr.seen`), `herdr-app
status` (is a dialog open), `git rev-parse`, `pgrep -P`, `pbcopy`, and for macOS notices `lsappinfo`, `osascript`,
optionally `terminal-notifier`. Nothing goes to the network but what `hc`, `git` and `pgrep` ask on a machine added to
Herdr, over its own connection.

**Faces:** `mods/kchg-icons/faceparts.json` holds 140 shapes of DiceBear's Pixel Art as rows of squares. A session's key
(its tab, or a split's terminal) is hashed to pick the parts, optional ones at DiceBear's own odds. If somebody open
already has the same hair, hair colour, clothes colour and skin, the next pick is taken: 47,520 looks. The pictures are
written once to `data/kchg-avatar/`, the record is `faces.json` there; a session gone for a week is forgotten.

**Art:** line icons are Phosphor Regular; the moving marks are small pixel fonts, a letter a frame, which Herdr steps by
itself; everything else is SVG squares. Sources and terms: `LICENSES.md`.

## Watch out

- **The theme file.** See the top. It is the one thing outside `layouts/`, `mods/` and `keys.json`.
- **Paths are fixed.** The mods name each other's files (`mods/kchg-icons/…`). Rename a folder and you must rename it in
  every mod.
- **`keys.json` has the section `layout:ka-ching` and one `mod:kchg-*` for each of seven dialogs.** Merge them all in;
  nothing under `global` or `terminal` is needed. In that layout ⌘W, ⌘T, ⌘D and ⌘1–9 mean KA-CHING!'s versions. A key in your own `terminal`
  section wins over them.
- **macOS only.** The keys use ⌘, and copying and notices use macOS programs.
- **Whole pixels.** Draw the faces at 16, 32, 48, 64 or 192px and nothing between, or the squares blur. Status marks have
  a shadow one square down-right at 40%.
- **Elements are used once.** A built element kept and drawn again leaves the view empty.
- **After an `await`** a handler's `cx` is dead: start a task with `cx.spawn`.
- **A draw has about 55 ms.** Read files and screens outside it.
- Below 720px wide, notices go back to Herdr's own place.
- A session on another machine shows in the lists; only this machine's screens are previewed.

## Done when

- `for m in ~/.config/herdr-app/mods/kchg-*; do herdr-app check "$m"; done` says `check passed` sixteen times. The check
  takes one mod's folder at a time. Its `WARN` lines (stranded tasks, a program that runs for real) are not failures.
- After `herdr-app do layout.switch --name ka-ching`, `herdr-app status` shows the layout `ka-ching` and no errors.
- `themes/ka-ching.json` is in the Herdr home's `themes/`, and in dark mode the sidebar is `#14141f` with a green wordmark.
- Three agents in three tabs have three different faces, in the tree, the tabs and ACTIVITY alike, and the same ones
  after Herdr restarts.
- An agent that works, one that asks and one that is done show yellow, red and green in the tree, and stand under
  WORKING, NEEDS YOU and DONE. Looking at the done one takes its light away; it stays in the Vault.
- ⌘W with *Add machine* open closes only that dialog. Every tab and pane is still there.
- ⌘P, ⌘K, *Set Shortcut…*, ⇧⌘Y, on a command: `keys.json` has that one new line under `layout:ka-ching` and is otherwise the
  same.
- *Change avatar…*, *Random*, *Save* changes the face everywhere.
- With no space left, THIS MAC stays with its + and New tab makes a space.
