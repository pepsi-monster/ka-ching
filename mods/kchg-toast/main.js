// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "toast" (Apache License 2.0), changed.
import { View, div, image } from 'gpui-kit';
import { h_flex, v_flex } from 'gpui-base';
import { props, shared, closeOverlay, terminals, theme, run, openOverlay, layout, settings, exec } from 'herdr';
import { inPocket } from './mode.js';
import { oneLine, widthFits, freeSlot, TOAST, toastPlace } from './place.js';
import { agentFace } from './faces.js';
import { statusLight, FACE_SIZE } from './marks.js';
import { iconButton } from './button.js';
import { smallButton } from './panel.js';
import { tellPlain } from './plain.js';
import { guard } from './drawguard.js';

function chatShown(n = layout()) {
  if (!n || n.hidden) return false;
  return n.content?.mod === "kchg-chat" || (n.children ?? []).some((c) => chatShown(c));
}

const LIFE = { ms: 6000, urgent: 10000 };
const lifeOf = (p) => p.timeout ?? (p.level === "error" ? LIFE.urgent : LIFE.ms);
const wordOf = (address) => { const k = terminals().find((x) => x.address === address); return (typeof k?.status === "string" ? k.status : k?.status?.state) ?? null; };

const DOT = { error: "blocked", warning: "working", success: "done", info: "accent" };

const zoomNow = () => Number(settings()?.zoom) || 1;
const windowNow = () => { const vp = globalThis.window?.viewport_size?.(); return vp?.width ? Math.round(vp.width / zoomNow()) : Number(shared("kchg-heading.win")) || 0; };

const SLOTS = [];

class Toast extends View {
  init(_props, cx) {
    const p = props() ?? {};
    const term = p.action?.args?.terminal, room = shared("kchg-chat.room") ;
    const tellMac = () => {
      if (p.moved) return;
      { tellPlain(exec, p); return; }
    };
    if (term && p.level !== "error" && room?.members?.includes(term) && room.watched !== false && chatShown()) { tellMac(); this.gone = true; closeOverlay(p.overlay); return; }
    const k = term && terminals().find((x) => x.address === term), seen = (shared("kchg-chat.seen") ?? {})[term] ;
    if (k && p.level !== "error" && seen !== undefined && seen >= (k.turn ?? 0)) { this.gone = true; closeOverlay(p.overlay); return; }
    tellMac();
    if (!p.moved && p.overlay && windowNow()) {
      this.gone = true;
      const place = (tries, cx) => {
        const win = windowNow(), pocket = inPocket();
        if (!widthFits(win, pocket) && tries < 10) return cx.timer.after(150, (cx) => place(tries + 1, cx));
        const now = Date.now(), key = `toast-${now}`, { i, live } = freeSlot(SLOTS, now);
        SLOTS.splice(0, SLOTS.length, ...live, { key, i, until: now + lifeOf(p) + 1000 });
        const { x, y, w } = toastPlace(win, i, pocket), z = zoomNow(), at = { x: Math.round(x * z), y: Math.round(y * z) };
        openOverlay({ mod: "kchg-toast", kind: "window", frame: "none", key, at, width: w, height: TOAST.h,
          props: { ...p, overlay: undefined, moved: key } });
        closeOverlay(p.overlay);
      };
      place(0, cx);
      return;
    }
    this.born = Date.now();
    this.asked = term ? wordOf(term) : null;
    cx.timer.after(lifeOf(p), () => this.dismiss(p));
  }

  async close() { }

  dismiss(p) {
    if (p.moved) { const at = SLOTS.findIndex((s) => s.key === p.moved); if (at >= 0) SLOTS.splice(at, 1); }
    closeOverlay(p.overlay);
  }

  render(cx) {
    if (this.gone) return div();
    const t = theme();
    const p = props() ?? {};
    const about = p.action?.args?.terminal;
    if (p.level === "error" && about && this.asked && wordOf(about) !== this.asked) {
      Promise.resolve().then(() => { if (!this.leaving) { this.leaving = true; this.dismiss(p); } });
    }
    const who = about ? agentFace({ address: about }, FACE_SIZE.sm) : null;
    const light = about ? statusLight(p.level === "error" ? "blocked" : "done", 1, this.born ?? Date.now()) : null;
    const login = /^([a-z0-9][a-z0-9_.-]{0,31}) needs login; run hc machine login \1$/.exec(p.body ?? "");
    const command = login ? `hc machine login ${login[1]}` : null;
    const card = h_flex()
      .id("toast")
      .size_full()
      .px(18)
      .gap(12)
      .items_center()
      .bg(t.popover)
      .when(Boolean(p.moved), (el) => el.on_mouse_down("left", (_e, cx) => cx.stop_propagation()))
      .cursor_pointer()
      .hover((s) => s.bg(t.hover))
      .on_click(() => {
        if (about && inPocket()) run(`kchg-heading.chat:${about}`);
        else if (p.action?.name) run(p.action.name, p.action.args ?? {});
        this.dismiss(p);
      })
      .child(who ?? (p.icon ? image(p.icon).w(16).h(16).flex_none() : div().size(8).rounded_full().flex_none().bg(t[DOT[p.level] ?? "accent"])))
      .child(
        v_flex()
          .flex_1()
          .overflow_hidden()
          .child(h_flex().min_w(0).gap(6).items_center()
            .child(div().min_w(0).truncate().font_semibold().text_size(13).text_color(t.foreground).child(login ? `${login[1]} needs a login: run` : oneLine(p.title)))
            .when(Boolean(light), (el) => el.child(light)))
          .when(!login && Boolean(oneLine(p.body)), (el) => el.child(div().min_w(0).truncate().text_size(12).text_color(t.muted).child(oneLine(p.body))))
          .when(Boolean(login), (el) => el.child(h_flex().gap(8).items_center()
            .child(div().flex_1().min_w(0).truncate().tooltip(command).text_size(12).text_color(t.muted).child(command))
            .child(smallButton(t, "toast-login-copy", this.copied ? "Copied" : "Copy",
              (_e, cx) => { cx.stop_propagation(); cx.write_to_clipboard(command); this.copied = true; cx.notify(); })))),
      )
      .child(iconButton(t, "toast-close", "mods/kchg-icons/x.svg", "Dismiss", (_e, cx) => { cx.stop_propagation(); this.dismiss(p); }, { size: "sm" }));
    return p.moved
      ? div().size_full().rounded(8).overflow_hidden().bg(t.background ?? t.surface).border_1().border_color(t.border).shadow_lg().child(card)
      : card;
  }
}

guard(Toast, "kchg-toast");

export { Toast as default };
