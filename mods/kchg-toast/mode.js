// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
// Based on Herdr's own mod "toast" (Apache License 2.0), changed.
import { shared } from 'herdr';

const inPocket = () => (shared("kchg-heading.pocket") === true );

export { inPocket };
