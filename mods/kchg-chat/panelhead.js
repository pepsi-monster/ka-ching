// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { svg, div } from 'gpui-kit';
import { h_flex } from 'gpui-base';
import { iconButton } from './button.js';
import { PANEL_SIZE } from './panel.js';

const INSET = (PANEL_SIZE.mark - PANEL_SIZE.icon) / 2;

function headTool(t, id, icon, tip, fn, color) {
  return iconButton(t, id, icon, tip, fn, { size: "sm", on: Boolean(color), color });
}

const TAB_KEYS = "KchgPanelTabs";
const TAB_NEXT = "kchg_panel_tab_next", TAB_PREV = "kchg_panel_tab_prev";
const REBIND_MS = 10 * 60 * 1000;

const stepTab = (ids, cur, back) => ids[(Math.max(0, ids.indexOf(cur)) + (back ? ids.length - 1 : 1)) % ids.length];

function tabKeysInit(cx, now = Date.now()) {
  if (now - (globalThis.kchgTabKeysAt ?? -REBIND_MS) < REBIND_MS) return false;
  try {
    cx.bind_keys([{ keystroke: "tab", action: TAB_NEXT, context: TAB_KEYS }, { keystroke: "shift-tab", action: TAB_PREV, context: TAB_KEYS }]);
  } catch (_e) {
    return false;
  }
  globalThis.kchgTabKeysAt = now;
  return true;
}

function tabKeys(el, go) {
  return el.key_context(TAB_KEYS)
    .on_action(TAB_NEXT, (_e, cx) => go(false, cx))
    .on_action(TAB_PREV, (_e, cx) => go(true, cx));
}

function panelHead(t, o) {
  const tint = o.kb ? t.accent : t.dim;
  return h_flex().h(32).flex_none().px(PANEL_SIZE.side).gap(PANEL_SIZE.markGap).items_center().border_t(1).when(Boolean(o.lineUnder), (el) => el.border_b(1)).border_color(t.border).text_color(tint)
    .when(Boolean(o.name), (el) => el.child(svg(o.icon).size(PANEL_SIZE.icon).flex_none().mx(INSET).text_color(tint))
      .child(div().flex_none().when(Boolean(o.nameTip), (d) => d.id(`${o.id}-name`).tooltip(o.nameTip)).child(o.name)))
    .child(div().flex_1().min_w(0))
    .child(h_flex().gap(2).children((o.tabs ?? []).map((x) => {
      const on = o.tab === x.id;
      return h_flex().id(`${o.id}-tab-${x.id}`).px(6).h(18).gap(4).items_center().rounded(4).cursor_pointer().text_size(11)
        .when(on, (el) => el.bg(t.raised)).text_color(on ? t.foreground : t.dim)
        .hover((st) => st.bg(t.hover))
        .on_click((_e, cx) => o.onTab(x.id, cx))
        .child(x.label ?? x.id)
        .when(Boolean(x.mark), (el) => el.child(x.mark))
        .when(Boolean(x.dot) && !x.mark, (el) => el.child(div().size(4).rounded_full().bg(t.accent)));
    })))
    .children(o.tools ?? [])
    .when(!o.live, (el) => el.child(div().id(`${o.id}-live`).flex_none().max_w(120).truncate().text_size(11).text_color(t.dim)
      .child((o.liveTip ?? "Connecting").toLowerCase().split(/[:(—-]/)[0].trim() || "offline").tooltip(o.liveTip ?? "Connecting")))
    .when(Boolean(o.onClose), (el) => el.child(headTool(t, `${o.id}-close`, o.closeIcon, "Close", o.onClose)));
}

function panelBar(t, id, icon, label, fn) {
  return h_flex().id(id).h(PANEL_SIZE.bar).flex_none().px(PANEL_SIZE.side).gap(PANEL_SIZE.markGap).items_center().border_t(1).border_color(t.border)
    .cursor_pointer().text_color(t.muted).hover((st) => st.bg(t.hover).text_color(t.foreground))
    .on_click(fn)
    .child(svg(icon).size(PANEL_SIZE.icon).flex_none().mx(INSET).text_color(t.accent))
    .child(label);
}

export { TAB_KEYS, TAB_NEXT, TAB_PREV, headTool, panelBar, panelHead, stepTab, tabKeys, tabKeysInit };
