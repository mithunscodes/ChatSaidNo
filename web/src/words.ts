// The voice of the app, in one place. Slang ages fast, so this is the file to change.
export const YES = 'Let them cook',
  NO = 'Nah';

/** Ready-made replies that can go with a secret vote. The number goes on chain, so only add at the end. */
export const replies: { yes: string[]; no: string[] } = {
  yes: [
    'do it for the plot',
    'you only live once',
    'ok but youre showing me when it arrives',
    'fine. treat yourself',
    'youve been good lately',
    'buy it before i do',
  ],
  no: [
    'be so serious right now',
    'you have one at home',
    'rent exists btw',
    'put the phone down',
    'your bank account is crying',
    'absolutely not',
  ],
};
/** On chain a reply is one number: a yes keeps its place in the list, a no adds 100. */
export const replyNumber = (yes: boolean, n: number): number => (yes ? n : 100 + n);
export const anyReply = (yes: boolean): number =>
  replyNumber(yes, Math.floor(Math.random() * (yes ? replies.yes : replies.no).length));
export const readReply = (n: number): { yes: boolean; text: string } => {
  const yes = n < 100,
    list = yes ? replies.yes : replies.no;
  return { yes, text: list[(yes ? n : n - 100) % list.length] };
};

/** Pretend friends say they are pretend, everywhere their name shows. */
export const pretend = ['Sam', 'Noor', 'Kit', 'Zoe', 'Leo', 'Mia', 'Ravi', 'Ana'].map((n) => `${n} (pretend)`);

export type Line = [who: string, text: string, reactions?: string];
/** What they say while Stellar is busy opening the chat. The last few only get said if it is slow. */
export const argument: Line[] = [
  ['Sam', 'you said that last week'],
  ['Noor', 'let them live 😭'],
  ['Sam', 'they own 4 pairs', '👀'],
  ['Jay', 'these are different', '💀'],
  ['Sam', 'HOW'],
  ['Jay', 'the vibe', '😭💀'],
  ['Noor', 'ok just vote'],
  ['Noor', 'no names'],
  ['Jay', 'i already know what sam put'],
  ['Sam', 'you literally dont'],
  ['Jay', 'sam has 6 hoodies btw', '👀'],
  ['Sam', 'this isnt about me'],
  ['Noor', 'kinda is'],
];
/** And afterwards. You get to answer in the middle. */
export const after: Record<'no' | 'yes' | 'silent', { first: Line[]; denied: Line[]; confessed: Line[] }> = {
  no: {
    first: [
      ['Jay', '😭'],
      ['Jay', 'WHO SAID NO', '💀'],
      ['Noor', 'not me'],
      ['Sam', 'not me'],
    ],
    denied: [
      ['Jay', 'one of you is lying'],
      ['Noor', 'yep'],
      ['Sam', 'good luck finding out', '💀'],
    ],
    confessed: [
      ['Jay', 'thats what youd say if you were covering for sam', '🤨'],
      ['Sam', '???'],
      ['Noor', 'lmaooo'],
    ],
  },
  yes: {
    first: [
      ['Jay', '🕺'],
      ['Jay', 'LETS GOOO', '🔥'],
      ['Sam', 'who said yes'],
      ['Noor', 'not me'],
    ],
    denied: [
      ['Sam', 'one of you is lying'],
      ['Noor', 'good luck finding out', '💀'],
      ['Jay', 'they come tuesday', '🔥'],
    ],
    confessed: [
      ['Sam', 'nah youre covering for noor'],
      ['Noor', 'lmaooo'],
      ['Jay', 'they come tuesday', '🔥'],
    ],
  },
  silent: {
    first: [
      ['Jay', 'someone didnt even VOTE??'],
      ['Noor', 'that counts as a no'],
      ['Sam', 'wasnt me'],
    ],
    denied: [
      ['Jay', 'one of you is lying'],
      ['Noor', 'yep'],
      ['Sam', 'good luck finding out', '💀'],
    ],
    confessed: [
      ['Jay', 'you typed that pretty fast for someone who cant vote in time'],
      ['Noor', 'lmaooo'],
    ],
  },
};
