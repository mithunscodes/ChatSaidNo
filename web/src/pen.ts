// The marker pen. Everything drawn in the app goes through here, one stroke at a time, like scribbling on a screenshot.
type Drawing = { box: [number, number]; strokes: string[] };

const NO: Drawing = {
  box: [640, 400],
  strokes: [
    'M58 312C44 226 52 118 80 40C88 22 98 34 104 52C130 134 172 214 212 284C222 302 232 296 231 276C228 192 238 104 264 8',
    'M466 40C388 22 312 92 304 180C298 268 372 322 452 292C536 262 580 172 546 98C514 34 420 24 360 76C334 98 318 128 312 166',
    'M22 374C186 340 404 322 622 338',
    'M566 372C420 356 270 368 132 398',
  ],
};
const FINE: Drawing = {
  box: [760, 400],
  strokes: [
    'M66 312C58 220 66 128 88 36C82 42 74 48 66 46C124 32 180 26 236 36',
    'M62 180C108 162 154 158 204 168',
    'M282 304C274 220 282 130 300 46',
    'M352 308C344 220 352 126 376 40C384 26 392 38 398 54C424 134 458 212 494 280C504 296 512 290 512 272C510 190 518 104 542 14',
    'M728 34C684 32 640 36 598 52C582 130 578 212 590 292C636 304 688 298 740 278',
    'M584 176C626 160 668 158 712 168',
    'M52 380C256 344 504 334 742 356',
  ],
};

const svg = ({ box, strokes }: Drawing, kind: string, ms = 0) =>
  `<svg class="pen ${kind}" viewBox="0 0 ${box[0]} ${box[1]}" aria-hidden="true">${strokes
    .map((d, i) => `<path d="${d}" pathLength="1"${ms ? ` style="--at:${i * ms}ms;--for:${ms}ms"` : ''}/>`)
    .join('')}</svg>`;

/** The answer. `ms` is how long each stroke takes; leave it out for one that is already there. */
export const verdict = (yes: boolean, ms = 0) =>
  svg(yes ? FINE : NO, `${yes ? 'fine' : 'nope'}${ms ? ' drawing' : ''}`, ms);

/** Back and forth, the way you'd cross something out. No two come out the same. */
export function scribble(wide: number, tall: number, step: number, wobble: number): string {
  const off = (n: number) => (Math.random() - 0.5) * n;
  let d = `M2 ${(tall / 2 + off(wobble)).toFixed(1)}`;
  for (let x = step; x < wide; x += step)
    d += `L${(x + step / 2 + off(step / 2)).toFixed(1)} ${(2 + off(wobble)).toFixed(1)}L${(x + off(step / 2)).toFixed(1)} ${(tall - 2 + off(wobble)).toFixed(1)}`;
  return `${d}M${wide - 2} ${(tall * 0.35 + off(wobble)).toFixed(1)}Q${wide / 2} ${(tall * 0.6 + off(wobble)).toFixed(1)} 2 ${(tall * 0.5 + off(wobble)).toFixed(1)}`;
}
/** A name nobody gets to read. */
export function scratchedOut(): string {
  const wide = Math.round(74 + Math.random() * 34);
  return svg({ box: [wide + 6, 26], strokes: [scribble(wide, 25, 5.5, 5)] }, 'scratch');
}
/** Only the letters the buttons need. Anything else is set in plain type instead. */
const LETTERS: Record<string, [wide: number, ...strokes: string[]]> = {
  A: [84, 'M6 96C18 64 32 32 44 4C56 34 66 66 76 94', 'M20 64C36 58 52 56 66 58'],
  C: [84, 'M74 18C52 -4 12 14 10 50C8 92 52 104 78 80'],
  E: [74, 'M64 8C44 4 28 6 12 12C8 40 8 66 14 92C32 96 50 94 68 88', 'M12 52C28 46 44 46 58 48'],
  H: [82, 'M12 6C8 36 8 66 12 96', 'M70 2C66 34 66 64 70 94', 'M12 54C30 48 52 46 68 48'],
  K: [82, 'M14 4C8 36 8 66 12 96', 'M72 6C54 26 36 42 16 54C36 64 56 78 76 94'],
  L: [66, 'M14 4C8 36 8 66 12 92C32 94 48 92 60 86'],
  M: [98, 'M8 96C8 64 12 34 20 8C28 30 36 48 46 62C56 46 66 28 76 4C82 34 86 64 88 94'],
  N: [92, 'M10 96C6 66 10 34 18 8C32 40 52 70 70 90C70 62 74 32 82 4'],
  O: [92, 'M52 6C22 2 6 28 8 54C10 86 36 100 58 92C86 82 92 44 78 20C68 4 46 2 32 14'],
  T: [80, 'M4 14C28 6 52 4 76 8', 'M41 10C37 38 37 68 41 96'],
};
const line = (text: string): { wide: number; drawn: string } => {
  let x = 0,
    drawn = '';
  [...text].forEach((c, i) => {
    if (c === ' ') return void (x += 34);
    const [wide, ...ds] = LETTERS[c];
    const tilt = `translate(${x} ${[0, 5, -3, 3][i % 4]}) rotate(${[-2, 2, -1, 3][i % 4]} 40 50)`;
    drawn += `<g transform="${tilt}">${ds.map((d) => `<path d="${d}"/>`).join('')}</g>`;
    x += wide + 13;
  });
  return { wide: x - 13, drawn };
};
/** Written by hand: the last word big, whatever comes before it small and on top. */
export function lettering(label: string): string {
  const text = label.toUpperCase();
  if ([...text].some((c) => c !== ' ' && !LETTERS[c])) return `<span>${label}</span>`;
  const words = text.split(' '),
    big = line(words.pop()!),
    small = words.length ? line(words.join(' ')) : undefined,
    shrink = small ? Math.min(0.56, big.wide / small.wide) : 0,
    down = small ? 100 * shrink + 20 : 0;
  return `<svg class="letters" viewBox="-8 -8 ${big.wide + 16} ${down + 116}" aria-hidden="true">${small ? `<g transform="scale(${shrink.toFixed(3)})" stroke-width="24">${small.drawn}</g>` : ''}<g transform="translate(0 ${down.toFixed()})" stroke-width="18">${big.drawn}</g></svg>`;
}
/** A patch of colour, filled in with the side of the marker. */
export const patch = () => {
  const off = (n: number) => (Math.random() - 0.5) * n;
  let d = 'M12 20';
  for (let x = 16; x < 292; x += 13)
    d += `L${(x + 9 + off(3)).toFixed(1)} ${(13 + off(7)).toFixed(1)}L${(x + off(3)).toFixed(1)} ${(87 + off(7)).toFixed(1)}`;
  return `<svg class="patch" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" pathLength="1"/></svg>`;
};

/** What a friend draws on your screenshot when they have a point to make. */
export const pointed = svg(
  {
    box: [200, 60],
    strokes: [
      'M108 8C70 -4 14 2 6 26C0 50 52 60 86 54C122 48 134 22 106 10C90 4 72 4 58 8',
      'M148 20C152 4 176 8 172 24C170 34 161 34 161 42',
      'M160 54L160 55',
      'M186 16C190 2 212 6 208 22C206 32 198 32 198 40',
      'M197 52L197 53',
    ],
  },
  'pointed drawing',
  190,
);

export const logo = `<span class="mark">chat said ${svg({ ...NO, strokes: NO.strokes.slice(0, 2) }, 'nope')}</span>`;
