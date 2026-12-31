import type { When } from "./time";

/** Whoever sends this page signs here. */
export const SIGNED = "Your friend in Thailand";

export const DECLINED = [
  "Nice try.",
  "You can't decline a year.",
  "It's coming anyway, Bri.",
  "Fine. Both buttons are Answer now.",
];

export const POKED = [
  "First things first. This one is out of date.",
  "Harder.",
  "It's 2026. It doesn't give up easily.",
];

export const DRAWN = [
  "A heart, a cat, your initials.",
  "Again. Something sillier.",
  "That one is going in a museum.",
  "The sky says it can do this all night.",
];

export const WISHES: [month: string, wish: string][] = [
  ["January", "May the first page be a good one. And if it isn't, may you turn it fast."],
  [
    "February",
    "May someone bring you flowers for no reason. If nobody does, buy yourself the big bunch.",
  ],
  ["March", "May your phone stay above 20% and your standards above that."],
  [
    "April",
    "Thailand has another New Year this month, with water guns. You're invited to that one too.",
  ],
  ["May", "May a song find you that you play forty times in one day."],
  ["June", "May the evenings be long and the plans be loose."],
  ["July", "May every firework you see remind you of the one with your name on it."],
  ["August", "May you laugh so hard that no sound comes out."],
  ["September", "May something you worried about turn out to be nothing at all."],
  ["October", "May your costume be the one everybody talks about. Leopard print counts."],
  ["November", "May there be a seat saved for you at every table you like."],
  [
    "December",
    "May you look back at this year and not want to trade it. Then come back here and open this page again.",
  ],
];

export const FROM = "from Thailand, 13 hours ahead of you";

/** One line that is true on both sides of the planet at the moment Bri reads it. */
export const news = ({ year, left }: When) =>
  year === "here"
    ? "It's 2027 on your side, too. We made it."
    : left <= 60
      ? "Don't go anywhere. Don't even blink."
      : year === "there"
        ? "I'm in 2027. You're in 2026. Somehow we're still talking."
        : "It isn't even 2027 in Thailand yet. You're early. I like that about you.";

/** Where 2027 is on its way round the planet. */
export const trip = ({ at, next }: When) =>
  !next
    ? "Last stop: you."
    : at
      ? `2027 has reached ${at}. Next stop: ${next}.`
      : `2027 hasn't landed anywhere yet. First stop: ${next}.`;

export const letter = ({ year }: When) => [
  "We've been friends for four days, so this is a lot. I know. Normal people send a text.",
  year === "early"
    ? "I'm 13 hours ahead of you, so I get to 2027 first. I'll look around and save you a good spot."
    : "I'm 13 hours ahead of you, so I got to 2027 first. I looked around. It's good here. There's room for you.",
  "I hope this year is kind to you in the small ways, the ones nobody posts: green lights, clean sheets, good hair on a Tuesday, the right song in the car.",
  "I hope the big things find you too, and that you're ready, or at least dressed.",
  "When it gets heavy, I hope somebody notices before you have to say it. And when it gets good, I hope you stay right in the middle of it and don't check the time.",
  "Thank you for being my friend on the other side of the planet, all four days of it. Here's to day five.",
];
