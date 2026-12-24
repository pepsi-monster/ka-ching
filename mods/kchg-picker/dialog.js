// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { shared } from 'herdr';
import { fitTo } from './fit.js';

const fitWidth = (px, margin = 16) => fitTo(px, shared("kchg-heading.win"), margin);

export { fitWidth };
