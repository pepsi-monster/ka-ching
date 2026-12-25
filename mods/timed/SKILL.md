---
name: ka-tick
description: Ka-Tick!, timed jobs for a session in Herdr with the layout KA-CHING!. Use it when the user asks you to watch something or tell them on a schedule ("check X every hour and tell me", "wake me if Y happens", "every morning at 8…"), and when a "[Ka-Tick! · <name>]" message arrives here.
---

# Ka-Tick!: timed jobs

A timed job is a small script that runs on a schedule, with no AI and no tokens. Only when it finds something is the user
told, or this session woken. Runs only while KA-CHING! is open: a daily job missed meanwhile runs late the same day, or the
user is told that it was missed.

The command is the script beside this file: `sh <this folder>/timed.sh`. Run it in your own tab.

## Put one up

You make the job: only you know the work. Its form is Ka-Tick!'s, the same for every job, so never write one from memory.

1. **Get the blank job**, in the user's project: `sh <this folder>/timed.sh new <name>`. It writes `timed/<name>.job.md`, the
   sheet, and `timed/<name>.check.sh`, the check. `--tell`: no session is woken, the user gets what the check prints.
2. **Write the check** in the check.sh.
   - It prints **nothing** when there is nothing. When there is: a first line `key: <what it found>`, then the words, 64 KB of
     plain text at most. The same key is told once, not every time, so no times and no amounts in it. It is news again after a
     check that printed nothing.
   - It ends with an error when it can't look (no network, a login that ran out). Nothing printed and no error means "all
     clear": keep the blank one's `set -euo pipefail`, and take an answer into a variable first, since a pipe can hide a failure.
   - Code only, no AI: if a finding needs judging, find it by a rule and judge it when you are woken.
   - It only looks: it changes nothing, sends nothing, and never prints a password or a token.
3. **Try it** by hand: once as things are, once with a made-up case it must find. Show the user both.
4. **Fill in the sheet, then `sh <this folder>/timed.sh add timed/<name>.job.md`.** Every line and part stays, in its order; `-` is
   nothing, or Ka-Tick!'s own. The notes in brackets say what each line takes; `disk-almost-full.job.md` beside this file is a
   filled-in one. add tries the check once and puts nothing up while a line isn't right, the check can't look, or a finding has
   no key. It says which.
   - The user reads Title, When and Then before they turn it on, and may not read the script: plain words, in their language.
     Then promises only what the parts really ask.
   - The four parts are what you read when you are woken, 2,000 characters at most.
5. **Tell the user it waits for them.** A new job does nothing until they turn it on in Ka-Tick!, the panel at the right of
   KA-CHING!. You can't, and don't ask another session to. Turned on, a check runs once right away.

To change a job, the user removes it in Ka-Tick! and you add it again from its sheet. **A script you change doesn't run any
more**: the job waits again until the user has looked at the new file and turned it on. Tell them when you change one.

A wake goes to the session that added the job. If its terminal is gone (a restart gives a new one), it goes to the one agent
in a tab of the same name in the same space; none there, or two: it waits, and the user is told after 30 minutes.

## When a "[Ka-Tick! · <name>]" message arrives

1. `sh <this folder>/timed.sh ls` must show that job on, with the open wake the message names. If not, do nothing and say so.
2. Do what it asks with what the check printed. Look and report only: change nothing that others see; propose it.
3. Close it: `sh <this folder>/timed.sh done <wake id>`, or `… done <wake id> --blocked "<why>"` if you can't do it. With no
   answer in 2 hours the user is told so. Only the session that got the message can close it.

Until a wake is closed the job doesn't wake you again. What it finds meanwhile is kept, the newest one only, and comes right
after: it may be over by then, so look first.

`timed.sh ls` lists every job; its first line says so when Ka-Tick! isn't running.
