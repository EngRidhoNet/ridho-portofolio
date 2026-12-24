/**
 * Optional town soundscape, synthesised so there is nothing to download:
 * sea wash underneath, and sparse bell notes that slow down after dark.
 */
const NOTES = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];

export function startAmbience(getNight: () => number) {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, ctx.currentTime);
  master.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.5);
  master.connect(ctx.destination);

  const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.2;
  }
  const sea = ctx.createBufferSource();
  sea.buffer = buffer;
  sea.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;
  const wash = ctx.createGain();
  wash.gain.value = 0.05;
  const swell = ctx.createOscillator();
  swell.frequency.value = 0.11;
  const depth = ctx.createGain();
  depth.gain.value = 0.025;
  swell.connect(depth).connect(wash.gain);
  sea.connect(filter).connect(wash).connect(master);
  sea.start();
  swell.start();

  let timer = 0;
  const ring = () => {
    const night = getNight();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = NOTES[Math.floor(Math.random() * NOTES.length)] * (night > 0.5 ? 0.5 : 1);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.035, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
    osc.connect(gain).connect(master);
    osc.start(now);
    osc.stop(now + 2.7);
    timer = window.setTimeout(ring, 900 + night * 1200 + Math.random() * 1800);
  };
  ring();

  return () => {
    window.clearTimeout(timer);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    window.setTimeout(() => void ctx.close(), 700);
  };
}

/** Two-tone bus horn. */
export function playHorn() {
  try {
    const ctx = new AudioContext();
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0, now);
    [0, 0.22].forEach((t) => {
      gain.gain.linearRampToValueAtTime(0.05, now + t + 0.02);
      gain.gain.setValueAtTime(0.05, now + t + 0.13);
      gain.gain.linearRampToValueAtTime(0, now + t + 0.17);
    });
    [349.23, 440].forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.45);
    });
    window.setTimeout(() => void ctx.close(), 800);
  } catch {
    // No audio available: the bus still hops.
  }
}
