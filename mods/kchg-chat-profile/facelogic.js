// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { fitTo } from './fit.js';

const PICKER = { width: 600, height: 456, narrowBelow: 584, narrowHeight: 656 };
function pickerLayout(win) {
  const width = fitTo(PICKER.width, win), narrow = width < PICKER.narrowBelow;
  return { width, height: narrow ? PICKER.narrowHeight : PICKER.height, narrow };
}
const kindAt = (kind, size) => (kind);
function facePathAt(path, kind, size) {
  const k = kindAt(kind);
  return path && k !== kind && /-v\d+-[0-9a-f]{6}\.svg$/.test(path) ? path.replace(`-${kind}-`, `-${k}-`) : path;
}

export { PICKER, facePathAt, kindAt, pickerLayout };
