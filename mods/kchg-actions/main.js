// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { View, svg, div } from 'gpui-kit';
import { theme, props, settings, closeOverlay, run } from 'herdr';
import { stopsInit, stopsEnd, focusRoot, onStop } from './focus.js';
import { dialogFrame, dialogHead, PAD, dialogFoot, dialogButton } from './dialog.js';
import { subHead } from './heading.js';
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
    const t = theme(), p = props() ?? {}, done = () => closeOverlay(p.overlay), asks = Boolean(p.command || p.yes);
    const yes = () => { done(); if (p.command?.name) run(p.command.name, p.command.args ?? {}); };
    return focusRoot(this, dialogFrame(t, { id: "action-confirm" }).size_full().track_focus(this.ask)
      .on_key_down((e, cx) => {
        if (e.key === "enter") { if (onStop(this)) return; yes(); }
        else if (e.key === "escape") done();
        else return;
        cx.stop_propagation();
      })
      .child(dialogHead(t, this, { mark: svg("mods/kchg-icons/triangle-alert.svg").size(14).flex_none().text_color(t.blocked ?? t.ansi1), title: p.title ?? "Are you sure?", onClose: done }))
      .child(div().id("confirm-detail").px(PAD).pb(PAD).max_h(384).overflow_y_scrollbar().text_color(t.muted)
        .children((p.rows ?? []).map((r) => r.head ? subHead(t, { name: r.head, indent: 0, color: t.muted }) : div().pb(12)
          .child(div().text_size(13).text_color(r.line ? t.foreground : t.muted).child(r.title))
          .children(r.line ? [div().text_size(12).font_family(settings().font_family ?? "JetBrains Mono").text_color(t.muted).child(r.line)] : [])
          .children(r.why ? [div().text_size(12).text_color(t.dim).child(r.why)] : [])))
        .child(p.detail ?? ""))
      .child(dialogFoot(t, { hint: [["↵"], `to ${(asks ? p.yes ?? "Confirm" : "Close").toLowerCase()}`], buttons: [
        dialogButton(t, this, { id: "confirm-no", label: asks ? "Cancel" : "Close", onClick: done }),
        ...(asks ? [dialogButton(t, this, { id: "confirm-yes", label: p.yes ?? "Confirm", kind: "danger", onClick: yes })] : []),
      ] }).mt_auto()));
  }
}

guard(Confirm, "kchg-actions");

export { Confirm as default };
