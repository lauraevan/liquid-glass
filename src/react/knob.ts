import {Spring} from '../core';

/**
 * Makes a knob stretch along its way the faster it goes, and settle with a small wobble. A second point trails behind it;
 * the distance between the two is the speed, already smoothed, and falls to nothing by itself once the knob rests.
 */
export function createStretch(el: () => HTMLElement | null) {
  let x = 0, started = false;
  const show = (behind: number) => {
    const s = Math.min(0.2, Math.abs(x - behind) / 190), k = el();
    if (k) k.style.scale = s < 0.002 ? '' : `${(1 + s).toFixed(4)} ${(1 - s * 0.62).toFixed(4)}`;
  };
  const tail = new Spring(0, show, 0.2, 0.62, 0.05);
  return {
    /** Where the knob is now, in px. */
    at(to: number, still = false) { x = to; if (!started || still) { started = true; tail.jump(to); } else tail.to(to); },
    stop: () => tail.stop(),
  };
}
