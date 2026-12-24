// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { FACE_SIZE } from './marks.js';
import { div, image } from 'gpui-kit';

const PX = "mods/kchg-icons/px";
const OWN = { yazi: `${PX}/yazi2.svg` };
const shellMark = (size) => image(`${PX}/terminal2.svg`).w(size).h(size);

function ownMark(prog, size) {
  const path = OWN[String(prog?.key ?? "").toLowerCase()] ?? OWN[String(prog?.name ?? "").toLowerCase()];
  return path ? image(path).w(size).h(size).flex_none() : null;
}

function appMark(p, size) {
  const c = String(p?.name ?? p?.key ?? "").replace(/[^A-Za-z0-9]/g, "").charAt(0).toUpperCase();
  return image(`${PX}/app1-${c || "QM"}.svg`).w(size).h(size).flex_none();
}
function sessionMark(p, size = FACE_SIZE.sm) {
  const px = size >= FACE_SIZE.md ? FACE_SIZE.md : FACE_SIZE.sm;
  if (!p || p.shell) return shellMark(px).flex_none();
  return ownMark(p, px) ?? appMark(p, px);
}
function programIcon(p, size, _color) {
  return p ? sessionMark(p, size) : null;
}

function programMark(t, app, program, { size = FACE_SIZE.sm, slot = size } = {}) {
  return div().flex_none().w(slot).h(slot).flex().items_center().justify_center().child(sessionMark(program ?? (app ? { name: app } : null), FACE_SIZE.sm));
}

export { appMark, ownMark, programIcon, programMark, sessionMark, shellMark };
