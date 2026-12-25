// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "machine-add" (Apache License 2.0), changed.
import { View, div, svg } from 'gpui-kit';
import { InputState, v_flex, h_flex } from 'gpui-base';
import { props, closeOverlay, run, theme } from 'herdr';
import { dialogButton, PAD, dialogFrame, dialogHead, dialogText, fieldLabel, textBox, dialogFoot } from './dialog.js';
import { stopsInit, stopsEnd, focusRoot } from './focus.js';
import { sectionHead, note, SECTION_GAP } from './heading.js';
import { fadeScroll } from './fade.js';
import { copyText } from './clipboard.js';
import { statusColor } from './marks.js';
import { readHosts, addedMachines, addMachine, macOf, shellArg, openMacSetting } from './ssh.js';
import { guard } from './drawguard.js';

const ROW_H = 40;
const ICON = "mods/kchg-icons/server.svg";

class MachineAdd extends View {
  init(_props, cx) {
    stopsInit(this, cx, "modal");
    this.hosts = null;
    this.added = [];
    this.state = {};
    this.pending = new Set();
    this.macs = {};
    this.opened = {};
    this.typed = "";
    this.input = InputState.new({ placeholder: "user@host" });
    this.input.on("change", (_e, cx) => { this.typed = this.input.value(); cx.notify(); });
    this.input.on("submit", (_e, cx) => this.add(this.typed, cx));
    this.input.focus();
    cx.timer.after(600, () => this.input.focus());
    cx.spawn(async (cx) => {
      this.hosts = await readHosts();
      await this.refresh();
      cx.notify();
    });
    cx.timer.every(3000, (cx) => {
      if (!this.pending.size || this.refreshing) return;
      this.refreshing = true;
      cx.spawn(async (cx) => { try { await this.refresh(); cx.notify(); } finally { this.refreshing = false; } });
    });
  }

  async refresh() {
    this.added = await addedMachines();
    for (const target of [...this.pending]) {
      if (!this.isAdded(target)) continue;
      this.pending.delete(target);
      delete this.state[target];
      if (this.typed.trim() === target) { this.input.set_value(""); this.typed = ""; }
      await this.checkMac(target);
    }
  }

  machineOf(target) { return this.added.find((m) => m.target === target || m.name === target || m.host === target); }
  isAdded(target) { return Boolean(this.machineOf(target)); }

  add(target, cx) {
    target = String(target ?? "").trim();
    if (!target || this.state[target] === "adding" || this.isAdded(target)) return;
    this.pending.delete(target);
    this.state[target] = "adding";
    cx.notify();
    cx.spawn(async (cx) => {
      const why = await addMachine(target);
      if (!why) {
        delete this.state[target];
        if (this.typed.trim() === target) { this.input.set_value(""); this.typed = ""; }
        await this.refresh();
        await this.checkMac(target);
      } else {
        if (why.ask) this.pending.add(target);
        this.state[target] = why;
        await this.refresh();
      }
      cx.notify();
    });
  }

  async checkMac(target) {
    const mac = await macOf(this.added.find((x) => x.target === target || x.name === target));
    if (mac) this.macs[target] = mac;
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

  message(t, target) {
    const st = this.state[target], command = `hc machine add ${shellArg(target)}`;
    return v_flex().gap(8).pb(8)
      .child(div().text_size(12).line_height("16px").text_color(statusColor(t, "blocked", t.ansi1)).child(st.message))
      .when(Boolean(st.ask), (el) => el.child(this.command(t, `ma-copy-${target}`, command)));
  }

  command(t, id, command) {
    return h_flex().gap(8).items_center()
      .child(div().flex_1().min_w(0).h(32).px(12).flex().items_center().rounded(8).border(1).border_color(t.border).bg(t.input)
        .child(div().min_w(0).truncate().text_size(12).text_color(t.foreground).child(command)))
      .child(dialogButton(t, this, { id, label: "Copy", onClick: () => copyText(command, { title: "Command copied" }) }));
  }

  callout(t, id, title, text, extra) {
    return v_flex().id(id).mb(8).p(12).gap(8).rounded(8).border(1).border_color(t.border).bg(t.raised ?? t.input)
      .child(div().font_weight(600).text_color(t.foreground).child(title))
      .child(div().text_size(12).line_height("16px").text_color(t.muted).child(text))
      .child(extra);
  }

  row(t, target, label, sub) {
    const st = this.state[target], machine = this.machineOf(target), done = Boolean(machine), mac = this.macs[target];
    const right = done
      ? h_flex().gap(4).items_center().text_size(12).text_color(statusColor(t, "done")).child(svg("mods/kchg-icons/check.svg").size(12)).child("Added")
      : st === "adding"
        ? h_flex().gap(6).items_center().text_size(12).text_color(t.muted).child(svg("mods/kchg-icons/spinner.svg").size(12).text_color(statusColor(t, "working", t.accent)).spin(900)).child("Connecting")
        : dialogButton(t, this, { id: `ma-add-${target}`, label: "Add", onClick: (_e, cx) => this.add(target, cx) });
    return v_flex().flex_none().px(PAD)
      .child(h_flex().id(`ma-row-${target}`).h(ROW_H).gap(8).items_center()
        .child(svg(ICON).size(14).flex_none().text_color(t.muted))
        .child(div().flex_none().text_color(t.foreground).child(label))
        .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(t.dim).child(sub ?? ""))
        .child(right))
      .when(Boolean(st) && st !== "adding", (el) => el.child(div().pl(22).child(this.message(t, target))))
      .when(Boolean(mac), (el) => el.child(this.callout(t, `ma-mac-${target}`, `${mac.name} is a Mac: allow its folders once`,
        "macOS asks on the Mac's own screen before an agent reads Desktop, Documents or Downloads, and waits until someone answers. Give herdr-core Full Disk Access there and it never asks again: in the list, press + and pick this file:",
        v_flex().gap(8).child(this.command(t, `ma-core-${target}`, mac.core))
          .child(h_flex().gap(8).items_center()
            .child(dialogButton(t, this, { id: `ma-open-${target}`, label: `Open the setting on ${mac.name}`, onClick: (_e, cx) => { openMacSetting(mac.name); this.opened[target] = true; cx.notify(); } }))
            .when(Boolean(this.opened[target]), (el) => el.child(div().text_size(12).text_color(t.dim).child("It's open on the Mac's screen.")))))))
      .when(machine?.keeps_running_after_logout === false, (el) => el.child(this.callout(t, `ma-logout-${machine.name}`, `Agents on ${machine.name} stop when you disconnect`,
        `The server ends your programs when your last login closes, for example when your laptop sleeps. Run this on ${machine.name} once:`,
        this.command(t, `ma-linger-${machine.name}`, `sudo loginctl enable-linger -- ${shellArg(machine.logout_linger_user ?? "<user>")}`))));
  }

  render() {
    const t = theme(), hosts = (this.hosts ?? []).filter((h) => !this.isAdded(h.alias));
    const typed = this.typed.trim();
    const list = v_flex().w_full().pb(8)
      .child(sectionHead(t, { id: "ma-ssh", name: "From your ssh config", open: null, px: PAD, count: this.hosts ? hosts.length : null }))
      .when(this.hosts === null, (el) => el.child(note(t, "Reading ~/.ssh/config…", { indent: PAD })))
      .when(this.hosts !== null && !hosts.length, (el) => el.child(note(t, (this.hosts ?? []).length ? "Every host there is added" : "Your ssh config lists no hosts", { indent: PAD })))
      .children(hosts.map((h) => this.row(t, h.alias, h.alias, [h.user, h.hostname].filter(Boolean).join("@") || (h.aliases.length ? `also ${h.aliases.join(", ")}` : ""))))
      .when(this.added.length > 0, (el) => el.child(div().h(SECTION_GAP))
        .child(sectionHead(t, { id: "ma-added", name: "Added", open: null, px: PAD, count: this.added.length }))
        .children(this.added.map((m) => this.row(t, m.target, m.name, m.target))));
    const card = dialogFrame(t, { id: "machine-card", onEscape: () => this.shut() }).h_full()
      .child(dialogHead(t, this, { mark: ICON, title: "Add a machine", onClose: () => this.shut() }))
      .child(dialogText(t, "A VPS, a Mac mini, a box at home: Herdr reaches it over ssh, and agents there keep running while your laptop sleeps."))
      .child(fadeScroll(this, "ma-list", list, t.popover))
      .child(v_flex().flex_none().px(PAD).pt(8).pb(PAD).gap(8)
        .child(fieldLabel(t, "Or type how ssh reaches it"))
        .child(h_flex().gap(8).items_center()
          .child(textBox(t, this.input, { id: "ma-box" }))
          .child(dialogButton(t, this, { id: "ma-add-typed", label: this.state[typed] === "adding" ? "Connecting…" : "Add", kind: "primary",
            enabled: Boolean(typed) && this.state[typed] !== "adding", onClick: (_e, cx) => this.add(this.typed, cx) })))
        .when(Boolean(typed && this.state[typed] && this.state[typed] !== "adding" && !(this.hosts ?? []).some((h) => h.alias === typed)),
          (el) => el.child(this.message(t, typed))))
      .child(dialogFoot(t, { hint: [["↵"], "to add"], buttons: [dialogButton(t, this, { id: "ma-done", label: "Done", onClick: () => this.shut() })] }));
    return focusRoot(this, v_flex().id("machine").size_full().child(card));
  }
}

guard(MachineAdd, "kchg-machine");

export { MachineAdd as default };
