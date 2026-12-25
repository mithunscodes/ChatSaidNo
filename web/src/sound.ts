// Small sounds made on the spot: a pop for messages, a marker pen, a thud for a no, a chime for a yes.
let ctx: AudioContext | undefined;
export let on = true;
export const setSound = (v: boolean) => {
  on = v;
};
/** Words where there is room for them, a speaker on a phone. */
export const soundLabel = () =>
  `<span class="wide-only">Sound ${on ? 'on' : 'off'}</span><span class="slim-only" role="img" aria-label="Sound ${on ? 'on' : 'off'}">${on ? '🔊' : '🔇'}</span>`;
const now = () => {
  ctx ??= new AudioContext();
  return ctx;
};
/** Browsers stay silent until the first tap, so call this from one. */
export const wake = () => {
  if (on) now().resume();
};
function tone(from: number, to: number, long: number, loud: number, type: OscillatorType = 'sine', wait = 0): void {
  if (!on || !ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + wait,
    o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(loud, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + long);
}
export const pop = (mine = false) => tone(mine ? 520 : 380, mine ? 780 : 560, 0.09, 0.12);
export const tick = () => tone(900, 880, 0.04, 0.05, 'square');
export const slam = () => {
  tone(150, 38, 0.5, 0.6);
  tone(420, 60, 0.16, 0.25, 'sawtooth');
};
export const chime = () => {
  tone(523, 523, 0.3, 0.14, 'triangle');
  tone(659, 659, 0.3, 0.14, 'triangle', 0.09);
  tone(784, 784, 0.5, 0.14, 'triangle', 0.18);
};
/** A marker on paper: a short burst of noise for each stroke. */
export const squeak = (strokes: number, ms: number) => {
  if (!on || !ctx || ctx.state !== 'running') return;
  const long = (ms / 1000) * 0.8,
    noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * long), ctx.sampleRate),
    d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / d.length);
  for (let n = 0; n < strokes; n++) {
    const src = ctx.createBufferSource(),
      band = ctx.createBiquadFilter(),
      g = ctx.createGain();
    src.buffer = noise;
    band.type = 'bandpass';
    band.frequency.value = 1500 + (n % 3) * 500;
    band.Q.value = 2.5;
    g.gain.value = 0.5;
    src.connect(band).connect(g).connect(ctx.destination);
    src.start(ctx.currentTime + (n * ms) / 1000);
  }
};
