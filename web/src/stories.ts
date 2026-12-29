// Five silly evenings, never the same one twice in a row, and two that aren't silly. Same Jay, same friends.
import type { Item } from './doodles.ts';
import { replyNumber, type Line } from './words.ts';

/** What they say once the answer is in. You get to answer in the middle. */
type After = { first: Line[]; denied: Line[]; confessed: Line[] };
export type Story = {
  item: Item;
  want: { item: string; excuse: string; face: string };
  price: number;
  /** The first page of the opening. A * makes the next word loud. */
  title: string;
  text: string;
  opener: string;
  /** What the no was good for, once the money is safe. */
  saved: string;
  /** What happened to the money. */
  kept: string;
  /** Not a joke this time, so nobody gets roasted. This is what its button says. */
  serious?: string;
  /** One yes and one no are always in before you, so it's always up to you. */
  votes: { noor: [yes: boolean, reply: number]; sam: [yes: boolean, reply: number] };
  /** They argue for as long as Stellar needs. Most people only see the first few lines. */
  argument: Line[];
  yes: After;
  no: After;
};
const yes = (n: number): [boolean, number] => [true, replyNumber(true, n)],
  no = (n: number): [boolean, number] => [false, replyNumber(false, n)];

export const stories: Story[] = [
  {
    item: 'sneakers',
    want: { item: 'Sneakers', excuse: 'i had a hard week', face: '👟' },
    price: 2400,
    title: 'Jay wants *these.',
    text: '2,400 for sneakers. Jay already owns four pairs.',
    opener: 'chat should i buy this',
    saved: 'That’s 2,400 closer to moving out, and no closer to a fifth pair.',
    kept: 'went into Jay’s savings instead',
    votes: { noor: yes(0), sam: no(2) },
    argument: [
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
    ],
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
  },
  {
    item: 'headphones',
    want: { item: 'Headphones', excuse: 'mine are the wrong blue', face: '🎧' },
    price: 3200,
    title: 'Now it’s *headphones.',
    text: '3,200 for headphones. Jay already owns four. Jay has two ears.',
    opener: 'chat. hear me out',
    saved: 'That’s 3,200 closer to moving out. Jay still only has two ears.',
    kept: 'went into Jay’s savings instead',
    votes: { noor: no(5), sam: yes(3) },
    argument: [
      ['Noor', 'you have 4 at home', '💀'],
      ['Jay', 'those are the wrong blue'],
      ['Sam', 'ok but noise cancelling'],
      ['Noor', 'what noise. we TEXT'],
      ['Jay', 'and its so loud in here', '😭'],
      ['Sam', 'theyre kinda nice ngl'],
      ['Noor', 'sam stop helping'],
      ['Jay', 'they fold'],
      ['Noor', 'so do i when you ask me for money', '💀'],
      ['Sam', 'ok vote'],
      ['Jay', 'no pressure but ill know'],
      ['Noor', 'you literally wont'],
    ],
    no: {
      first: [
        ['Jay', '😭'],
        ['Jay', 'WHO. WAS. IT.', '👀'],
        ['Sam', 'wasnt me'],
        ['Noor', 'sorry cant hear you'],
      ],
      denied: [
        ['Jay', 'somebody here is a liar'],
        ['Sam', 'true'],
        ['Noor', 'still cant hear you', '💀'],
      ],
      confessed: [
        ['Jay', 'noor is making you say that', '🤨'],
        ['Noor', 'im literally not'],
        ['Sam', 'blink twice if you need help', '😭'],
      ],
    },
    yes: {
      first: [
        ['Jay', '🎧'],
        ['Jay', 'I CANT HEAR THE HATERS', '🔥'],
        ['Noor', 'ok who folded'],
        ['Sam', 'not me'],
      ],
      denied: [
        ['Noor', 'one of you folded'],
        ['Sam', 'well they do fold', '💀'],
        ['Jay', 'theyre here thursday', '🔥'],
      ],
      confessed: [
        ['Noor', 'nah youre covering for sam'],
        ['Sam', 'lmaooo'],
        ['Jay', 'theyre here thursday', '🔥'],
      ],
    },
  },
  {
    item: 'console',
    want: { item: 'Games console', excuse: 'its basically an investment', face: '🎮' },
    price: 4100,
    title: 'Jay needs *this.',
    text: '4,100 for a games console. Jay already owns four and hasn’t finished a single game.',
    opener: 'chat this is for my future',
    saved: 'That’s 4,100 closer to moving out. Jay can go finish a game now.',
    kept: 'went into Jay’s savings instead',
    votes: { noor: yes(1), sam: no(0) },
    argument: [
      ['Sam', 'finish ONE game first', '👀'],
      ['Jay', 'i finished the tutorial'],
      ['Noor', 'that counts'],
      ['Sam', 'IT DOES NOT', '💀'],
      ['Noor', 'this one has a fishing game tho'],
      ['Jay', 'see noor gets it'],
      ['Sam', 'you hate fishing'],
      ['Jay', 'real fishing'],
      ['Noor', 'ok vote before jay preorders something', '😭'],
      ['Sam', 'no names'],
      ['Jay', 'i have my suspects'],
    ],
    no: {
      first: [
        ['Jay', '😭'],
        ['Jay', 'GAME OVER?? WHO DID THIS', '💀'],
        ['Noor', 'lag'],
        ['Sam', 'wasnt me'],
      ],
      denied: [
        ['Jay', 'one of you is the final boss'],
        ['Noor', 'gg'],
        ['Sam', 'good luck finding out', '💀'],
      ],
      confessed: [
        ['Jay', 'thats exactly what a decoy would say', '🤨'],
        ['Sam', '???'],
        ['Noor', 'plot twist'],
      ],
    },
    yes: {
      first: [
        ['Jay', '🎮'],
        ['Jay', 'WE ARE SO BACK', '🔥'],
        ['Sam', 'who said yes'],
        ['Noor', 'not me'],
      ],
      denied: [
        ['Sam', 'one of you is lying'],
        ['Noor', 'skill issue', '💀'],
        ['Jay', 'see you all in march'],
      ],
      confessed: [
        ['Sam', 'nah youre covering for noor'],
        ['Noor', 'lmaooo'],
        ['Jay', 'see you all in march'],
      ],
    },
  },
  {
    item: 'goose',
    want: { item: 'Goose lamp', excuse: 'it looked at me', face: '🦢' },
    price: 1900,
    title: 'Jay found *a *goose.',
    text: '1,900 for a lamp shaped like a goose. Yes, Jay already owns four.',
    opener: 'chat i need her',
    saved: 'That’s 1,900 closer to moving out. Four geese will have to do.',
    kept: 'went into Jay’s savings instead',
    votes: { noor: no(5), sam: yes(0) },
    argument: [
      ['Noor', 'what am i looking at', '👀'],
      ['Sam', 'a goose'],
      ['Jay', 'a LAMP'],
      ['Noor', 'why is it looking at me'],
      ['Sam', 'i would die for this goose', '😭'],
      ['Noor', 'you HAVE lamps'],
      ['Jay', 'not one that honks'],
      ['Noor', 'IT HONKS??', '💀'],
      ['Jay', 'only at night'],
      ['Sam', 'thats when you need it'],
      ['Noor', 'vote. now.'],
    ],
    no: {
      first: [
        ['Jay', '😭'],
        ['Jay', 'WHO DID THIS TO HER', '💀'],
        ['Sam', 'rest easy queen'],
        ['Noor', 'not me'],
      ],
      denied: [
        ['Jay', 'one of you is a monster'],
        ['Sam', 'wasnt me i loved her', '😭'],
        ['Noor', 'honk', '💀'],
      ],
      confessed: [
        ['Jay', 'youre covering for noor', '🤨'],
        ['Noor', 'honk'],
        ['Sam', 'leave me alone im grieving'],
      ],
    },
    yes: {
      first: [
        ['Jay', '🕺'],
        ['Jay', 'SHES COMING HOME', '🔥'],
        ['Noor', 'who said yes to that'],
        ['Sam', 'not me'],
      ],
      denied: [
        ['Noor', 'one of you did this to us'],
        ['Sam', 'honk', '💀'],
        ['Jay', 'she arrives friday. be nice'],
      ],
      confessed: [
        ['Noor', 'nah that was sam'],
        ['Sam', 'honk'],
        ['Jay', 'she arrives friday. be nice'],
      ],
    },
  },
  {
    item: 'ticket',
    want: { item: 'Front row ticket', excuse: 'its their last tour ever', face: '🎟️' },
    price: 3600,
    title: 'Jay has *to *go.',
    text: '3,600 for one night in the front row. Jay has already been to four last tours.',
    opener: 'chat this is urgent',
    saved: 'That’s 3,600 closer to moving out. There’s always the next last tour.',
    kept: 'went into Jay’s savings instead',
    votes: { noor: yes(5), sam: no(3) },
    argument: [
      ['Sam', 'it was their last tour LAST year', '💀'],
      ['Jay', 'this time they mean it'],
      ['Noor', 'is it front row', '👀'],
      ['Jay', 'front row.'],
      ['Noor', 'ok im listening'],
      ['Sam', 'you cried through the whole last one'],
      ['Jay', 'thats how you know its good', '😭'],
      ['Sam', 'you filmed it. all of it. we watched it'],
      ['Noor', 'vote before it sells out'],
      ['Jay', 'nobody be weird about this'],
      ['Sam', 'too late'],
    ],
    no: {
      first: [
        ['Jay', '😭'],
        ['Jay', 'WHO RUINED MY LIFE', '💀'],
        ['Noor', 'not me'],
        ['Sam', 'theyll be back next year'],
      ],
      denied: [
        ['Jay', 'one of you is lying'],
        ['Noor', 'yep'],
        ['Sam', 'see you at the next last tour', '💀'],
      ],
      confessed: [
        ['Jay', 'sam put you up to this', '🤨'],
        ['Sam', 'i would never'],
        ['Noor', 'sam would'],
      ],
    },
    yes: {
      first: [
        ['Jay', '🕺'],
        ['Jay', 'FRONT ROW BABYYY', '🔥'],
        ['Sam', 'who said yes'],
        ['Noor', 'not me'],
      ],
      denied: [
        ['Sam', 'one of you is lying'],
        ['Noor', 'anyway can i come', '👀'],
        ['Jay', 'bring tissues'],
      ],
      confessed: [
        ['Sam', 'nah that was noor'],
        ['Noor', 'anyway can i come', '👀'],
        ['Jay', 'bring tissues'],
      ],
    },
  },
];

/** The same vote when it matters more. Offered at the end, so everybody gets to see they exist. */
export const serious: Story[] = [
  {
    item: 'jackets',
    want: { item: 'Matching jackets', excuse: 'we’d finally look like a team', face: '🧥' },
    price: 4500,
    title: 'The *club’s money.',
    text: 'Jay looks after it, does all the work, and wants 4,500 of it for matching jackets. Nobody wants to be the one who says no.',
    opener: 'ok hear me out. matching jackets',
    saved: 'It stays with the club, and nobody had to be the bad guy.',
    kept: 'stayed with the club',
    serious: 'The club’s money',
    votes: { noor: yes(3), sam: no(5) },
    argument: [
      ['Sam', 'thats almost everything we have'],
      ['Noor', 'jay does do all the work though'],
      ['Sam', 'thats why nobody ever says no'],
      ['Jay', 'you can say no. i wont be weird'],
      ['Sam', 'you were weird about the banner'],
      ['Jay', 'it was a good banner'],
      ['Noor', 'what about the tournament'],
      ['Jay', 'we can raise more'],
      ['Noor', 'ok lets just vote. no names'],
    ],
    no: {
      first: [
        ['Jay', 'oh'],
        ['Jay', 'ok. who was it'],
        ['Noor', 'does it matter'],
        ['Sam', 'we can still pay for the tournament'],
      ],
      denied: [
        ['Jay', 'fine. i would have been weird about it'],
        ['Sam', 'you would'],
        ['Noor', 'we love you. no jackets', '❤️'],
      ],
      confessed: [
        ['Jay', 'youre covering for someone'],
        ['Noor', 'maybe it was all of us'],
        ['Sam', 'we love you. no jackets', '❤️'],
      ],
    },
    yes: {
      first: [
        ['Jay', '🕺'],
        ['Jay', 'WE ARE A TEAM NOW', '🔥'],
        ['Sam', 'who said yes'],
        ['Noor', 'not telling'],
      ],
      denied: [
        ['Sam', 'so we have 500 left'],
        ['Noor', 'well look great being broke'],
        ['Jay', 'send me your sizes'],
      ],
      confessed: [
        ['Sam', 'so we have 500 left'],
        ['Noor', 'well look great being broke'],
        ['Jay', 'send me your sizes'],
      ],
    },
  },
  {
    item: 'trip',
    want: { item: 'A weekend away', excuse: 'i just need one nice thing', face: '🧳' },
    price: 2800,
    title: 'Jay is *in *debt.',
    text: 'Jay is paying it off and asked friends to guard the money. Now Jay wants 2,800 of it for a weekend away.',
    opener: 'i know what youre going to say',
    saved: 'That’s 2,800 closer to being free, and nobody had to say it to Jay’s face.',
    kept: 'is still there for the debt',
    serious: 'A friend in debt',
    votes: { noor: no(6), sam: yes(6) },
    argument: [
      ['Noor', 'you were doing so well'],
      ['Sam', 'its one weekend. let them breathe'],
      ['Noor', 'i dont want to be the one who says no'],
      ['Sam', 'nobody does. thats why we vote'],
      ['Jay', 'i havent bought anything in 3 months'],
      ['Noor', 'i know. im proud of you'],
      ['Jay', 'then you know why im asking'],
      ['Sam', 'whatever happens were still here'],
      ['Noor', 'always'],
    ],
    no: {
      first: [
        ['Jay', 'ok'],
        ['Jay', 'honestly? thank you'],
        ['Noor', 'proud of you'],
        ['Sam', 'come to mine this weekend. free food'],
      ],
      denied: [
        ['Jay', 'i wont ask who it was'],
        ['Noor', 'good'],
        ['Sam', 'three more months and youre free', '❤️'],
      ],
      confessed: [
        ['Jay', 'then thank you. really'],
        ['Noor', 'thats what were here for'],
        ['Sam', 'three more months and youre free', '❤️'],
      ],
    },
    yes: {
      first: [
        ['Jay', 'wait really?'],
        ['Jay', 'thank you. i needed this'],
        ['Noor', 'ok but back on it monday'],
        ['Sam', 'send pictures'],
      ],
      denied: [
        ['Jay', 'whoever you are, i owe you one'],
        ['Noor', 'you owe the bank one'],
        ['Jay', 'back on it monday. promise', '❤️'],
      ],
      confessed: [
        ['Jay', 'i owe you one'],
        ['Noor', 'you owe the bank one'],
        ['Jay', 'back on it monday. promise', '❤️'],
      ],
    },
  },
];

const SEEN = 'csn.seen';
let last = '';
/** A new one every time, until you have seen all five. Then they start again. */
export function nextStory(): Story {
  let seen: string[] = last ? [last] : [];
  try {
    seen = JSON.parse(localStorage.getItem(SEEN) ?? '[]');
  } catch {
    /* private window: it only remembers the last one */
  }
  let left = stories.filter((s) => !seen.includes(s.item));
  if (!left.length) {
    left = stories.filter((s) => s.item !== seen.at(-1));
    seen = [];
  }
  const story = left[Math.floor(Math.random() * left.length)];
  last = story.item;
  try {
    localStorage.setItem(SEEN, JSON.stringify([...seen, last]));
  } catch {
    /* same */
  }
  return story;
}
