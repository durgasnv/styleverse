// Blocked wherever they appear, even inside a longer word: no ordinary word contains these.
const ANYWHERE = /fuck|bitch|whore|faggot|asshole|douchebag|bullshit/;

// Blocked only as a whole word. Matching these inside other words would reject
// "cocktail", "spicy", "Dickens" and "snigger".
const WHOLE_WORD =
  /^(?:shit(?:s|ty|ter|ted|ting|head|hole|show)?|cunts?|dick(?:s|heads?)?|puss(?:y|ies)|slut(?:s|ty)?|bastards?|niggers?|niggas?|chinks?|spics?|fags?|retard(?:s|ed)?|cock(?:s|suckers?)?)$/;

function isBlocked(word: string): boolean {
  return ANYWHERE.test(word) || WHOLE_WORD.test(word);
}

export function containsProfanity(text: string): boolean {
  // A pussy bow is a blouse collar.
  const lower = text.toLowerCase().replace(/pussy[\s-]?bow/g, "bow");
  if (lower.split(/[^a-z]+/).some(isBlocked)) return true;

  // Letters spaced or dotted apart: "f u c k", "f.u.c.k".
  const spelledOut: string[] = lower.match(/\b[a-z](?:[^a-z]+[a-z]\b)+/g) ?? [];
  return spelledOut.some((run) => isBlocked(run.replace(/[^a-z]/g, "")));
}
