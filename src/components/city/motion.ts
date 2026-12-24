import { turn } from './layout';

/**
 * Follows a target the way something with mass does: speed builds up and bleeds off,
 * it never jumps. Critically damped, so it doesn't overshoot, and stable at any frame rate.
 */
export class Glide {
  value: number;
  velocity = 0;

  constructor(value = 0) {
    this.value = value;
  }

  set(value: number) {
    this.value = value;
    this.velocity = 0;
  }

  /** `time` is roughly how long the move takes to settle; `max` caps the speed. */
  to(target: number, time: number, dt: number, max = Infinity) {
    return this.step(this.value - target, time, dt, max);
  }

  /** Same, along the shorter way round. */
  toAngle(target: number, time: number, dt: number, max = Infinity) {
    return this.step(-turn(target - this.value), time, dt, max);
  }

  private step(gap: number, time: number, dt: number, max: number) {
    if (dt <= 0) return this.value;
    const omega = 2 / time;
    const x = omega * dt;
    const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const limit = max * time;
    const change = Math.min(Math.max(gap, -limit), limit);
    const goal = this.value - change;
    const temp = (this.velocity + omega * change) * dt;
    this.velocity = (this.velocity - omega * temp) * decay;
    this.value = goal + (change + temp) * decay;
    return this.value;
  }
}

/** A spring that is allowed to wobble: suspension, trophies, anything with bounce. */
export class Spring {
  value: number;
  velocity = 0;

  constructor(value = 0) {
    this.value = value;
  }

  /** `stiffness` sets the tempo; `damping` 1 is dead beat, lower wobbles. */
  to(target: number, stiffness: number, damping: number, dt: number) {
    const steps = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / steps;
    const c = 2 * Math.sqrt(stiffness) * damping;
    for (let i = 0; i < steps; i++) {
      this.velocity += ((target - this.value) * stiffness - this.velocity * c) * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }
}

/** Jumping for joy: real arcs that get lower each time, with a squash on every landing. */
export function hops(time: number, height: number, count = 3, first = 0.56): { y: number; squash: number } {
  let t = time;
  let h = height;
  let length = first;
  if (t <= -0.12) return { y: 0, squash: 0 };
  // Crouch before the first jump.
  if (t <= 0) return { y: 0, squash: Math.sin(((t + 0.12) / 0.12) * Math.PI) * 0.7 };
  for (let i = 0; i < count; i++) {
    if (t < length) {
      const p = t / length;
      const edge = Math.max(0, 1 - Math.min(p, 1 - p) * 7);
      return { y: 4 * p * (1 - p) * h, squash: (edge - 0.35 * (1 - edge)) * (h / height) };
    }
    t -= length;
    h *= 0.5;
    length *= Math.SQRT1_2;
  }
  return { y: 0, squash: Math.max(0, 1 - t * 8) * 0.3 };
}
