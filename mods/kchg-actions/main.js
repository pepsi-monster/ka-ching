// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { View, svg, div } from 'gpui-kit';
import { theme, props, closeOverlay, run } from 'herdr';
import { stopsInit, stopsEnd, focusRoot, onStop } from './focus.js';
import { dialogFrame, dialogHead, PAD, dialogFoot, dialogButton } from './dialog.js';
import { guard } from './drawguard.js';

class Confirm extends View {
  init(_props, cx) {
    this.ask = cx.focus_handle();
    this.ask.focus();
    stopsInit(this, cx, "modal");
  }

  close() {
    stopsEnd(this);
  }

  render() {
    const t = theme(), p = props() ?? {}, done = () => closeOverlay(p.overlay);
    const yes = () => { done(); if (p.command?.name) run(p.command.name, p.command.args ?? {}); };
    return focusRoot(this, dialogFrame(t, { id: "action-confirm" }).size_full().track_focus(this.ask)
      .on_key_down((e, cx) => {
        if (e.key === "enter") { if (onStop(this)) return; yes(); }
        else if (e.key === "escape") done();
        else return;
        cx.stop_propagation();
      })
      .child(dialogHead(t, this, { mark: svg("mods/kchg-icons/triangle-alert.svg").size(14).flex_none().text_color(t.blocked ?? t.ansi1), title: p.title ?? "Are you sure?", onClose: done }))
      .child(div().id("confirm-detail").px(PAD).pb(PAD).max_h(384).overflow_y_scrollbar().text_color(t.muted).child(p.detail ?? ""))
      .child(dialogFoot(t, { hint: [["↵"], `to ${(p.yes ?? "Confirm").toLowerCase()}`], buttons: [
        dialogButton(t, this, { id: "confirm-no", label: "Cancel", onClick: done }),
        dialogButton(t, this, { id: "confirm-yes", label: p.yes ?? "Confirm", kind: "danger", onClick: yes }),
      ] }).mt_auto()));
  }
}

guard(Confirm, "kchg-actions");

export { Confirm as default };
