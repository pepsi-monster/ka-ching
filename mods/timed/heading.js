// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { div, svg } from 'gpui-kit';
import { h_flex } from 'gpui-base';

const HEAD_H = 26, SUB_H = 22;
const SECTION_GAP = 8;
const CHEV = (open) => `mods/kchg-icons/chevron-${open ? "down" : "right"}.svg`;

function foldChevron(t, open, { id, color } = {}) {
  const c = color ?? t.dim, glyph = (o) => svg(CHEV(o)).size(10).flex_none().text_color(c);
  const col = div().w(12).h(12).flex_none().relative().flex().items_center().justify_center();
  if (!id) return col.child(glyph(open));
  const way = (o, on) => div().id(`${id}-${o ? "down" : "right"}`).absolute().top(1).left(1).opacity(on ? 1 : 0).transition("opacity", 150).child(glyph(o));
  return col.child(way(true, open)).child(way(false, !open));
}

function sectionHead(t, o) {
  const name = String(o.name ?? "").toUpperCase();
  return h_flex().id(o.id).h(HEAD_H).flex_none().pl(o.pl ?? o.px ?? 10).pr(o.pr ?? o.px ?? 10).gap(o.gap ?? 6).items_center().when(Boolean(o.bg), (el) => el.bg(o.bg))
    .when(Boolean(o.onToggle), (el) => el.cursor_pointer().hover((s) => s.bg(t.hover)).on_click((_e, cx) => o.onToggle(cx)))
    .when(Boolean(o.onHover), (el) => el.on_hover(o.onHover))
    .when(Boolean(o.lead), (el) => el.child(o.lead))
    .when(Boolean(o.icon) && !o.lead, (el) => el.child(svg(o.icon).size(12).flex_none().mx(o.slot ? (o.slot - 12) / 2 : 0).text_color(o.iconColor ?? o.color ?? t.dim)))
    .child(div().min_w(0).truncate().text_size(11).font_weight(700).text_color(o.color ?? t.muted).child(name))
    .when(o.count !== undefined && o.count !== null && o.count !== "", (el) => el.child(div().flex_none().text_size(11).text_color(t.dim).child(String(o.count))))
    .when(Boolean(o.detail), (el) => el.child(div().min_w(0).truncate().text_size(11).text_color(o.detailColor ?? t.dim).child(o.detail)))
    .child(div().flex_1())
    .children(o.tail ?? [])
    .when(o.open !== null && o.open !== undefined, (el) => el.child(foldChevron(t, o.open, { id: o.id ? `${o.id}-chev` : undefined })));
}

function subHead(t, o) {
  return h_flex().h(SUB_H).flex_none().pl(o.indent ?? 12).pr(12).gap(6).items_center().children(o.lead ? [o.lead] : [])
    .child(div().min_w(0).truncate().text_size(11).font_weight(700).text_color(o.color ?? t.dim).child(o.name))
    .when(o.count !== undefined && o.count !== null && o.count !== "", (el) => el.child(div().flex_none().text_size(11).text_color(t.dim).child(String(o.count))));
}

const NOTE_H = 22;
function note(t, text, { indent = 14, h = NOTE_H, wrap = false } = {}) {
  const words = String(text ?? "").replace(/\.$/, "");
  return wrap
    ? div().flex_none().pl(indent).pr(12).py(4).text_size(12).line_height("16px").text_color(t.dim).child(words)
    : h_flex().h(h).flex_none().pl(indent).pr(12).items_center().text_size(12).text_color(t.dim).child(div().min_w(0).truncate().child(words));
}

export { HEAD_H, NOTE_H, SECTION_GAP, SUB_H, foldChevron, note, sectionHead, subHead };
