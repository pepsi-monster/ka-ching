// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
import { openOverlay, shared } from 'herdr';
import { fitWidth } from './dialog.js';

const MACHINE_SIZE = { width: 520, height: 520 };

const machineOverlay = (back = null) => ({ mod: "kchg-machine", kind: "dialog", frame: "none", width: fitWidth(MACHINE_SIZE.width),
  height: MACHINE_SIZE.height, props: { back } });

function openMachineAdd() {
  return openOverlay(machineOverlay(shared("keynav.focus") ?? null));
}

export { MACHINE_SIZE, machineOverlay, openMachineAdd };
