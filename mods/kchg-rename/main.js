// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { View, div } from 'gpui-kit';
import { InputState, v_flex } from 'gpui-base';
import { props, nextCommand, closeOverlay, run, theme } from 'herdr';
import { dialogFrame, dialogHead, dialogBody, textBox, dialogFoot, dialogButton } from './dialog.js';
import { stopsInit, stopsEnd, focusRoot } from './focus.js';
import { guard } from './drawguard.js';

class Rename extends View {
  init(_props, cx) {
    stopsInit(this, cx, "modal");
    const p = props() ?? {}, value = p.value ?? "";
    this.input = InputState.new({ value, placeholder: p.placeholder ?? "Name" });
    if (value) this.input.set_selected_range({ start: 0, end: value.length });
    this.input.on("submit", () => this.save());
    this.input.focus();
    cx.timer.after(600, () => { if (!this.saved) this.input.focus(); });
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c === "save") this.save();
      }
    });
  }

  shut() {
    const id = props()?.overlay;
    if (id) closeOverlay(id); else run("overlay.close");
  }

  save() {
    const p = props() ?? {};
    if (this.saved || !p.command) return;
    this.saved = true;
    this.shut();
    run(p.command, { id: p.id, name: this.input.value().trim() });
  }

  async close() {
    stopsEnd(this);
    const back = props()?.back;
    if (back) run(`kchg-heading.show:${back}`);
  }

  render() {
    const t = theme(), p = props() ?? {};
    const card = dialogFrame(t, { id: "rename-card", onEscape: () => this.shut(), onSubmit: () => this.save() })
      .child(dialogHead(t, this, { mark: "mods/kchg-icons/note-pencil.svg", title: p.title ?? "Rename", onClose: () => this.shut() }))
      .child(dialogBody()
        .child(textBox(t, this.input, { id: "rename-box" }))
        .when(Boolean(p.hint), (el) => el.child(div().text_size(12).line_height("16px").text_color(t.dim).child(p.hint))))
      .child(dialogFoot(t, { hint: [["↵"], "to save"], buttons: [
        dialogButton(t, this, { id: "rename-cancel", label: "Cancel", onClick: () => this.shut() }),
        dialogButton(t, this, { id: "rename-save", label: "Save", kind: "primary", onClick: () => this.save() }),
      ] }));
    return focusRoot(this, v_flex().id("rename").size_full().child(card));
  }
}

guard(Rename, "kchg-rename");

export { Rename as default };
