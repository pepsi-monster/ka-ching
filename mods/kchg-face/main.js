// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { FACE_SIZE } from './marks.js';
import { View, div, image } from 'gpui-kit';
import { h_flex, v_flex } from 'gpui-base';
import { dialogFrame, dialogHead, dialogBody, dialogError, dialogFoot, dialogButton } from './dialog.js';
import { iconButton } from './button.js';
import { stopsInit, focusRoot } from './focus.js';
import { step } from './list.js';
import { avatarTool, setFace, faceSince, face, faceHolder } from './faces.js';
import { kindAt, cycle, shapeName } from './facelogic.js';
import { checking, closeOverlay, props, theme } from 'herdr';
import { guard } from './drawguard.js';
import { HAS } from './has.js';

const PROGRAM = { claude: "Claude Code", codex: "Codex", agy: "Antigravity" };
const BIG = FACE_SIZE.preview;
const LABEL = { hair: "Hair", clothes: "Clothes", eyes: "Eyes", mouth: "Mouth", skin: "Skin", glasses: "Glasses", hat: "Hat", beard: "Beard", accessories: "Accessories" };
const ROW_H = 32;
const FAILED = { load: "Couldn't read the avatar parts.", draw: "Couldn't draw it. Try another part or Random.", save: "Couldn't save it.", clear: "Couldn't switch to a parts face." };
const opened = () => { const p = props() ?? {}; return p.key ? p : { ...p, key: "owner", name: p.name ?? "You" }; };
const isPortrait = (key) => HAS.avatarTool;

class Face extends View {
  init(_props, cx) {
    stopsInit(this, cx, "modal");
    this.handle = cx.focus_handle();
    this.handle.focus();
    cx.timer.after(16, (cx) => { this.handle.focus(); cx.notify(); });
    this.row = 0;
    this.parts = null;
    this.path = null;
    this.taken = null;
    this.error = null;
    this.saving = false;
    this.drawing = false;
    this.queued = null;
    this.pending = true;
    if (checking()) return;
    this.portrait = isPortrait(opened().key);
    this.loadParts(cx);
  }

  loadParts(cx) {
    const key = opened().key;
    cx.spawn(async (cx) => {
      try {
        const [cat, now] = await Promise.all([avatarTool("parts"), avatarTool("options", key)]);
        if (!Array.isArray(cat)) throw new Error(cat?.error ?? "no parts");
        this.cat = cat;
        if (now && !now.error) this.want(now, cx);
        else await this.runRandom(cx);
      } catch (e) {
        this.fail("load", e);
      }
      cx.notify();
    });
  }

  close() { closeOverlay(props()?.overlay); }

  fail(what, e) {
    console.warn(`kchg-face: ${what}: ${e?.message ?? e?.error ?? e}`);
    this.error = FAILED[what];
  }

  want(parts, cx) {
    this.parts = parts;
    this.pending = true;
    this.queued = parts;
    if (this.drawing) return;
    this.drawing = true;
    const p = opened();
    cx.spawn(async (cx) => {
      while (this.queued) {
        const next = this.queued;
        this.queued = null;
        try {
          const r = await avatarTool("preview", p.key, JSON.stringify(next), kindAt(p.kind ?? "face", BIG));
          if (!r || r.error) throw r ?? new Error("no answer");
          if (!this.queued) { this.path = r.path; this.taken = r.takenBy; this.error = null; this.pending = false; }
        } catch (e) {
          if (!this.queued) { this.fail("draw", e); this.pending = false; }
        }
        cx.notify();
      }
      this.drawing = false;
    });
  }

  async runRandom(cx) {
    const p = opened();
    const r = await avatarTool("random", p.key, kindAt(p.kind ?? "face", BIG));
    if (!r || r.error) throw r ?? new Error("no answer");
    this.queued = null;
    this.parts = r.parts;
    this.path = r.path;
    this.taken = r.takenBy;
    this.error = null;
    this.pending = false;
    cx.notify();
  }

  random(cx) {
    this.pending = true;
    cx.notify();
    cx.spawn(async (cx) => {
      try { await this.runRandom(cx); } catch (e) { this.fail("draw", e); this.pending = false; cx.notify(); }
    });
  }

  canSave() { return !this.portrait && Boolean(this.parts) && !this.taken && !this.pending && !this.error && !this.saving; }

  save(cx) {
    if (!this.canSave()) return;
    const key = opened().key, parts = this.parts;
    this.saving = true;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        const r = await setFace(key, parts);
        if (r?.takenBy) { this.taken = r.takenBy; this.saving = false; cx.notify(); return; }
        if (!r || r.error) throw r ?? new Error("no answer");
        this.close();
      } catch (e) {
        this.fail("save", e);
        this.saving = false;
        cx.notify();
      }
    });
  }

  change(i, d, colour, cx) {
    const part = this.cat?.[i];
    if (!part || !this.parts) return;
    let next;
    if (colour || !part.variants.length) {
      if (!part.colors.length || (part.optional && !this.parts[part.id])) return;
      next = { ...this.parts, [`${part.id}Color`]: cycle(part.colors, this.parts[`${part.id}Color`], d) };
    } else {
      next = { ...this.parts, [part.id]: cycle(part.optional ? [null, ...part.variants] : part.variants, this.parts[part.id] ?? null, d) };
    }
    this.row = i;
    this.error = null;
    this.want(next, cx);
    cx.notify();
  }

  onKey(e, cx) {
    const k = e.key, m = e.modifiers ?? {}, n = this.cat?.length ?? 0;
    if (this.portrait || !n) return;
    const to = step(e, this.row, n);
    if (to >= 0) { cx.stop_propagation(); this.row = to; cx.notify(); return; }
    if (m.platform || m.control || m.alt) return;
    if (k === "left" || k === "right") { cx.stop_propagation(); this.change(this.row, k === "left" ? -1 : 1, Boolean(m.shift), cx); }
    else if (k === "r" && !m.shift) { cx.stop_propagation(); this.random(cx); }
  }

  partRow(t, part, i, narrow) {
    const parts = this.parts ?? {}, v = parts[part.id] ?? null, c = parts[`${part.id}Color`];
    const shapes = part.variants.length > 0, off = part.optional && !v;
    const arrow = (id, icon, tip, d, colour) => iconButton(t, `${id}-${part.id}`, icon, tip, (_e, cx) => this.change(i, d, colour, cx));
    const swatch = (col) => div().size(16).flex_none().rounded(4).border(1).border_color(t.border).bg(col ?? t.hover);
    const value = shapes ? shapeName(v) : `Tone ${part.colors.indexOf(c) + 1}`;
    const count = shapes ? `${(part.optional ? [null, ...part.variants] : part.variants).indexOf(v) + (part.optional ? 0 : 1)}/${part.variants.length}` : `${part.colors.indexOf(c) + 1}/${part.colors.length}`;
    const colourBox = h_flex().w(64).flex_none().gap(4).items_center().justify_end()
      .when(shapes && part.colors.length > 0, (el) => el
        .when(off, (e) => e.child(div().size(18)).child(div().size(16)).child(div().size(18)))
        .when(!off, (e) => e
          .child(arrow("cprev", "mods/kchg-icons/chevron-left.svg", "Previous colour (⇧←)", -1, true))
          .child(swatch(c))
          .child(arrow("cnext", "mods/kchg-icons/chevron-right.svg", "Next colour (⇧→)", 1, true))))
      .when(!shapes, (el) => el.child(swatch(c)).child(div().size(18)));
    return h_flex().id(`row-${part.id}`).h(ROW_H).flex_none().pl(10).pr(4).gap(8).items_center().rounded(6).cursor_pointer()
      .when(this.row === i, (el) => el.bg(t.selected))
      .when(this.row !== i, (el) => el.hover((s) => s.bg(t.hover)))
      .on_mouse_down("left", (_e, cx) => { this.row = i; this.handle?.focus(); cx.notify(); })
      .child(div().w(92).flex_none().text_size(13).text_color(t.foreground).child(LABEL[part.id] ?? part.id))
      .child(h_flex().flex_1().min_w(0).gap(4).items_center()
        .child(arrow("prev", "mods/kchg-icons/chevron-left.svg", "Previous (←)", -1, false))
        .child(div().flex_1().min_w(0).truncate().text_center().text_size(13).text_color(off ? t.dim : t.foreground).child(value))
        .when(!narrow, (el) => el.child(div().w(40).flex_none().text_right().text_size(11).text_color(t.dim).child(count)))
        .child(arrow("next", "mods/kchg-icons/chevron-right.svg", "Next (→)", 1, false)))
      .child(colourBox);
  }

  render(_cx) {
    const t = theme(), p = opened(), narrow = Boolean(p.narrow);
    const at = faceSince(p.key), since = at ? new Date(at) : null;
    const when = since ? (since.toDateString() === new Date().toDateString() ? since.toTimeString().slice(0, 5) : `${since.getMonth() + 1}/${since.getDate()}`) : null;
    const shown = this.path ? image(this.path).size(BIG).flex_none() : face(p.key, p.kind ?? "face", BIG) ?? div().size(BIG).flex_none();
    const name = div().max_w_full().truncate().text_size(14).font_weight(600).text_color(t.foreground).child(p.name ?? "");
    const lines = [
      Boolean(PROGRAM[p.kind] || p.where) && div().max_w_full().truncate().text_size(12).text_color(t.muted).child([PROGRAM[p.kind], p.where].filter(Boolean).join(" · ")),
      Boolean(when) && div().text_size(11).text_color(t.dim).child(`This face since ${when}`),
    ].filter(Boolean);
    const rows = v_flex().flex_1().min_w(0).gap(2).children((this.cat ?? []).map((part, i) => this.partRow(t, part, i, narrow)));
    const main = narrow
      ? v_flex().gap(12)
        .child(h_flex().gap(12).items_center().child(shown).child(v_flex().flex_1().min_w(0).gap(4).child(name).children(lines)))
        .child(rows)
      : h_flex().gap(20).items_start()
        .child(v_flex().w(BIG).flex_none().gap(4).items_center().child(shown).child(name.mt(12)).children(lines))
        .child(rows);
    const message = this.error ?? (this.taken ? `Taken by ${faceHolder(this.taken)}: change hair, hair colour, clothes colour or skin` : null);
    const card = dialogFrame(t, { id: "card", onEscape: () => this.close(), onSubmit: (cx) => this.save(cx) }).h_full()
      .child(dialogHead(t, this, { mark: "mods/kchg-icons/smiley.svg", title: "Choose avatar", onClose: () => this.close() }))
      .child(dialogBody().id("body").flex_1().min_h(0).overflow_y_scroll().child(main))
      .when(Boolean(message), (el) => el.child(dialogError(t, message)))
      .child(dialogFoot(t, {
        hint: [["⌘", "↵"], "to save"],
        buttons: [
          dialogButton(t, this, { id: "random", label: "Random", onClick: (_e, cx) => this.random(cx) }),
          dialogButton(t, this, { id: "cancel", label: "Cancel", onClick: () => this.close() }),
          dialogButton(t, this, { id: "save", label: this.saving ? "Saving…" : "Save", kind: "primary", enabled: this.canSave(), onClick: (_e, cx) => this.save(cx) }),
        ] }));
    return focusRoot(this, v_flex().id("root").size_full().track_focus(this.handle).on_key_down((e, cx) => this.onKey(e, cx))
      .on_mouse_down("left", () => this.close()).child(card));
  }
}

guard(Face, "kchg-face");

export { Face as default };
