// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { openOverlay, shared } from 'herdr';
import { fitWidth } from './dialog.js';

const KEYS_SIZE = { width: 560, height: 560 };

const keysOverlay = (back = null) => ({ mod: "kchg-keys", kind: "dialog", frame: "none", width: fitWidth(KEYS_SIZE.width), height: KEYS_SIZE.height, props: { back } });

function openKeys() {
  return openOverlay(keysOverlay(shared("keynav.focus") ?? null));
}

export { KEYS_SIZE, keysOverlay, openKeys };
