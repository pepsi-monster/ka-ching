// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { setShared, shared, openOverlay, appHome } from 'herdr';
import * as fs from 'fs/promises';
import { fitWidth } from './dialog.js';

const FILE = () => `${appHome()}/data/kchg-chat/profile.json`;

const ownerName = () => shared("kchg-chat.owner")?.name || null;

async function loadProfile() {
  try {
    const name = JSON.parse(await fs.readFile(FILE(), "utf8"))?.name?.trim();
    if (name && ownerName() !== name) setShared("kchg-chat.owner", { name });
  } catch (_e) { }
}

function openProfile() {
  openOverlay({ mod: "kchg-chat-profile", kind: "dialog", frame: "none", width: fitWidth(400), height: 300 });
}

export { loadProfile, openProfile, ownerName };
