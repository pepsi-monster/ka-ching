<p align="center"><img src="preview.png" width="100%" alt="KA-CHING!: the sidebar's session tree with pixel faces, the terminals, and Ka-Chat! at the right with a session's question"></p>

# KA-CHING!

A layout for [Herdr](https://herdr.dev). Every agent session gets a pixel face of its own, the sidebar says at a glance
who works, who needs you and who is done, and Ka-Chat! lets you talk to a session as in a messenger.

> **Installing it? Copy `themes/` too.** The layout names the theme `ka-ching`; without `themes/ka-ching.json` Herdr
> refuses the whole layout and says which file is missing.

## What you get

- **The session tree.** Machines, spaces and tabs in the sidebar, each session with its face, a mark for its program and
  a light: yellow works, red needs you, green is done. Below it, the same sessions by what they need from you.
- **Ka-Chat!** A panel at the right (⇧⌘J): your sessions as rooms, newest first. A room shows the real conversation, what
  you wrote and what came back, without the work in between. Write there, send a picture or a sticker, answer a question,
  allow or deny a command. It reads Claude Code and Antigravity's `agy`; to Codex you can write, but not read it there yet.
- **Faces.** Made by code from the session's key: no two alike, and the same one after a restart. Right-click a session,
  *Change avatar…*, to roll another or choose hair, eyes, clothes, glasses and hat yourself.
- **Ka-Tick!** Ask a session to watch something ("every hour, tell me when fewer than 5 are left"). It writes
  a small script, you turn it on, and you hear of it only when the script finds something: by a notice, or by the session
  that is woken to look. No AI runs until then. Runs only while KA-CHING! is open. If another Mac in your Herdr has
  KA-CHING! too, the panel also shows that Mac's jobs, to look at only.
- **Usage.** How much of your limits Claude Code, Codex and Antigravity have used, on this Mac's logins: the numbers at the
  bottom of the sidebar, a click shows the 5-hour window and the week of each. No login is read for it.
- **⌘P.** Sessions and commands in one search. ⌘K on a command sets a shortcut for it.
- **Sessions back after a reboot.** Herdr brings your tabs back as empty shells. ⌘P, *Restore sessions after a reboot*,
  shows which conversations can come back and the exact line for each; one press types them.
- **⌃Tab.** The last five sessions you looked at, each with the end of its screen.
- **The session map** (⇧⌘M). Who is in which space, who wrote to whom, and how much each did in the last 14 days.
- **Vault.** What your sessions finished today, newest first.
- **Small windows.** Under 720 px wide the window turns into the chat alone, like a phone messenger; over 960 all of it
  comes back. In between the sidebar steps aside for a panel, so the terminal keeps its room.
- **One look** for menus, dialogs, notices, renaming, worktrees, adding a machine and the list of keys (⌘/), dark and light.

| ⌘P | Change avatar… |
|---|---|
| ![The search over the window: sessions by what they need from you](previews/search.png) | ![Choosing a session's face: hair, clothes, eyes and the rest](previews/avatar.png) |

| A small window | The session map |
|---|---|
| ![The window at phone width: Ka-Chat!'s rooms, a session's question on top](previews/small.png) | ![The session map: faces in their spaces, lines between those that wrote to each other](previews/map.png) |

<p align="center"><img src="previews/ticks.png" width="65%" alt="Ka-Tick!: the timed jobs with their switches, and one of them opened: when it looks, what happens then, its last runs"></p>

## Install

macOS, the Herdr app. Ask an agent in Herdr:

```
Add the layout pepsi-monster/ka-ching from GitHub: its layouts/, mods/ and themes/. Merge its keys.json into mine, then switch to it.
```

By hand: copy `layouts/ka-ching.json`, everything in `mods/` and `themes/ka-ching.json` to the same folders of your
Herdr home (`~/.config/herdr-app`). Keep a copy of your own `keys.json`, then add the sections of this one to yours
(`layout:ka-ching` and every `mod:…`). Last, `herdr-app do layout.switch --name ka-ching`. Forgot the theme? Copy it
and switch again.

**So that a session can ask you.** Claude Code's own questions show in Ka-Chat! as they are. For more than that, give your
sessions the skill in `mods/kchg-chat/ask`: with it one that can't go on without you puts its question, with up to four
answers to press, on top of Ka-Chat!. You link it yourself, nothing does it for you:

```
mkdir -p ~/.claude/skills && ln -s ~/.config/herdr-app/mods/kchg-chat/ask ~/.claude/skills/ask-in-ka-chat
```

**So that USAGE knows Claude Code's limits.** Claude Code tells them only to its status line, so a small script has to
stand there. You put it in yourself, nothing changes your settings for you. In `~/.claude/settings.json`:

```
"statusLine": { "type": "command", "command": "perl ~/.config/herdr-app/mods/kchg-usage/claude-limits.pl" }
```

You have a status line already? Put the script before it, and what stands there now in the brackets. Yours gets the same
input and shows as before:

```
"statusLine": { "type": "command", "command": "perl ~/.config/herdr-app/mods/kchg-usage/claude-limits.pl --pass | (what stands there now)" }
```

The numbers come with a session's next answer, for logins that have limits (Pro, Max; an API key has none). Codex and
Antigravity need nothing.

**Out again.** Your own layout stays as it was. `⇧⌘L` goes from one layout to the next; `herdr-app do layout.switch --name
main` goes straight to Herdr's own. To take KA-CHING! out, switch first, take its script out of `~/.claude/settings.json`,
if you put it there, then delete those files, those sections of
`keys.json`, the `data/kchg-*` folders, `data/timed`, `~/.cache/ka-ching`, what you linked for
your agents, and `layouts/.state/ka-ching.json` (Herdr's note of your sizes and theme in it). If you had never changed
`keys.json` yourself, put the copy back instead: Herdr brings new default keys only to a file nobody has touched. Herdr's
`shared.json` keeps some values: `agents.pins`, `visit.at`, `keynav.at`, `keynav.focus`, `timed.sort`, `usage.limits` and
those that begin with `kchg-`. Nothing reads them any more; to lose them too, quit Herdr and take them out.

## Updating

Ask an agent in Herdr:

```
Update my KA-CHING! from GitHub, pepsi-monster/ka-ching, as its RECIPE.md says under "Updating". My keys, settings, jobs and faces stay.
```

**Which version you have** stands at the foot of the list of keys (⌘/); a press copies it. Without Herdr:
`cat ~/.config/herdr-app/mods/kchg-keys/version.txt`. No such file? Then it is 1.0 or 1.1. KA-CHING! never looks for a new
version itself.

- **1.4** Bringing sessions back after a reboot: the ones left alone come first in the card, and it leaves alone any tab whose
  screen can't be read or whose conversation could be open already. Reading far back in a long Ka-Chat! talk stays put.
- **1.3** Machines can be dragged into another order in the sidebar. Sessions on a machine that can't be reached show no
  status, and aren't in ⌘P or ⌃Tab until it's back.
- **1.2** The version, at the foot of the keys and in a file, this way to update, and a picture for Ka-Tick!'s example.
- **1.1** The limits of your plans (USAGE), sessions back after a reboot, and Ka-Tick! by machine: other Macs' jobs to look at.
- **1.0** The first one.

## Keys

They work only while this layout shows. A command that is in ⌘P gets another key there (⌘K, *Change Shortcut…*). The
others are in `keys.json`, under `layout:ka-ching`. *Restore sessions after a reboot* has no key, only ⌘P.

| Keys | |
|---|---|
| ⌘P, ⌃Tab, ⌘/ | search, recent sessions, every key |
| ⇧⌘J, ⇧⌘M | Ka-Chat!, the session map |
| ⌥⌘1, ⌥⌘2 | the panel at that place of the bar (drag the buttons to change the order) |
| ⌘T, ⌘N, ⌘W, ⇧⌘W | new tab, new space, close what is in front, close the tab |
| ⌘D, ⇧⌘D, ⇧⌘↵ | split right, split down, zoom |
| ⌘1–9, ⌃1–9 | tab, space |
| ⌘[ ⌘], ⇧⌘[ ⇧⌘], ⌥⌘←↑→↓ | the tab before and after in any space, in this space, the pane beside |
| ⌘S | show or hide the sidebar |
| ⇧⌘B | the Vault in place of the lists, and back |
| F2, ⇧F2 | rename the tab, the space |

⌘W, ⇧⌘W and ⌃⌥X (close the pane) close an open dialog first, never what is behind it. If Herdr doesn't say whether one
is open, they close no pane or tab and a notice says so. With the keyboard in one of the lists, ⌘W does nothing.

## What it touches

- **Network:** nothing of its own. It has no account, no token and no telemetry. For USAGE it runs two programs of yours that
  ask their makers how much of your limits is used, signed in as you are there: Codex asks OpenAI, `agy` asks Google (below). If you added another machine to Herdr,
  the programs below run there too for its sessions, over Herdr's own connection, and pictures go between the two: one you
  send is copied there, one a conversation there shows is copied here.
- **What it reads:**
  - With `hc`, your sessions' state and their screens, up to the last 400 lines: for ⌃Tab and the Vault, for Ka-Chat! when
    one waits on a prompt, and right before anything is typed.
  - The conversations your agents keep on the machine they run on: Claude Code's in `~/.claude` (`sessions` and
    `projects`), `agy`'s in `~/.gemini/antigravity-cli`. It never changes them. Ka-Chat! shows them. The session map goes
    through the whole file of each running session and takes from the last 14 days how many turns and tokens, which models,
    and who wrote to whom and when.
  - Every few minutes, and seconds after an agent starts or ends, which conversation runs in which tab of this Mac, for
    *Restore sessions after a reboot*: the state of each terminal, when its processes started, and the id of Claude Code's or
    `agy`'s conversation. When you ask for the list, also those shells' screens, for half-typed words, and the last part of
    those conversations' files, for their folder and model.
  - Pictures that a conversation names or holds: they show without a click. A path in your own lines may be anywhere, one
    in a session's lines has to be in that session's folder. The clipboard's picture, when you paste one.
  - For Ka-Tick!, on each other machine in your Herdr, while the panel is open and at most once a minute: whether it has a
    Ka-Tick! of its own, and then that list, the whole of `data/timed/state.json` and `clock.json` in its Herdr home. It
    shows them under that machine's name. It writes nothing there, turns nothing on or off there and runs no script of
    theirs; what it read is kept in memory only, until Herdr closes or the machine is taken out of it. In the same way,
    someone who has this Mac in their Herdr sees your jobs: their titles, conditions, instructions and last results.
  - For USAGE: the limits in the last lines of Codex's newest session files (`~/.codex/sessions`), and what the script in
    Claude Code's status line kept, if you put it there. That script gets what Claude Code hands every status line, reads the end of
    that session's conversation for the time of its last answer, and keeps two percentages and when they start anew. No
    login, token or password is read, and Anthropic is asked nothing.
  - `~/.ssh/config` and what it includes, when you open *Add a machine*. A checkout, with `git`, for the worktree dialogs
    and each time you open a space's menu.
- **What it types into a session,** and only when you press or send (but for a job of Ka-Tick! that you turned on):
  - A line, from Ka-Chat! or *Message…*: your words, the path of a picture, a sticker's fixed words, or the answer on the
    button you pressed. Ka-Chat!'s begins with `[Ka-Chat!]`, and the first one to a terminal each day adds a sentence that
    asks for a short answer.
  - After a reboot, and only when you press *Restore*: one line into each empty shell, `cd <folder> && claude --resume <id>
    --model <the one it last used>`, or `agy --conversation <id>`. The card shows every line before; one that would be
    another by then isn't typed. Right before each it looks again: only a shell at its prompt gets one, with nothing
    running and no half-typed words. It knows those by the usual prompt signs (`%`, `$`, `#`, `>`, `❯`); behind another sign
    it can miss them, so clear a line you left half typed. No permission mode is set, and what else you had started an agent
    with isn't brought back. A session that had ended before stays ended. Codex and other agents, and tabs on other machines,
    are left alone.
  - One key, to answer a question or a permission prompt, *Allow once* or *Deny*. Never "always allow". An answer in your
    own words is the key that opens that line, then the words.
  - Right before, on the session's own machine, it looks whether the same conversation is still there, and for an answer
    whether the very same prompt still stands on the screen. If not, nothing is typed, and the room or the dialog says so.
    Where it can't tell for sure what is asked, there are no buttons, only the way to its terminal.
  - **A small gap is left.** The look and the key are two steps. Between them are a few milliseconds (3 to 5, measured), up
    to a tenth of a second for a line to a session that is done, and a line's Enter comes 0.2 seconds after its words. A
    prompt that comes up in just that moment could get the key. We made the gap small; we can't close it from outside the
    agent. Where that is too much of a risk, answer in the terminal.
  - Whether a line arrived is taken from the conversation itself. When that isn't certain it says "Not confirmed", and it is
    never sent again by itself.
  - Pictures for a session on another machine are copied there before that look. If the line then doesn't go, they are there
    all the same.
- **Ka-Tick!** runs the scripts that you turned on, as you, and nothing else; one is there to try, *Disk: almost full*, off. The panel shows each script's path before you turn it on. Turned on, a script runs once right away, then at its times.
  A script that was changed since doesn't run: its job waits for you again, and the panel says so. A job can type its
  message into one session, the one that added it; if that terminal is gone, into the only agent in a tab of the same name
  in the same space, and else into none. The session makes the job, Ka-Tick! lays down the form: every job is one
  sheet (`timed/<name>.job.md` in your project) with its script beside it, and one that isn't filled in, or whose script
  doesn't work when the session tries it, isn't taken. A session learns how from `mods/timed/SKILL.md`: *Copy instructions
  for a session*, in the panel, gives you the line to paste. If your agent keeps skills, link that folder there.
- **Files it writes in your Herdr home:**
  - `data/kchg-chat`: the last part of each conversation a room or the list showed, with what you scrolled back to; your
    drafts, unsent lines and name, and where you were in a room; open questions; copies of pictures. An ended session's
    part goes when the window starts and it hasn't been written for a week. Its drafts and unsent lines go once its terminal
    is gone for good. Pictures are cut back to about 300 MB as new ones come, the oldest first. A picture shows as it was
    when it was first shown; what you send is the file as it is now.
  - `data/kchg-avatar`, `data/kchg-avatar-preview`: the faces. `data/kchg-tree`, `data/kchg-activity`, `data/kchg-heading`:
    what is folded, how far you scrolled, and when you last looked at a pane. In `data/kchg-heading/sessions.json`, for
    each tab of this Mac with an agent: its name, folder and conversation id, and when it was last seen (two weeks at most).
  - `data/timed`: the timed jobs, what came of them, and what their scripts printed (the words of the last few, cut); which
    machines you folded in the panel.
  - Values in Herdr's `shared.json`: whose face is which, your pins and your name, the order of your machines, the last tabs you were in, how the window
    is set, the last 20 messages of the room that is open, the last line, the time and what you have read of each room, and
    the open questions with their answers to press.
  - `layouts/ka-ching.json`, when you drag the panel buttons into another order: the order of buttons and panels.
  - `keys.json`, when you set a shortcut. There it changes `layout:ka-ching` alone, and keeps the text from before the last
    change, only that one, in `data/kchg-picker/keys-before.json`. While you press the new keys, `mod:kchg-picker` catches
    them and is put back after; if it was cut off just then, the next shortcut you set puts it back.
- **Files it writes elsewhere:** `~/.cache/ka-ching`, for pictures on their way to a session, Claude Code's limits and `agy`'s list of who is who
  (here the pictures are cut back to about 300 MB; on another machine those you sent there stay until you delete them). A
  temporary folder, while a room follows a conversation. A worktree: a new one goes into the folder Herdr's settings name
  (`~/.herdr/worktrees`); *Remove* deletes the checkout the dialog names, wherever it is, and says first what would be lost.
  A machine you add, `hc machine add` does; the dialog can also open that Mac's Full Disk Access settings, if you press it.
- **Programs it runs,** many through `sh`: `hc` and `herdr-app` (Herdr's own), `git`, `perl` (reads a conversation, looks who
  is there and types), `ps`, `lsof` and `pgrep` (who runs where, and since when), `sips`, `base64` and `osascript` (a picture's size, its
  copy, the clipboard's, the window to choose one), `open` (a link or picture you click), `pbcopy` (Copy), small file tools
  (`find`, `stat`, `mv`, `rm` and the like, on its own files), `shasum` (is a job's script still the one you turned on), and for notices `lsappinfo`, `osascript` and, if you have it,
  `terminal-notifier`. A macOS notice says only that a session finished or needs you, never which one or what it said;
  `terminal-notifier` is also told which terminal to open when you click it.
- **Two programs of yours it runs by itself,** for USAGE, only where you have used them and while the sidebar shows:
  `codex app-server`, asked for your limits (`account/rateLimits/read`), and `agy usage --json`. Each once at the start, then
  every 30 minutes at most, or every 5 while you work with it. They take a few seconds, start no conversation, ask no model and
  use nothing of your limits. An `agy` too old for that command isn't asked.
- **On a session** it sets one thing by itself, Herdr's own mark for what you have seen. Renaming, closing and ending one
  happen when you choose them.

## Credits

Faces: Pixel Art by DiceBear (CC0 1.0). Icons: Phosphor. Dark colours: Catppuccin Mocha. The look owes much to T3 Code.
Some mods began as Herdr's own. The whole list, with the terms: [LICENSES.md](LICENSES.md).

MIT, see [LICENSE](LICENSE). Claude, Codex, Antigravity and Yazi are their owners' names and marks.
