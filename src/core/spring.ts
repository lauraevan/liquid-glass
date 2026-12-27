/** A small interruptible spring, described the way SwiftUI does: response in seconds and damping ratio. `rest` is how close counts as arrived. */
export class Spring {
  value: number;
  target: number;
  velocity = 0;
  private raf = 0;
  private last = 0;

  constructor(initial: number, private onFrame: (value: number, velocity: number) => void, public response = 0.35, public damping = 0.8, private rest = 0.05) {
    this.value = this.target = initial;
  }

  to(target: number) {
    this.target = target;
    if (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) return this.jump(target);
    if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); }
  }

  jump(value: number) {
    this.stop();
    this.value = this.target = value;
    this.velocity = 0;
    this.onFrame(value, 0);
  }

  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }

  private tick = (now: number) => {
    let dt = Math.min(0.064, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    const w = (2 * Math.PI) / this.response;
    while (dt > 0) {
      const h = Math.min(dt, 0.004);
      this.velocity += (-w * w * (this.value - this.target) - 2 * this.damping * w * this.velocity) * h;
      this.value += this.velocity * h;
      dt -= h;
    }
    if (Math.abs(this.velocity) < this.rest * 10 && Math.abs(this.value - this.target) < this.rest) return this.jump(this.target);
    this.onFrame(this.value, this.velocity);
    this.raf = requestAnimationFrame(this.tick);
  };
}
