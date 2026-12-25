// Everything the pen has drawn that isn't an answer: the wallpaper, and everybody's face.
import { scribble } from './pen.ts';

type Face = { skin: string; hair: string[]; eyes: string[]; mouth: string[] };
const HEAD = 'M50 21C27 20 15 40 17 60C20 84 36 94 53 93C76 91 88 74 85 52C82 32 70 21 48 22',
  HAIR = {
    spikes: ['M17 48L14 26L29 33L33 9L47 25L58 5L65 25L83 14L82 34L93 37L84 53'],
    cap: ['M16 44C16 8 82 4 85 41C62 34 38 36 16 44', 'M84 41C96 41 101 47 99 52C90 47 76 47 62 47'],
    curls: ['M18 57C5 53 7 35 20 37C11 22 29 12 36 22C38 7 58 5 60 19C70 8 87 18 79 32C94 33 95 52 83 55'],
    bun: ['M20 47C26 25 74 22 82 45', 'M43 23C33 5 66 1 60 22'],
    fringe: ['M16 57C12 22 34 11 52 13C78 14 90 34 86 58C80 42 72 36 62 35C50 46 34 48 20 43'],
    tuft: ['M44 22C40 12 44 6 50 3', 'M52 21C52 12 58 7 64 7', 'M36 24C30 17 30 12 32 8'],
  },
  EYES = {
    wide: [
      'M35 49C28 50 28 62 36 61C43 60 42 49 35 49',
      'M64 48C57 49 57 61 65 60C72 59 71 48 64 48',
      'M36 55L36 56',
      'M65 54L65 55',
    ],
    bored: ['M27 54L44 55', 'M57 54L74 52', 'M37 57L37 60', 'M66 56L66 59'],
    happy: ['M28 58C31 48 41 48 43 57', 'M58 56C61 46 71 46 74 55'],
    dots: ['M36 53L36 58', 'M65 52L65 57'],
    squint: ['M29 50L42 56L30 61', 'M73 48L60 55L73 60'],
    crying: [
      'M28 52L43 56',
      'M58 56L73 51',
      'M34 62C28 74 30 80 35 80C40 80 41 74 36 63',
      'M67 60C62 72 64 78 69 78C74 77 74 71 69 61',
    ],
  },
  MOUTH = {
    grin: ['M33 69C42 72 60 71 70 66C68 86 38 89 33 69'],
    flat: ['M37 76L65 72'],
    tongue: ['M34 69C44 77 60 76 70 66', 'M48 75C46 89 61 89 60 73'],
    smile: ['M36 70C44 80 58 79 67 68'],
    oh: ['M50 68C41 69 42 82 52 81C60 80 59 67 50 68'],
    wobble: ['M35 80C39 71 45 73 48 77C52 82 57 73 60 73C64 73 66 76 67 79'],
  };
const FACES: Record<string, Face> = {
  Jay: { skin: '#ffb13d', hair: HAIR.spikes, eyes: EYES.wide, mouth: MOUTH.grin },
  Sam: { skin: '#59d3bd', hair: HAIR.cap, eyes: EYES.bored, mouth: MOUTH.flat },
  Noor: { skin: '#ff9ccf', hair: HAIR.curls, eyes: EYES.happy, mouth: MOUTH.tongue },
};
const SKINS = ['#ffd23f', '#59d3bd', '#ff9ccf', '#ffb13d', '#a9e34b', '#ff8a70', '#c4b5a5'];

/** Your name decides your face, so it is the same on everybody's screen. */
function faceOf(name: string): Face {
  const known = FACES[name.replace(' (pretend)', '')];
  if (known) return known;
  let n = 7;
  for (const c of name) n = (n * 31 + c.codePointAt(0)!) >>> 0;
  const pick = <T>(from: T[]): T => {
    const at = from[n % from.length];
    n = Math.floor(n / from.length) + 13;
    return at;
  };
  return {
    skin: pick(SKINS),
    hair: pick(Object.values(HAIR)),
    eyes: pick([EYES.wide, EYES.bored, EYES.happy, EYES.dots, EYES.squint]),
    mouth: pick([MOUTH.grin, MOUTH.flat, MOUTH.tongue, MOUTH.smile, MOUTH.oh]),
  };
}
const lines = (ds: string[]) => ds.map((d) => `<path d="${d}"/>`).join('');
/** Cut out like a sticker: a fat white edge first, then the drawing. */
const sticker = (skin: string, hair: string[], rest: string) =>
  `<svg class="face" viewBox="-6 -10 116 114" aria-hidden="true"><g class="edge">${lines([HEAD, ...hair])}</g><path d="${HEAD}" fill="${skin}"/>${lines(hair)}${rest}</svg>`;

export function face(name: string, sad = false): string {
  const f = faceOf(name);
  return sticker(f.skin, f.hair, lines([...(sad ? EYES.crying : f.eyes), ...(sad ? MOUTH.wobble : f.mouth)]));
}
const HAT = 'M27 40C8 36 6 12 28 12C34 -6 66 -8 73 9C94 9 94 34 77 38L75 50L29 51L27 40';
/** The same face, in a chef's hat, tossing an egg. */
export function cooking(name: string): string {
  const { skin } = faceOf(name),
    pan = 'M66 82C70 104 124 104 130 80C112 88 84 88 66 82',
    white = 'M70 80C64 70 78 60 90 65C100 56 124 60 122 72C128 82 116 86 100 85C86 87 74 87 70 80';
  return `<svg class="face chef" viewBox="-6 -10 166 114" aria-hidden="true"><g class="edge">${lines([HEAD, HAT, pan, 'M130 82L156 72'])}</g><path d="${HEAD}" fill="${skin}"/><path d="${HAT}" fill="#fff"/>${lines(['M30 42C44 38 60 37 75 40', ...EYES.happy, ...MOUTH.grin])}<g class="egg"><path d="${white}" fill="#fff" stroke-width="4.5"/><path d="M88 74C88 66 106 65 107 73C107 81 88 82 88 74" fill="#ffb800" stroke="none"/></g><path d="${pan}" fill="#0c1a26"/><path d="M130 82L156 72" stroke-width="9"/></svg>`;
}
/** Somebody. That's all anyone gets. */
export const nobody = () =>
  sticker('#fff', [], `<path class="over" d="${scribble(70, 40, 8.5, 9)}" transform="translate(15 34) rotate(-4)"/>`);

const WALL: [x: number, y: number, turn: number, ...strokes: string[]][] = [
  // sneaker
  [
    18,
    22,
    -8,
    'M4 40C4 24 8 12 14 8C20 18 30 18 36 10C48 28 66 34 88 38C98 42 98 54 92 58L10 58C4 56 4 48 4 40',
    'M6 48L94 48',
    'M42 18L34 26',
    'M52 25L44 33',
    'M62 30L55 38',
  ],
  // skull
  [
    152,
    14,
    6,
    'M12 46C2 14 26 2 42 4C64 6 76 24 66 48L60 50L60 66L22 66L22 50L12 46',
    'M28 30C20 32 22 42 30 40C36 38 34 28 28 30',
    'M52 30C44 32 46 42 54 40C60 38 58 28 52 30',
    'M34 56L34 66',
    'M46 56L46 66',
  ],
  // banknote with wings
  [
    268,
    30,
    -12,
    'M26 16L90 12L92 50L28 54L26 16',
    'M58 24C48 26 50 42 60 41C70 40 68 23 58 24',
    'M24 24C10 14 2 18 4 26C8 36 16 38 26 36',
    'M94 22C108 10 116 14 114 22C112 32 102 36 94 34',
  ],
  // crying face
  [
    410,
    18,
    8,
    'M40 4C16 4 4 24 6 42C8 64 26 74 42 72C64 70 76 54 74 36C72 16 58 4 38 5',
    'M20 32L34 36',
    'M48 36L62 30',
    'M24 42L22 62',
    'M58 40L60 60',
    'M32 60C36 50 48 50 52 58',
  ],
  // NO
  [30, 128, -10, 'M4 48L10 6L34 46L40 2', 'M66 6C48 8 48 46 66 46C86 44 88 6 64 5'],
  // shopping bag
  [140, 118, 5, 'M10 24L66 20L74 78L6 82L10 24', 'M24 36C22 2 52 0 54 34'],
  // question marks
  [
    252,
    128,
    -4,
    'M4 18C6 -2 38 0 34 22C32 34 20 34 20 48',
    'M20 62L20 64',
    'M52 26C54 10 78 12 74 30C72 38 64 40 64 50',
    'M64 62L64 64',
  ],
  // flame
  [
    366,
    122,
    6,
    'M30 4C34 24 58 32 54 58C50 82 10 84 6 58C4 44 14 38 16 26C22 30 24 36 24 42C34 34 34 18 30 4',
    'M30 76C20 70 22 58 32 52C40 60 40 70 32 76',
  ],
  // pizza
  [
    448,
    128,
    -14,
    'M4 12C24 0 52 0 70 10L38 78L4 12',
    'M10 20C28 10 48 10 64 19',
    'M30 28C24 32 30 40 36 34C38 28 34 26 30 28',
    'M44 42C38 46 42 54 48 48',
    'M34 52L36 56',
  ],
  // headphones
  [
    20,
    238,
    6,
    'M8 48C2 -8 78 -8 72 48',
    'M4 44C16 40 20 46 20 58C20 70 14 76 6 72C0 62 0 52 4 44',
    'M76 44C64 40 60 46 60 58C60 70 66 76 74 72C80 62 80 52 76 44',
  ],
  // heart
  [138, 250, -10, 'M34 60C6 40 -2 20 12 8C22 2 32 8 34 20C38 6 50 0 60 8C74 20 62 42 34 60'],
  // price tag
  [
    232,
    236,
    10,
    'M6 30L30 6L84 8L82 52L30 54L6 30',
    'M24 28C20 30 22 36 27 33C29 29 27 26 24 28',
    'M44 22L70 22',
    'M44 36L64 36',
  ],
  // crown
  [352, 244, -6, 'M8 56L2 14L24 32L40 4L56 32L78 12L72 56L8 56', 'M12 46L70 46'],
  // lightning
  [466, 236, 8, 'M34 2L6 44L28 42L16 80L54 32L32 34L34 2'],
  // game controller
  [
    16,
    348,
    -6,
    'M22 14C6 14 0 60 10 66C22 68 24 48 36 48L62 48C74 48 78 68 88 64C98 56 90 12 74 14L22 14',
    'M28 22L28 38',
    'M20 30L36 30',
    'M66 24L66 26',
    'M74 34L74 36',
  ],
  // eyes
  [
    142,
    348,
    6,
    'M22 4C2 4 2 50 22 50C40 48 40 4 20 4',
    'M62 4C42 4 42 50 62 50C80 48 80 4 60 4',
    'M26 28C22 30 24 38 29 35',
    'M66 28C62 30 64 38 69 35',
  ],
  // coffee
  [
    256,
    342,
    -5,
    'M10 24L16 74L52 74L58 24L10 24',
    'M4 16L62 14L60 24L8 25L4 16',
    'M58 34C76 32 74 58 54 56',
    'M24 44L44 43',
  ],
  // dress / t-shirt
  [360, 346, 7, 'M22 6L4 22L16 36L22 32L20 72L62 72L60 32L68 36L80 22L60 6C52 18 32 18 22 6'],
  // star
  [470, 350, 0, 'M32 2L40 24L64 24L46 38L54 62L32 48L12 62L18 38L2 24L24 24L32 2'],
];
/** One tile of wallpaper. It is used as a stencil, so the colour comes from the stylesheet. */
export const wallpaper = (): string => {
  const drawn = WALL.map(
    ([x, y, turn, ...ds], i) =>
      `<g transform="translate(${x} ${y + (i % 2 ? 16 : -8)}) rotate(${turn} 40 40)">${lines(ds)}</g>`,
  ).join('');
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="540" height="450" fill="none" stroke="#000" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${drawn}</svg>`)}")`;
};
