# KA-CHING!

> **Adding the files to a Herdr home? Copy `themes/ka-ching.json` to `themes/` too, before `layout.switch`.** The layout
> names that theme. Without it Herdr doesn't apply the layout and says `theme "ka-ching" is not one of …`. Copied it
> later? Run `layout.switch` again.

A dark, quiet window where every agent session is a small pixel person. On the left a tree of machines, spaces and
sessions, and under it the same sessions sorted by what they need: a red block asks for you, a yellow snake works, a
green coin is done. In the middle the space's tabs, one heading line and the terminals. At the right, when you want it,
Ka-Chat!: the same sessions as rooms of a messenger.

![KA-CHING!](preview.png)

## What you see

Two columns, and a third for a panel, a 1px line in the theme's `border` between them. Type: the UI font at 13, 12 in lists, 11 for the small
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
4. **Bottom row**, 44px: settings, add a machine, a gauge with a percent for each program whose limits it knows, and an update when Herdr has one.
5. **USAGE**, over the bottom row, hidden until the gauge is pressed: a 32px heading with 5H and WK at its right, then a 24px
   line a program: its dot, its name, a 4px bar, the 5-hour window's percent and the week's. Yellow from 75, red from 90.
   No line for a program that isn't used here, no gauge when there is none.

**The Vault** takes the place of 2 and 3: what finished today, newest first. A card has the face, the name, its space, the
time, and for a session on this Mac what you last asked and the start of the answer.

**The middle:**

1. **Tabs**, 40px: the open space's tabs, each with up to eight faces of its sessions, its name, a light when it needs
   you or is done, then +. With the sidebar hidden, the button that brings it back and the counts of who needs you,
   works and is done come first. At the right end the panel bar: a button a panel, a 16px pixel logo and its name; filled
   while its panel shows; Ka-Chat!'s has the number of asks (below). In a narrow window only the logos.
2. **Heading**, 32px: the face, TERMINAL and the folder. It is in the accent colour while the terminal has the keyboard.
3. **The terminals**, with Herdr's splits. The panes you are not in are dimmed by 0.3.

**Ka-Chat!**, 424px (320 to 1200), hidden until ⇧⌘J. A 32px heading, then the list or a room:

- **The list:** a box to filter, *All* and *Unread*, then a 64px row a session, newest first: a 48px face, the name, the last
  line, the time, an accent dot when there is something you haven't read. Those that need you stand on top, with what they ask.
- **A room:** the session's name, its light and its space; then the talk. Yours are bubbles in the accent at the right, the
  session's in the panel's second fill at the left with its face, times at 11 beside them. "Read" under yours once the
  session has it. While it works, its steps go by in one dim line. At the bottom the box, with stickers and pictures.
- **A question or a permission prompt** is a card over the box: a red pixel mark that bumps, what is asked in the
  session's own words, a button an answer.

**Ka-Tick!**, 400px: the timed jobs. A 72px row a job: the face of the session that added it (the example that comes along
has a pixel floppy disk), its title, when it looks and what for, a switch. One pressed shows its condition, its script's
path and its last runs. When another machine in Herdr has a Ka-Tick! of its own, each machine gets a head as in the tree
(this Mac first, folding, a count), its spaces under it as small labels, jobs without a space before those with no label;
what waits for you here stays on top. Another machine's rows have a word (*On*, *Off*) where the switch is, or *Not on yet*
a line lower, and nothing to press. One that can't be reached keeps its last rows, dimmed and folded, under one line: *Can't
be reached · as seen at 14:57*.

**A face** is 16 by 16 squares, drawn at 16, 32 or 48px so that a square is a whole number of pixels: skin, hair, eyes,
mouth and clothes always; a beard, glasses, an accessory or a hat sometimes. At its lower right sits its program with a
gap one square wide: a dot at 16px (orange Claude Code, blue Codex, green Antigravity), that program's pixel mark from
32px. A shell is a small pixel terminal, any other program the same window with its first letter.

## How it behaves

| Status | Light (tree; tabs, but for working) | Picture (ACTIVITY, ⌘P; the Vault for done) | Elsewhere |
|---|---|---|---|
| working | yellow, blinks in steps | a yellow snake chasing its tail, 200ms a step | under WORKING, with how long |
| blocked | red, flashes twice, then holds | a red block with a "!" that bumps | under NEEDS YOU, a notice for 10 s, the Dock's badge |
| done | green, glints for a minute, then rests | a green coin with a check that turns for a minute | under DONE until you look, a notice for 6 s, the Vault for the day |
| idle | none | none | the tree and tabs only |

- **Click** a session to go there, a machine or space to fold it. Drag machines, spaces and tabs to put them in order. Right-click a
  machine, space, tab, session or terminal for its menu.
- **Hover** a tab for a card with the session's details; a heading for its tools.
- **⌘P** opens one search over sessions and commands: who needs you first, then working, then done. ⌘K on a row shows
  what can be done with it. A command has *Set Shortcut…* there (*Change Shortcut…* when it has one): press the keys,
  and if they are taken it says by what and asks. What it sets goes into `layout:ka-ching`, and only there. While you
  press, `mod:kchg-picker` holds the keys in use, so that pressing one doesn't run it; after, it is as it was.
- **⌃Tab** shows up to five sessions as cards, the last ones you were in first, those on this Mac with the end of their
  screens; let go of ⌃ to go there.
- **⌘W** closes what is in front: a dialog, else the pane, and it asks first when something still runs in it. **⇧⌘W**
  does the same for the tab. They ask Herdr (`herdr-app status`) whether a dialog is in front; with no answer nothing
  behind it closes, and a notice says so. With the keyboard in SESSIONS or ACTIVITY, ⌘W does nothing.
- **Menus and ⌘P** show the key that works in this layout: its own over Herdr's, not Herdr's default under it.
- **Ka-Chat!** shows a session's own conversation file, not the screen: your lines, and of each turn the last words. Enter
  sends the box into that session's terminal. Before a line or an answer is typed, one command looks, on the session's
  machine, whether the very same conversation is still in front (its process and its session file) and, for an answer,
  whether the same prompt still stands there letter for letter. If not, nothing is typed, the room says why, and your
  words are back in the box. A line it can't be sure of says "Not confirmed" and is never sent twice by itself.
- **A question** (Claude Code's AskUserQuestion) is read from the conversation file; where the file hasn't got it yet, from
  the terminal's screen. Its buttons press the option's number. Several questions, several answers at once, words cut on
  the screen or a prompt it doesn't know: the card shows what it can and offers *Open its terminal*. A permission prompt
  has *Allow once* and *Deny*, only for a command it shows whole. "Always allow" is never pressed from here.
- **Asks.** A session with the skill in `mods/kchg-chat/ask` can put one question with up to four answers on top of Ka-Chat!
  (`perl ask.pl --option …`); its light turns red until you answer or it takes the question back. This Mac's sessions only.
- **Small windows.** Under 720px the window becomes Ka-Chat! alone, with the wordmark and the bar on top; over 960 it all comes
  back, with the terminal of the room you were in. Between them it stays as it was. From 720 to about 980 the sidebar,
  a terminal of 320 and a panel don't fit: the sidebar hides while a panel is open and comes back after. One you hid
  yourself stays hidden.
- **⇧⌘M, the session map:** a dialog. A face a session, bigger the more turns it had in 14 days, in a circle a space; a line
  between two that sent each other messages with `hc send`, a dashed one from a session to those it started. Click for its
  details, double-click to go there, drag to pan, ⌘ and scroll to zoom, 0 fits, R reads again.
- **New worktree, Open worktree, Remove worktree** (a space's menu) and **Add a machine** (the sidebar's bottom row) do what
  Herdr's own do, in this look. Removing says first what goes with the checkout.
- **Change avatar…** (a session's menu) shows the face at 192px: ‹ › through each part, the colours, *Random*, *Save*. A
  look another session already has can't be saved.
- **A notice** is 360 by 56px at the top right, 48px down, one below the other; narrower in a window that hasn't the
  room. While Herdr isn't in front, macOS shows "A session needs you" or "A session finished" and nothing more.
- Nothing moves while nothing is new, so an idle window isn't redrawn.

## Built from

**Layout** `layouts/ka-ching.json`: a row `root` with

- `sidebar` (column): `brand` (`kchg-chrome`), `sidebar-lists` (a stack: `lists` with `tree` (`kchg-tree`) over
  `activity` (`kchg-activity`) and the hidden `usage` (`kchg-usage`), or `inbox` (`kchg-vault`)), `sidebar-footer` (`kchg-chrome`, props `footer: true`);
- `work` (column): `tabs-row` with `pocket-brand` (`kchg-chrome`, `pocket: true`, hidden but in a small window), `tabs`
  (`kchg-tabs`) and `kchg-panel-bar` and `timed-clock` (`timed`, `engine: true`, 0px: Ka-Tick!'s clock, which must run while its
  panel is hidden); and `work-body` with `main-col` (`kchg-heading` over `main`, the terminals) and the hidden column
  `chat-panel` (`kchg-chat`) and `timed-panel` (`timed`).
  `bar-measure` (`kchg-tabs`, `part: "measure"`) and `win-measure` (`kchg-heading`, `only`) draw nothing: the second one
  runs the layout's key commands.

It also sets `toast: kchg-toast`, `terminal_menu: kchg-menu`, `titlebar: "none"` and the theme pair `paper` / `ka-ching`.

**Mods opened on top:** `kchg-picker` (⌘P), `kchg-switcher` (⌃Tab), `kchg-menu` (every right-click), `kchg-actions` (the
one confirm card), `kchg-rename`, `kchg-keys` (⌘/, with the version at its foot), `kchg-face` (Change avatar), `kchg-peek` (a sub-agent's terminal over
yours), `kchg-say` (Message… to a sub-agent), `kchg-chat-profile` (your name and face in Ka-Chat!), `control-tower` (the
session map), `kchg-worktree`, `kchg-machine`, `kchg-toast`. `kchg-icons` has no code: the icons, pixel art, fonts and face
parts. Of Herdr's own it opens the settings.

**From `herdr`:** `spaces`, `panes`, `agents`, `terminals`, `machines`, `focused`, `layout`, `keys`, `theme`, `window`,
`shared`/`setShared`, `run`, `openOverlay`/`closeOverlay`, `notify`, `nextCommand`, `setBadge`, `setAgentOrder`,
`updates`, `settings`, `props`, `home`, `appHome`, `fonts`, `checking`, `readTextFile`/`writeTextFile`, `watchFolder`, `hc`,
`exec`; from `fs/promises`, `readFile`, `writeFile`, `mkdir`, `readdir` and `unlink`. They write in `data/kchg-*`, `data/timed`, for a
shortcut `keys.json`, for the bar's order the layout's own file, and in `~/.cache/ka-ching`.

**Programs,** many through `sh`: `hc get`, `hc read` with `tail` (the end of a session's screen), `hc send` and `hc keys` (a
line or a key from Ka-Chat!), `hc label` (Herdr's own `herdr.seen`), `hc machine`, `hc exec` and `hc file` (an added
machine), `sh` with `head`, `tr` and `date` there (its Ka-Tick! list, once a minute at most, while the panel is open), `herdr-app status` (is a dialog open), `git`, `perl` with `ps` and `lsof` (reads a conversation from its end, looks
who is there, types), `pgrep -P`, `sips`, `base64`, `open`, `pbcopy`, small file tools, and for macOS notices `lsappinfo`,
`osascript`, optionally `terminal-notifier`. Nothing goes to the network but what runs on a machine added to Herdr, over
its own connection, and what the user's own `codex app-server` and `agy usage --json` ask their makers for USAGE: at the start, then every
30 minutes at most, or every 5 while they are in use.

**Limits:** the footer (`kchg-chrome`) reads them and shares them as `usage.limits`. Codex through its app-server, and between
asks from the last `rate_limits` line in `~/.codex/sessions`; Antigravity through `agy usage --json`; Claude Code from
`~/.cache/ka-ching/limits/claude.json`, which `mods/kchg-usage/claude-limits.pl` writes when the user has put it into Claude
Code's status line (`statusLine` in `~/.claude/settings.json`; `--pass | (theirs)` before one they have). Don't put it there
unasked. Never read a login for it, and don't ask agy with `agy -p /usage`: signed out, that opens the browser.

**Read of your agents:** Claude Code's `~/.claude/sessions` and `~/.claude/projects`, `agy`'s `~/.gemini/antigravity-cli`, on the
machine the session runs on. Never written.

**Faces:** `mods/kchg-icons/faceparts.json` holds 140 shapes of DiceBear's Pixel Art as rows of squares. A session's key
(its tab, or a split's terminal) is hashed to pick the parts, optional ones at DiceBear's own odds. If somebody open
already has the same hair, hair colour, clothes colour and skin, the next pick is taken: 47,520 looks. The pictures are
written once to `data/kchg-avatar/`, the record is `faces.json` there; a session gone for a week is forgotten.

**Art:** line icons are Phosphor Regular; Ka-Chat!'s logo and its six stickers are pixel drawings of its own; the moving marks are small pixel fonts, a letter a frame, which Herdr steps by
itself; everything else is SVG squares. Sources and terms: `LICENSES.md`.

## Watch out

- **The theme file.** See the top. It is the one thing outside `layouts/`, `mods/` and `keys.json`.
- **Paths are fixed.** The mods name each other's files (`mods/kchg-icons/…`). Rename a folder and you must rename it in
  every mod.
- **`keys.json` has the section `layout:ka-ching` and one `mod:…` for each of twelve dialogs.** Merge them all in;
  nothing under `global` or `terminal` is needed. In that layout ⌘W, ⌘T, ⌘D and ⌘1–9 mean KA-CHING!'s versions. A key in
  your own `terminal` section wins over them.
- **macOS only.** The keys use ⌘, and copying and notices use macOS programs.
- **Whole pixels.** Draw the faces at 16, 32, 48, 64 or 192px and nothing between, or the squares blur. Status marks have
  a shadow one square down-right at 40%.
- **Elements are used once.** A built element kept and drawn again leaves the view empty.
- **After an `await`** a handler's `cx` is dead: start a task with `cx.spawn`.
- **A draw has about 55 ms.** Read files and screens outside it.
- **Ka-Chat! knows two agents' files,** Claude Code's and `agy`'s, as they are in December 2026. Codex can be written to,
  not read. Its questions were tried with Claude Code 2.1.356 to 2.1.358; a prompt that looks otherwise gets no buttons.
- **A session has to be known to be written to:** one whose Claude Code keeps its settings elsewhere than in `~/.claude`
  shows no conversation.

## Done when

- `for m in ~/.config/herdr-app/mods/{kchg-*,control-tower,timed}; do herdr-app check "$m"; done` says `check passed` for
  every one. The check takes one mod's folder at a time. Its `WARN` lines, about stranded tasks or a mod
  that ran `env`, are not failures.
- After `herdr-app do layout.switch --name ka-ching`, `herdr-app status` shows the layout `ka-ching` and no errors.
- `themes/ka-ching.json` is in the Herdr home's `themes/`, and in dark mode the sidebar is `#14141f` with a green wordmark.
- Three agents in three tabs have three different faces, in the tree, the tabs and ACTIVITY alike, and the same ones
  after Herdr restarts.
- An agent that works, one that asks and one that is done show yellow, red and green in the tree, and stand under
  WORKING, NEEDS YOU and DONE. Looking at the done one takes its light away; it stays in the Vault.
- ⇧⌘J shows Ka-Chat! with a row a session. In a room, a line sent stands in the terminal with `[Ka-Chat!]` before it, once in
  the room, and the answer comes under it. A session's question can be answered there, and shows once after.
- At 700px wide the window is Ka-Chat! alone; at 1000 all of it is back. At 800 with Ka-Chat! open the sidebar is away and
  the terminal is at least 320px wide.
- ⇧⌘M shows a face for every session, in its space.
- ⌘W with *Add a machine* open closes only that dialog. Every tab and pane is still there.
- ⌘P, ⌘K, *Set Shortcut…*, ⇧⌘Y, on a command: `keys.json` has that one new line under `layout:ka-ching` and is otherwise the
  same.
- *Change avatar…*, *Random*, *Save* changes the face everywhere.
- With Codex or Antigravity in use here, the gauge at the bottom has a number, and a press shows USAGE with a line for each.
  Claude Code's line says *Copy how to link* until its status line has the script, and its numbers after the next answer.
- With no space left, THIS MAC stays with its + and New tab makes a space.

## Updating

For an agent that is asked to put a newer KA-CHING! over the one in this Herdr home (`~/.config/herdr-app`, below "home").
Herdr may stay open: it takes the new files by itself.

1. **The two versions.** The new one is `mods/kchg-keys/version.txt` here, theirs the same file in the home. None there: 1.0,
   or 1.1 if the home has `mods/kchg-usage`. The same number: say so and stop. Tell the person what the README's
   "Updating" lists between the two, and what is new under its "What it touches", before you write anything.
2. **A copy of what is there,** in a new folder outside the home: `keys.json`, `layouts/ka-ching.json`,
   `themes/ka-ching.json` and every mod folder you will replace. Tell the person where it is. If they had changed one of
   the mods themselves, that change is only in this copy now: say so.
3. **The mods,** each folder of `mods/` here whole, so that a file the new version hasn't is gone too:
   `rsync -a --delete mods/<name>/ ~/.config/herdr-app/mods/<name>/`.
4. **A mod that is gone.** A folder in the home's `mods/` whose `main.js` begins with `// KA-CHING! for Herdr` and that isn't
   in `mods/` here was ours: delete it. Every other mod is the person's or Herdr's: leave it.
5. **The theme:** copy `themes/ka-ching.json` over theirs.
6. **The layout and the keys hold what the person chose:** their theme, widths and order of buttons, their shortcuts. So
   never copy `layouts/ka-ching.json` or `keys.json` over theirs. Compare the two files as the old version shipped them,
   `mods/kchg-keys/shipped/` in your copy, with the same two here. (1.0 and 1.1 have no such folder. Their keys are those here, unchanged to 1.4.
   1.1's layout is the one here too; 1.0's is the same without the block `usage`, which stands after `activity`.) No difference:
   leave theirs alone. Else bring in only what differs between those two, in one write:
   - The layout: a block that is new, at its place; one that went, out; a value that changed, if theirs is still the old one.
   - The keys: a new one, if they don't use that stroke in `layout:ka-ching`; one that changed or went, if theirs still has
     the old action. Tell them of a key you left.
7. **Never touched:** `data/`, `shared.json`, `settings.json`, `layouts/.state/`, other layouts, mods and themes, what is
   linked or set in `~/.claude`.
8. **Look.** `herdr-app check` for each mod as above, `herdr-app status` without errors, the new number at the foot of
   ⌘/ and in the file.
