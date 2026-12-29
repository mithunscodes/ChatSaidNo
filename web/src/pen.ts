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
/** The handwriting: how wide each letter is, then the strokes. Anything missing is set in plain type instead. */
const LETTERS: Record<string, [wide: number, ...strokes: string[]]> = {
  A: [84, 'M6 96C18 64 32 32 44 4C56 34 66 66 76 94', 'M20 64C36 58 52 56 66 58'],
  B: [76, 'M14 6C10 36 10 66 14 94', 'M12 8C44 -2 66 12 56 32C50 44 32 48 16 48C46 44 72 52 66 74C60 94 34 98 14 92'],
  C: [84, 'M74 18C52 -4 12 14 10 50C8 92 52 104 78 80'],
  D: [84, 'M14 6C10 36 10 66 14 94', 'M10 8C50 0 78 20 76 50C74 82 44 98 12 92'],
  E: [74, 'M64 8C44 4 28 6 12 12C8 40 8 66 14 92C32 96 50 94 68 88', 'M12 52C28 46 44 46 58 48'],
  F: [68, 'M64 8C44 4 28 6 12 12C8 40 8 68 12 96', 'M12 50C28 44 42 44 56 47'],
  G: [88, 'M74 20C54 -6 12 12 10 50C8 92 54 106 76 82C78 74 78 66 77 56C68 54 58 55 48 57'],
  H: [82, 'M12 6C8 36 8 66 12 96', 'M70 2C66 34 66 64 70 94', 'M12 54C30 48 52 46 68 48'],
  I: [24, 'M12 4C9 36 9 66 12 96'],
  J: [62, 'M50 6C52 36 54 62 48 78C40 100 14 98 8 76'],
  K: [82, 'M14 4C8 36 8 66 12 96', 'M72 6C54 26 36 42 16 54C36 64 56 78 76 94'],
  L: [66, 'M14 4C8 36 8 66 12 92C32 94 48 92 60 86'],
  M: [98, 'M8 96C8 64 12 34 20 8C28 30 36 48 46 62C56 46 66 28 76 4C82 34 86 64 88 94'],
  N: [92, 'M10 96C6 66 10 34 18 8C32 40 52 70 70 90C70 62 74 32 82 4'],
  O: [92, 'M52 6C22 2 6 28 8 54C10 86 36 100 58 92C86 82 92 44 78 20C68 4 46 2 32 14'],
  P: [70, 'M14 6C10 36 10 66 14 96', 'M12 8C46 -2 68 12 62 34C56 52 34 56 14 54'],
  Q: [94, 'M52 6C22 2 6 28 8 54C10 86 36 100 58 92C86 82 92 44 78 20C68 4 46 2 32 14', 'M56 70C66 78 76 88 88 98'],
  R: [78, 'M14 6C10 36 10 66 14 96', 'M12 8C46 -2 66 12 58 32C52 46 32 50 16 50C36 62 54 78 70 94'],
  S: [68, 'M58 16C42 -4 8 6 12 28C16 48 60 44 58 70C56 98 18 102 6 80'],
  T: [80, 'M4 14C28 6 52 4 76 8', 'M41 10C37 38 37 68 41 96'],
  U: [82, 'M12 6C6 40 8 94 40 94C72 94 74 46 70 4'],
  V: [78, 'M6 6C16 38 28 68 40 94C50 64 62 34 72 4'],
  W: [106, 'M6 8C12 40 20 70 30 92C38 68 46 46 54 28C62 50 70 72 80 92C88 64 94 34 100 4'],
  X: [76, 'M8 8C28 36 50 66 70 94', 'M68 6C48 34 28 64 8 96'],
  Y: [76, 'M6 6C16 24 26 40 38 50', 'M70 4C58 34 46 66 32 96'],
  Z: [76, 'M8 10C28 6 48 6 68 8C48 36 26 64 8 90C30 94 50 92 72 88'],
  0: [80, 'M42 6C14 4 6 34 8 56C10 84 28 98 46 92C70 84 74 48 66 26C60 10 48 4 34 8'],
  1: [38, 'M6 24C14 18 20 12 24 4C21 36 21 66 24 96'],
  2: [70, 'M10 26C14 -2 62 0 58 32C54 56 26 72 8 92C28 88 48 88 66 92'],
  3: [68, 'M10 14C30 -4 62 8 54 30C50 44 36 48 24 48C50 46 66 62 58 78C48 98 18 98 6 82'],
  4: [78, 'M48 4C38 26 22 48 6 66C26 64 48 62 72 62', 'M53 34C50 56 50 76 53 96'],
  5: [70, 'M60 6C44 8 30 8 16 8C14 22 12 34 12 46C30 34 62 38 60 66C58 96 20 100 6 82'],
  6: [72, 'M56 6C28 18 8 44 10 68C12 96 56 100 60 72C62 46 24 44 12 66'],
  7: [68, 'M6 10C26 8 44 8 62 8C46 36 32 66 24 96'],
  8: [72, 'M56 20C46 -2 10 4 14 28C18 48 60 46 60 72C60 98 10 100 10 74C10 52 52 44 56 20'],
  9: [70, 'M58 30C52 2 10 4 10 32C10 56 48 56 58 32C60 56 54 78 40 96'],
  ',': [22, 'M12 84C14 94 10 104 4 112'],
  '.': [20, 'M10 92L11 93'],
  '…': [80, 'M10 92L11 93', 'M38 92L39 93', 'M66 92L67 93'],
  '?': [60, 'M6 22C10 -4 56 -2 52 28C48 48 28 48 28 68', 'M28 92L29 93'],
  '!': [22, 'M11 4C9 30 9 50 11 66', 'M11 92L12 93'],
  '’': [18, 'M10 2C12 12 10 20 6 26'],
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
/** A label in the same handwriting, one word at a time so it can wrap like any other text. */
export function handwritten(label: string): string {
  const text = label.toUpperCase();
  if ([...text].some((c) => c !== ' ' && !LETTERS[c])) return `<span>${label}</span>`;
  const words = text.split(' ').map((w) => {
    const { wide, drawn } = line(w);
    return `<svg viewBox="-9 -9 ${wide + 18} 122" aria-hidden="true">${drawn}</svg>`;
  });
  return `<span class="hand">${words.join('')}</span><span class="sr">${label}</span>`;
}
/** The same handwriting, written out in front of you. A word with a * before it gets the loud colour. */
export function written(label: string, ms = 55, from = 0): string {
  let n = 0;
  const words = label.split(' ').map((w) => {
    const { wide, drawn } = line(w.replace('*', '').toUpperCase());
    return `<svg${w[0] === '*' ? ' class="loud"' : ''} viewBox="-9 -9 ${wide + 18} 122">${drawn.replace(
      /<path/g,
      () => `<path pathLength="1" style="--at:${from + n++ * ms}ms;--for:${ms * 2.4}ms"`,
    )}</svg>`;
  });
  return `<span class="hand drawing" aria-hidden="true">${words.join('')}</span><span class="sr">${label.replaceAll('*', '')}</span>`;
}
/** The marker goes back and forth over the whole screen. */
export function wipe(): string {
  let d = 'M-14 2';
  for (let y = 2, x = 114; y <= 106; y += 13, x = 100 - x) d += `L${x} ${y + 5 + Math.random() * 4}`;
  return `<svg class="wipe" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" pathLength="1"/></svg>`;
}
/** Once round the edge, not quite meeting where it started. */
export const outline = () => {
  const o = (n: number) => (n + (Math.random() - 0.5) * 5).toFixed(1);
  return `<svg class="outline" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><path d="M14 ${o(9)}C100 ${o(4)} 210 ${o(5)} 290 ${o(10)}C298 ${o(38)} 297 ${o(66)} 291 ${o(91)}C200 ${o(97)} 100 ${o(96)} 9 ${o(91)}C3 ${o(64)} 3 ${o(36)} 10 ${o(4)}"/></svg>`;
};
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
