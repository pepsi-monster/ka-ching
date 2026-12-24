// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "menu" (Apache License 2.0), changed.
import { openOverlay, shared } from 'herdr';
import { HEAD_H } from './dialog.js';
import { CARD_RADIUS } from './card.js';

const PEEK_SIZE = { width: 0.8, height: 0.8 };

function peekLayout(address, back = null) {
  return {
    type: "column", background: "popover", border: { width: 1, color: "border" }, radius: CARD_RADIUS, shadow: "lg",
    children: [
      { type: "block", size: { px: HEAD_H }, content: { mod: "kchg-peek", props: { terminal: address, back } } },
      { type: "block", content: { terminal: address } },
    ],
  };
}

const peekOverlay = (address, back = null) => ({ kind: "dialog", frame: "none", width: PEEK_SIZE.width, height: PEEK_SIZE.height, layout: peekLayout(address, back) });

function openPeek(address) {
  if (!address) return null;
  return openOverlay(peekOverlay(address, shared("keynav.focus") ?? null));
}

export { PEEK_SIZE, openPeek, peekLayout, peekOverlay };
