// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { View, div } from 'gpui-kit';
import { h_flex } from 'gpui-base';
import { props, closeOverlay, run, theme, machines, shared } from 'herdr';
import { PAD } from './dialog.js';
import { smallButton } from './panel.js';
import { iconButton } from './button.js';
import { statusLight, FACE_SIZE } from './marks.js';
import { lists, face, agentFace } from './faces.js';
import { sessionMark } from './program.js';
import { peekFacts } from './peek.js';
import { awayOf } from './away.js';
import { tabNamer } from './rename.js';
import { PINGS } from './pingdata.js';
import { guard } from './drawguard.js';
import { faceKind, faceKey } from './facelogic.js';

class KchgPeek extends View {
  init() {}

  shut() {
    const id = props()?.overlay;
    if (id) closeOverlay(id); else run("overlay.close");
  }

  async close() {
    const back = props()?.back;
    if (back && !this.went) run(`kchg-heading.show:${back}`);
  }

  render() {
    const t = theme(), address = props()?.terminal;
    const ctx = lists();
    const f = peekFacts(address, { terminals: ctx.terminals, panes: ctx.panes, pings: shared(PINGS) ?? {} , away: awayOf(machines()) }, tabNamer());
    const S = FACE_SIZE.sm;
    const mine = face(faceKey.term(address), faceKind(f.app, f.program), S, ctx.faces) ?? sessionMark(f.program, S);
    const light = statusLight(f.status, 1);
    const from = f.parent ? (agentFace({ address: f.parent.address }, S, ctx) ?? sessionMark(ctx.terminals.find((k) => k.address === f.parent.address)?.program ?? null, S)) : null;
    return h_flex().id("peek-head").size_full().pl(PAD).pr(10).gap(8).items_center().border_b(1).border_color(t.border)
      .child(div().flex_none().child(mine))
      .child(div().min_w(0).truncate().text_size(14).font_weight(600).text_color(t.foreground).child(f.name))
      .when(Boolean(light), (el) => el.child(div().w(10).flex_none().flex().items_center().justify_center().child(light)))
      .when(Boolean(f.parent), (el) => el.child(h_flex().min_w(0).gap(6).items_center().text_size(12).text_color(t.dim)
        .child(div().flex_none().child("from"))
        .when(Boolean(from), (row) => row.child(div().flex_none().child(from)))
        .child(div().min_w(0).truncate().child(f.parent.name))))
      .child(div().flex_1())
      .child(smallButton(t, "peek-go", f.home ? "Go to" : "Keep as tab", () => {
        this.went = true;
        run(f.home ? "pane.focus" : "terminal.keep", { terminal: address });
        this.shut();
      }))
      .child(iconButton(t, "peek-close", "mods/kchg-icons/x.svg", "Close (⌘W)", () => this.shut(), { size: "md" }));
  }
}

guard(KchgPeek, "kchg-peek");

export { KchgPeek as default };
