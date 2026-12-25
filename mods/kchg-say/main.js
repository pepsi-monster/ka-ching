// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { FACE_SIZE } from './marks.js';
import { View, div } from 'gpui-kit';
import { TextareaState, Textarea, v_flex } from 'gpui-base';
import { dialogFrame, dialogHead, dialogBody, boxFrame, dialogError, dialogFoot, dialogButton } from './dialog.js';
import { stopsInit, focusRoot } from './focus.js';
import { face } from './faces.js';
import { sessionMark } from './program.js';
import { props, closeOverlay, exec, notify, theme, terminals } from 'herdr';
import { guardCall, changedWords } from './sessionguard.js';
import { guard } from './drawguard.js';
import { faceKind, faceKey } from './facelogic.js';

class Say extends View {
  init(_props, cx) {
    stopsInit(this, cx, "modal");
    this.msg = TextareaState.new({ placeholder: "What to tell it", rows: 5 });
    this.msg.on("change", (_e, cx) => cx.notify());
    this.msg.on("submit", (e, cx) => { if (e?.secondary) this.send(cx); });
    this.msg.focus();
    this.busy = false; this.error = "";
    this.look(cx);
  }

  where() {
    const address = String(props()?.terminal ?? "");
    return { address, machine: address.includes("/") ? address.split("/")[0] : null };
  }
  look(cx) {
    const { address, machine } = this.where();
    this.who = null;
    cx.spawn(async (cx) => {
      const r = await guardCall(exec, "who", { address }, { machine });
      if (r.outcome === "ok") this.who = { app: r.app ?? null, pid: r.pid, ...(r.sid ? { sid: r.sid } : {}) };
      else this.error = r.outcome === "unknown" ? "Couldn't reach that session." : "No agent is running there now.";
      cx.notify();
    });
  }

  close() { closeOverlay(props().overlay); }
  leave(cx) {
    if (!this.busy || this.leaving) return this.close();
    this.leaving = true; this.error = "Still sending. Close again to leave it: it may still go."; cx?.notify();
  }

  send(cx) {
    const p = props() ?? {}, text = this.msg.value().trim();
    if (!text || this.busy) return;
    if (!this.who) { this.look(cx); this.error = "Still looking for that session: send it again in a moment."; return cx.notify(); }
    this.busy = true; this.leaving = false; this.error = ""; cx.notify();
    cx.spawn(async (cx) => {
      const { address, machine } = this.where();
      const r = await guardCall(exec, "say", { address, who: this.who, text }, { machine });
      if (r.outcome === "sent") { notify({ title: "Sent", body: `To ${p.name}`, level: "success", timeout: 2500 }); return this.close(); }
      this.error = r.outcome === "unknown" ? "No answer: it may have gone. Look in its terminal before you send it again."
        : r.outcome === "held" ? "It waits on a prompt in its terminal: answer that first." : r.outcome === "changed" ? `${changedWords(r.why)}.` : r.why || "Couldn't send it.";
      if (r.outcome === "changed") this.look(cx);
      this.busy = false; cx.notify();
    });
  }

  render(_cx) {
    const t = theme(), p = props() ?? {};
    const k = terminals().find((x) => x.address === p.terminal);
    const mark = (k && face(faceKey.term(k.address), faceKind(k.status?.app, k.program), FACE_SIZE.sm)) ?? sessionMark(k?.program ?? null, FACE_SIZE.sm);
    const card = dialogFrame(t, { id: "card", onEscape: (cx) => this.leave(cx), onSubmit: (cx) => this.send(cx) }).h_full()
      .child(dialogHead(t, this, { mark, title: `Message ${p.name ?? p.terminal}`, onClose: (cx) => this.leave(cx) }))
      .child(dialogBody().flex_1().min_h(0)
        .child(boxFrame(t, div().flex_1().py(8)).child(Textarea.new(this.msg).h_full().text_size(13).text_color(t.foreground))))
      .when(Boolean(this.error), (el) => el.child(dialogError(t, this.error)))
      .child(dialogFoot(t, { hint: [["⌘", "↵"], "to send"], left: div().text_size(12).text_color(t.dim).child(p.terminal ?? ""), buttons: [
        dialogButton(t, this, { id: "cancel", label: "Cancel", onClick: (_e, cx) => this.leave(cx) }),
        dialogButton(t, this, { id: "send", label: this.busy ? "Sending…" : "Send", kind: "primary", enabled: Boolean(this.msg.value().trim()) && !this.busy, onClick: (_e, cx) => this.send(cx) })] }));
    return focusRoot(this, v_flex().id("root").size_full().on_mouse_down("left", (_e, cx) => this.leave(cx)).child(card));
  }
}

guard(Say, "kchg-say");

export { Say as default };
