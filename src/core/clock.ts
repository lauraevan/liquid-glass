type Step = (now: number) => void;
/** One frame loop for everything: first what moves, then the glass, which has to see where things ended up. */
let moving = new Set<Step>(), running = new Set<Step>(), glass = new Set<Step>(), raf = 0;
const call = (f: Step, now: number) => { try { f(now); } catch (e) { reportError(e); } };
const frame = (now: number) => {
  raf = 0;
  [running, moving] = [moving, new Set()];
  // A step may cancel another that is still to come.
  for (const f of running) { running.delete(f); call(f, now); }
  const draw = glass; glass = new Set();
  for (const f of draw) call(f, now);
};
const ask = () => { if (!raf) raf = requestAnimationFrame(frame); };
/** Runs once in the next frame, before glass is drawn. Returns a function that cancels it. */
export function nextFrame(f: Step) { moving.add(f); ask(); return () => { moving.delete(f); running.delete(f); }; }
export function drawFrame(f: Step) { glass.add(f); ask(); }
