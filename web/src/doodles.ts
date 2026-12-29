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
/** You, saying it wasn't you. */
export function innocent(name: string): string {
  const f = faceOf(name);
  return sticker(
    f.skin,
    [...f.hair, 'M28 -8C32 -19 70 -20 74 -9C70 1 34 2 28 -8'],
    lines([...EYES.happy, ...MOUTH.smile]),
  );
}
/** You, saying it was. */
export function guilty(name: string): string {
  const f = faceOf(name),
    horns = ['M25 30C12 22 8 8 14 -6C22 4 34 10 42 20', 'M76 29C89 21 93 7 87 -7C79 3 67 9 59 19'];
  return sticker(
    f.skin,
    horns,
    `${horns.map((d) => `<path d="${d}" fill="#e2230e"/>`).join('')}${lines(['M26 46L44 54', 'M75 44L58 53', 'M36 58L36 61', 'M66 57L66 60', ...MOUTH.grin])}`,
  );
}
/** A completely real friend. */
export const disguised = () =>
  sticker(
    '#a9e34b',
    HAIR.fringe,
    `${lines(['M24 52C24 39 46 39 46 52C46 66 24 66 24 52', 'M56 52C56 39 78 39 78 52C78 66 56 66 56 52', 'M46 50L56 50', 'M49 56C41 71 62 71 54 56'])}<path d="M51 75C40 67 29 73 24 83C37 86 48 84 51 78C55 84 66 85 78 81C73 72 62 67 51 75" fill="#0c1a26"/>`,
  );

/** Each thing Jay wants: the outline, then [shape, colour], then the lines on top. */
const CUP = 'M5 32C6 24 26 24 28 32L28 54C26 62 7 62 5 54Z',
  CUP2 = 'M95 32C94 24 74 24 72 32L72 54C74 62 93 62 95 54Z',
  BAND = 'M12 38C6 -14 94 -14 88 38L78 38C82 2 18 2 22 38Z',
  SHOE = 'M4 40C4 24 8 12 14 8C20 18 30 18 36 10C48 28 66 34 88 38C98 42 98 54 92 58L10 58C4 56 4 48 4 40',
  PLAYER = 'M5 20C5 11 10 8 18 8L82 8C90 8 95 11 95 20L95 50C95 58 90 61 82 61L18 61C10 61 5 58 5 50Z',
  GOOSE =
    'M4 30C14 36 22 36 30 33C42 28 54 33 60 38C64 31 58 22 62 14C66 4 86 4 88 15C90 24 78 27 78 37C78 52 66 59 46 59C22 59 8 49 4 30Z',
  SHADE = 'M60 6L66 -10L86 -10L93 6Z',
  BEAK = 'M86 11L102 16L86 21Z',
  TICKET = 'M4 10L96 10L96 28C89 30 89 43 96 45L96 61L4 61L4 45C11 43 11 30 4 28Z',
  JACKET = 'M24 5C34 1 40 0 41 0C45 7 55 7 59 0C62 0 68 1 76 5L78 60L22 60Z',
  SLEEVE = 'M24 6L4 20L9 58L21 58L23 32L30 32L30 24Z',
  SLEEVE2 = 'M76 6L96 20L91 58L79 58L77 32L70 32L70 24Z',
  CASE = 'M10 14L90 14C94 14 96 17 96 21L96 53C96 57 94 60 90 60L10 60C6 60 4 57 4 53L4 21C4 17 6 14 10 14Z';
const THINGS = {
  sneakers: [
    [SHOE],
    [
      [SHOE, '#ff4632'],
      ['M4 47L95 47C98 54 95 59 92 60L10 60C4 58 3 52 4 47Z', '#f6f1e7'],
    ],
    ['M42 18L34 26', 'M52 25L44 33', 'M62 30L55 38', 'M12 34C22 38 30 36 38 42'],
  ],
  headphones: [
    [BAND, CUP, CUP2],
    [
      [BAND, '#f6f1e7'],
      [CUP, '#3aa0ff'],
      [CUP2, '#3aa0ff'],
    ],
    ['M16 38L16 49', 'M84 38L84 49'],
  ],
  console: [
    [PLAYER],
    [
      [PLAYER, '#59d3bd'],
      ['M29 15L71 15L71 54L29 54Z', '#12283c'],
      ['M50 45C38 36 38 24 45 24C49 24 50 28 50 30C51 28 52 24 56 24C62 25 62 36 50 45Z', '#ff4632'],
    ],
    ['M17 27L17 41', 'M10 34L24 34', 'M83 25L84 26', 'M83 41L84 42'],
  ],
  goose: [
    [GOOSE, SHADE, BEAK, 'M34 58L34 64', 'M56 58L56 64'],
    [
      [BEAK, '#ff9d2e'],
      [GOOSE, '#fbf7ee'],
      [SHADE, '#ffcf3f'],
    ],
    ['M25 43C34 50 46 50 55 43', 'M77 14L78 15', 'M34 59L34 64L29 64', 'M56 59L56 64L51 64'],
  ],
  ticket: [
    [TICKET],
    [
      [TICKET, '#ff6fae'],
      ['M85 25L88 32L95 32L89 37L91 44L85 40L79 44L81 37L75 32L82 32Z', '#ffdd33'],
    ],
    ['M70 16L70 21', 'M70 29L70 34', 'M70 42L70 47', 'M70 55L70 56', 'M20 28L54 28', 'M20 42L44 42'],
  ],
  jackets: [
    [JACKET, SLEEVE, SLEEVE2],
    [
      [SLEEVE, '#f6f1e7'],
      [SLEEVE2, '#f6f1e7'],
      [JACKET, '#2f9e63'],
    ],
    ['M50 8L50 59', 'M23 53L77 53', 'M56 19L57 20', 'M56 31L57 32', 'M56 43L57 44', 'M32 22L42 22'],
  ],
  trip: [
    [CASE, 'M38 15L38 4L62 4L62 15'],
    [
      [CASE, '#ff8a3d'],
      ['M18 14L26 14L26 60L18 60Z', '#a5501f'],
      ['M74 14L82 14L82 60L74 60Z', '#a5501f'],
      ['M50 27C35 27 35 48 50 48C65 48 65 27 50 27Z', '#ffdd33'],
    ],
    ['M38 14L38 4L62 4L62 14'],
  ],
} satisfies Record<string, [string[], string[][], string[]]>;
export type Item = keyof typeof THINGS;
const ITEMS: Record<string, Item> = {
  '👟': 'sneakers',
  '🎧': 'headphones',
  '🎮': 'console',
  '🦢': 'goose',
  '🎟️': 'ticket',
  '🧥': 'jackets',
  '🧳': 'trip',
};
/** Which of our own drawings goes with a picture somebody picked, if we have one. */
export const itemFor = (face: string): Item | undefined => ITEMS[face];
export const thing = (item: Item): string => {
  const [edge, shapes, on] = THINGS[item];
  return `<svg class="thing" viewBox="-6 -16 114 86" aria-hidden="true"><g class="edge">${lines(edge)}</g>${shapes.map(([d, colour]) => `<path d="${d}" fill="${colour}"/>`).join('')}${lines(on)}</svg>`;
};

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
const ICONS = {
  ask: [
    'M50 8C18 8 6 36 8 54C12 84 36 94 56 92C84 88 94 62 90 42C86 20 66 6 44 9',
    'M36 38C40 24 64 24 62 42C60 54 50 52 50 64',
    'M50 77L51 78',
  ],
  add: [
    'M14 16C40 10 66 10 88 16C94 36 92 54 88 70C72 74 56 75 44 75L24 92L26 74C20 73 16 72 13 70C7 52 8 34 14 14',
    'M50 28L50 59',
    'M34 43L66 43',
  ],
  loud: ['M10 38L30 38L54 16L54 84L30 62L10 62L10 36', 'M68 36C76 44 76 56 68 64', 'M80 24C96 40 96 60 80 76'],
  quiet: ['M10 38L30 38L54 16L54 84L30 62L10 62L10 36', 'M68 39L92 63', 'M92 39L68 63'],
  plane: ['M6 50L94 10L68 90L44 62L6 50', 'M44 62L92 12', 'M44 62L42 88L55 74'],
  house: ['M6 50L50 12L94 50', 'M19 42C17 60 17 74 19 90L81 90C83 74 83 58 81 42', 'M42 90L42 64L59 64L59 90'],
  again: ['M84 42C74 12 32 8 17 36C4 66 30 94 58 88C70 85 78 78 83 68', 'M92 20L85 45L62 38'],
  eye: ['M5 50C26 18 74 18 95 50C74 82 26 82 5 50', 'M50 36C35 36 35 64 50 64C65 64 65 36 48 36'],
  code: ['M30 24L7 50L30 76', 'M70 24L93 50L70 76', 'M59 14L41 86'],
  paper: ['M22 8L78 8L78 92L64 82L50 92L36 82L22 92L22 6', 'M37 30L63 30', 'M37 50L63 50'],
  down: ['M50 12C48 40 50 64 50 86', 'M22 58C32 70 42 80 50 88C60 78 70 68 80 56'],
  coin: ['M50 8C18 8 6 36 8 54C12 84 36 94 56 92C84 88 94 62 90 42C86 20 66 6 44 9', 'M50 30L50 71', 'M30 50L71 50'],
};
export const icon = (what: keyof typeof ICONS) =>
  `<svg class="icon" viewBox="0 0 100 100" aria-hidden="true">${lines(ICONS[what])}</svg>`;

/** One tile of wallpaper. It is used as a stencil, so the colour comes from the stylesheet. */
export const wallpaper = (): string => {
  const drawn = WALL.map(
    ([x, y, turn, ...ds], i) =>
      `<g transform="translate(${x} ${y + (i % 2 ? 16 : -8)}) rotate(${turn} 40 40)">${lines(ds)}</g>`,
  ).join('');
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="540" height="450" fill="none" stroke="#000" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${drawn}</svg>`)}")`;
};
