// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { View, div } from 'gpui-kit';
import { InputState, h_flex, v_flex } from 'gpui-base';
import { theme, shared, setShared, appHome, closeOverlay, props } from 'herdr';
import * as fs from 'fs/promises';
import { dialogFrame, dialogHead, dialogBody, fieldLabel, textBox, dialogButton, dialogFoot } from './dialog.js';
import { stopsInit, focusRoot } from './focus.js';
import { ownerFace, chooseAvatar, OWNER_KEY } from './faces.js';
import { FACE_SIZE } from './marks.js';
import { guard } from './drawguard.js';

const FILE = () => `${appHome()}/data/kchg-chat/profile.json`;
const ownerName = () => shared("kchg-chat.owner")?.name || null;

class Profile extends View {
  init(_props, cx) { profileInit(this, cx); }
  render(_cx) { return profileRender(this); }
}

function profileInit(view, cx) {
  stopsInit(view, cx, "modal");
  view.name = InputState.new({ placeholder: "Your name" });
  view.name.set_value(ownerName() ?? "");
  view.name.on("change", (_e, cx) => cx.notify());
  view.name.on("submit", (_e, cx) => profileSave(view, cx));
  view.name.focus();
}

function close() { closeOverlay(props().overlay); }

function profileSave(view, cx) {
  const name = view.name.value().trim();
  setShared("kchg-chat.owner", name ? { name } : null);
  cx.spawn(async () => {
    try {
      await fs.mkdir(`${appHome()}/data/kchg-chat`, { recursive: true });
      await fs.writeFile(FILE(), JSON.stringify(name ? { name } : {}));
    } catch (_e) { }
    close();
  });
}

function profileRender(view) {
  const t = theme(), mine = ownerFace(FACE_SIZE.md);
  const slot = mine ? div().size(FACE_SIZE.md).flex_none().child(mine)
    : div().size(FACE_SIZE.md).flex_none().rounded(6).border(1).border_dashed().border_color(t.border);
  const card = dialogFrame(t, { id: "card", onEscape: () => close(), onSubmit: (cx) => profileSave(view, cx) }).h_full()
    .child(dialogHead(t, view, { mark: "mods/kchg-icons/smiley.svg", title: "Your profile", onClose: () => close() }))
    .child(dialogBody().flex_1().min_h(0).gap(8)
      .child(fieldLabel(t, "Name"))
      .child(textBox(t, view.name))
      .child(fieldLabel(t, "Avatar"))
      .child(h_flex().gap(12).items_center()
        .child(slot)
        .child(dialogButton(t, view, { id: "choose", label: "Choose…", onClick: () => chooseAvatar(OWNER_KEY) }))))
    .child(dialogFoot(t, { hint: [["⌘", "↵"], "to save"], buttons: [
      dialogButton(t, view, { id: "cancel", label: "Cancel", onClick: () => close() }),
      dialogButton(t, view, { id: "save", label: "Save", kind: "primary", onClick: (_e, cx) => profileSave(view, cx) })] }));
  return focusRoot(view, v_flex().id("root").size_full().on_mouse_down("left", () => close()).child(card));
}

guard(Profile, "kchg-chat-profile");

export { Profile as default };
