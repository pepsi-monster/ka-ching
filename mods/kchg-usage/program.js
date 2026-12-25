// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { image } from 'gpui-kit';
import { dotKind } from './facelogic.js';
import { MARK_FILES, DOT_FILES } from './programdots.js';

function programDot(app, size = 12) {
  const kind = dotKind(app), path = kind && (size >= 24 ? MARK_FILES : DOT_FILES)[kind];
  return path ? image(path).w(size).h(size).flex_none() : null;
}

export { programDot };
