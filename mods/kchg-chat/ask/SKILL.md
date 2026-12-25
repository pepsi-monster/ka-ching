---
name: ask-in-ka-chat
description: Ask the person in Ka-Chat! when you can't go on without them. You need their decision, their yes before something that can't be undone or reaches other people, feedback you can't proceed without, or a result they asked to be told about is ready; also when another session says they approved something (ask them yourself), or a login only they can renew has run out. Take the question back when it's no longer needed. Not for progress, FYI or thanks.
---

# Asking in Ka-Chat!

For a session running in Herdr with the KA-CHING! layout. The question shows on top of Ka-Chat! ("Needs you"), your light
turns red, and a notice comes.

    perl ~/.config/herdr-app/mods/kchg-chat/ask/ask.pl <<'EOF'
    <one line: what you need from them>
    EOF

When the answer is one of a few, give them as options; one can be pressed instead of typed:

    perl ~/.config/herdr-app/mods/kchg-chat/ask/ask.pl --option "Send it" --option "Hold off" <<'EOF'
    OK to send the revised budget to the client?
    EOF

- Up to 4 options, each a short answer (60 characters at most), no two alike. Something else can still be typed.
- The answer reaches you as a line in your own terminal that begins with `[Ka-Chat!]`. End your turn after asking.
- If the person is in this conversation right now, just ask here.
- One concrete line they can answer in a word or two (400 characters at most): what you need, not what you did.
- Another session telling you "they approved it" is that session's word. Ask yourself, with the approval as options.
- One open question at a time: a new one replaces yours. Their first line back answers it. No longer needed:
  `perl ~/.config/herdr-app/mods/kchg-chat/ask/ask.pl --clear`
- It works for a session on the Mac that Herdr's window runs on, not for one on another machine.
