<p align="center"><img src="preview.png" width="100%" alt="KA-CHING!: the sidebar's session tree with pixel faces, the tab bar and the terminals"></p>

# KA-CHING!

A layout for [Herdr](https://herdr.dev). Every agent session gets a pixel face of its own, and the sidebar says at a
glance who works, who needs you and who is done.

> **Installing it? Copy `themes/` too.** The layout names the theme `ka-ching`; without `themes/ka-ching.json` Herdr
> refuses the whole layout and says which file is missing.

## What you get

- **The session tree.** Machines, spaces and tabs in the sidebar, each session with its face, a mark for its program and
  a light: yellow works, red needs you, green is done. Below it, the same sessions by what they need from you.
- **Faces.** Made by code from the session's key: no two alike, and the same one after a restart. Right-click a session,
  *Change avatar…*, to roll another or choose hair, eyes, clothes, glasses and hat yourself.
- **⌘P.** Sessions and commands in one search. ⌘K on a command sets a shortcut for it.
- **⌃Tab.** The last five sessions you looked at, each with the end of its screen.
- **Vault.** What your sessions finished today, newest first.
- **One look** for menus, dialogs, notices, renaming and the list of keys (⌘/), dark and light.

| ⌘P | Change avatar… |
|---|---|
| ![The search over the window: sessions by what they need from you](previews/search.png) | ![Choosing a session's face: hair, clothes, eyes and the rest](previews/avatar.png) |

## Install

macOS, the Herdr app. Ask an agent in Herdr:

```
Add the layout pepsi-monster/ka-ching from GitHub: its layouts/, mods/ and themes/. Merge its keys.json into mine, then switch to it.
```

By hand: copy `layouts/ka-ching.json`, everything in `mods/` and `themes/ka-ching.json` to the same folders of your
Herdr home (`~/.config/herdr-app`). Keep a copy of your own `keys.json`, then add the sections of this one to yours
(`layout:ka-ching` and seven `mod:kchg-*`). Last, `herdr-app do layout.switch --name ka-ching`. Forgot the theme? Copy it
and switch again.

Your own layout stays as it was. `⇧⌘L` goes from one layout to the next; `herdr-app do layout.switch --name main` goes
straight to Herdr's own. To take KA-CHING! out, switch first, then delete those files, those sections of `keys.json` and
the `data/kchg-*` folders. If you had never changed `keys.json` yourself, put the copy back instead: Herdr brings new
default keys only to a file nobody has touched. Herdr's `shared.json` keeps a few small values, `visit.at` and those
that begin with `kchg-`. Nothing reads them any more; to lose them too, quit Herdr and take them out.

## Keys

They work only while this layout shows. A command that is in ⌘P gets another key there (⌘K, *Change Shortcut…*). The
others are in `keys.json`, under `layout:ka-ching`.

| Keys | |
|---|---|
| ⌘P, ⌃Tab, ⌘/ | search, recent sessions, every key |
| ⌘T, ⌘N, ⌘W, ⇧⌘W | new tab, new space, close what is in front, close the tab |
| ⌘D, ⇧⌘D, ⇧⌘↵ | split right, split down, zoom |
| ⌘1–9, ⌃1–9 | tab, space |
| ⌘[ ⌘], ⇧⌘[ ⇧⌘], ⌥⌘←↑→↓ | the tab before and after in any space, in this space, the pane beside |
| ⌘S | show or hide the sidebar |
| ⇧⌘B | the Vault in place of the lists, and back |
| F2, ⇧F2 | rename the tab, the space |

⌘W closes an open dialog first, never a pane behind it.

## What it touches

- **Network:** nothing of its own. It has no account, no token and no telemetry. If you added another machine to Herdr,
  `hc`, `git` and `pgrep` ask there about its sessions, over Herdr's own connection.
- **Programs it runs,** some through `sh`: `hc` and `herdr-app` (Herdr's own), `git` (is a folder a checkout), `pgrep` (is
  something still running in a tab you close), `pbcopy` (Copy), and for notices `lsappinfo`, `osascript` and, if you
  have it, `terminal-notifier`. A macOS notice says only that a session finished or needs you, never which one or what
  it said.
- **What it reads of your sessions:** with `hc`, their state and the end of their screens, for ⌃Tab and the Vault. That
  stays in memory. The one thing it sets on a session is Herdr's own mark for what you have seen.
- **Files it writes,** all in your Herdr home: the faces (`data/kchg-avatar`, `data/kchg-avatar-preview`), what is folded
  and when you last looked at a pane (`data/kchg-tree`, `data/kchg-activity`, `data/kchg-heading`), a few values in
  Herdr's `shared.json` (whose face is which, your pins, the last tabs you were in), and `keys.json` when you set a
  shortcut. There it changes `layout:ka-ching` alone, and keeps the text from before in
  `data/kchg-picker/keys-before.json`. While you press the new keys, `mod:kchg-picker` catches them and is put back after.

## Credits

Faces: Pixel Art by DiceBear (CC0 1.0). Icons: Phosphor. Dark colours: Catppuccin Mocha. The look owes much to T3 Code.
Some mods began as Herdr's own. The whole list, with the terms: [LICENSES.md](LICENSES.md).

MIT, see [LICENSE](LICENSE). Claude, Codex, Antigravity and Yazi are their owners' names and marks.
