// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "menu" (Apache License 2.0), changed.
import { shared } from 'herdr';
import { fitTo } from './fit.js';

const HEAD_H = 44;

const fitWidth = (px, margin = 16) => fitTo(px, shared("kchg-heading.win"), margin);

export { HEAD_H, fitWidth };
