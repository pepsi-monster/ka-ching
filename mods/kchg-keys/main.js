// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { View, div } from 'gpui-kit';
import { InputState, v_flex, h_flex } from 'gpui-base';
import { readTextFile, appHome, props, closeOverlay, run, theme } from 'herdr';
import { dialogFrame, dialogHead, PAD, textBox, dialogFoot } from './dialog.js';
import { stopsInit, stopsEnd, stop, focusRoot } from './focus.js';
import { note, SECTION_GAP, sectionHead } from './heading.js';
import { keycaps } from './keycap.js';
import { fadeScroll } from './fade.js';
import { currentKeys, filterKeys, capsOf } from './keylist.js';
import { copyText } from './clipboard.js';
import { guard } from './drawguard.js';

const ROW_H = 28;

class Keys extends View {
  init(_props, cx) {
    stopsInit(this, cx, "modal");
    this.groups = currentKeys();
    this.input = InputState.new({ placeholder: "Filter shortcuts" });
    this.input.on("change", (_e, cx) => { this.scrollTop = 0; cx.notify(); });
    this.input.focus();
    cx.timer.after(600, () => this.input.focus());
    cx.spawn(async (cx) => {
      const said = (await readTextFile(`${appHome()}/mods/kchg-keys/version.txt`).catch(() => null))?.trim() ?? "";
      if (/^\d+\.\d+$/.test(said)) { this.version = said; cx.notify(); }
    });
  }

  shut() {
    const id = props()?.overlay;
    if (id) closeOverlay(id); else run("overlay.close");
  }

  async close() {
    stopsEnd(this);
    const back = props()?.back;
    if (back) run(`kchg-heading.show:${back}`);
  }

  versionMark(t) {
    if (!this.version) return [];
    const name = `KA-CHING! ${this.version}`;
    return [stop(this, t, "keys-version", div().id("keys-version").flex_none().text_size(12).text_color(t.dim).cursor_pointer()
      .role("button").accessibility_label(`Copy ${name}`).hover((s) => s.text_color(t.muted)).tooltip("Copy").on_click(() => { copyText(name); }).child(name), 4)];
  }

  render() {
    const t = theme();
    const groups = filterKeys(this.groups, this.input.value());
    const row = (r) => h_flex().h(ROW_H).px(PAD).gap(12).items_center()
      .child(div().flex_1().min_w(0).truncate().text_size(13).text_color(t.foreground).child(r.label))
      .child(h_flex().flex_none().gap(8).children(r.keys.map((k) => keycaps(t, capsOf(k)))));
    const list = v_flex().w_full().pb(8)
      .when(!groups.length, (el) => el.child(note(t, "No shortcuts match", { indent: PAD })))
      .children(groups.map((g, i) => v_flex().when(i > 0, (el) => el.mt(SECTION_GAP))
        .child(sectionHead(t, { id: `keys-${g.name}`, name: g.name, open: null, px: PAD, count: g.rows.length }))
        .children(g.rows.map(row))));
    const card = dialogFrame(t, { id: "keys-card", onEscape: () => this.shut() }).h_full()
      .child(dialogHead(t, this, { mark: "mods/kchg-icons/keyboard.svg", title: "Keyboard shortcuts", onClose: () => this.shut() }))
      .child(div().flex_none().px(PAD).pb(8).child(textBox(t, this.input, { id: "keys-filter" })))
      .child(fadeScroll(this, "keys-list", list, t.popover, { bottom: false }))
      .child(dialogFoot(t, { hint: [["⌘", "/"], "to close"], buttons: this.versionMark(t) }));
    return focusRoot(this, v_flex().id("keys").size_full().child(card));
  }
}

guard(Keys, "kchg-keys");

export { Keys as default };
