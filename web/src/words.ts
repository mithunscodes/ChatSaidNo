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
    'you earned this one',
    'ok, but then back on it',
  ],
  no: [
    'be so serious right now',
    'you have one at home',
    'rent exists btw',
    'put the phone down',
    'your bank account is crying',
    'absolutely not',
    'love you, but no',
    'not this month',
    'ask me again when its sorted',
    'proud of you, but no',
  ],
};
/** Which ones to offer: jokes, the kinder ones, or in a real chat a bit of both. */
export const picks = {
  jokes: { yes: [0, 1, 2, 3, 4, 5], no: [0, 1, 2, 3, 4, 5] },
  kind: { yes: [3, 4, 6, 7], no: [6, 7, 8, 9] },
  both: { yes: [0, 3, 4, 5, 6, 7], no: [0, 1, 2, 5, 6, 7] },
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
/** If you never voted, it's the same awkward silence every time. */
export const silence: Record<'first' | 'denied' | 'confessed', Line[]> = {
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
};
