// Turns one spoken medicine into the boxes of a prescription row.
// "Paracetamol 650, 1-0-1, 5 days, after food" →
//   { name: 'Paracetamol 650', frequency: '1-0-1', duration: '5 days', timing: 'After food' }
import { Medicine } from './visit';

const NUMBER_WORDS: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5',
  six: '6', seven: '7', eight: '8', nine: '9', ten: '10', twelve: '12', fourteen: '14',
  fifteen: '15', twenty: '20', thirty: '30', forty: '40', sixty: '60', ninety: '90',
};

// [what the doctor says, value saved] — longer phrases first
const FREQUENCIES: [RegExp, string][] = [
  [/\b(?:once a day|once daily|o ?d)\b/, 'OD'],
  [/\b(?:twice a day|twice daily|2 times a day|b ?d)\b/, 'BD'],
  [/\b(?:thrice daily|thrice a day|3 times a day|t ?d ?s)\b/, 'TDS'],
  [/\b(?:s ?o ?s|when needed|if needed|as needed)\b/, 'SOS'],
];

const TIMINGS: [RegExp, string][] = [
  [/\bmorning empty stomach\b/, 'Morning empty stomach'],
  [/\bempty stomach\b/, 'Empty stomach'],
  [/\bbefore breakfast\b/, 'Before Breakfast'],
  [/\b30 (?:minutes|mins) before (?:food|meals?)\b/, '30 mins before food'],
  [/\b1 (?:hour|hr) before (?:food|meals?)\b/, '1hr Before food'],
  [/\bbefore (?:food|meals?)\b/, 'Before food'],
  [/\bwith (?:food|meals?)\b/, 'With food'],
  [/\bafter breakfast\b/, 'After breakfast'],
  [/\bafter lunch\b/, 'After lunch'],
  [/\bafter dinner\b/, 'After dinner'],
  [/\bafter (?:food|meals?)\b/, 'After food'],
  [/\b(?:at )?(?:bed ?time|night)\b/, 'At bedtime'],
  [/\bonce a week\b/, 'Once a week'],
  [/\bas directed\b/, 'As directed'],
];

const DOSES: [RegExp, string | ((m: RegExpMatchArray) => string)][] = [
  [/\b(?:half|1\/2) (?:a )?tablet\b/, '1/2 tablet'],
  [/\b2 tablets\b/, '2 tablets'],
  [/\b1 tablet\b/, '1 tablet'],
  [/\b(\d+) ?ml\b/, (m) => `${m[1]} ml`],
  [/\b(?:\d+ )?puffs?\b/, 'Puffs'],
  [/\bnasal spray\b/, 'Nasal Spray'],
  [/\beye drops?\b/, 'Eye Drops'],
  [/\bear drops?\b/, 'Ear Drops'],
  [/\bnasal drops?\b/, 'Nasal Drops'],
  [/\brespules?\b/, 'Respule'],
  [/\brotacaps?\b/, 'Rotacap'],
  [/\bsachets?\b/, 'Sachet'],
  [/\bointment\b/, 'Ointment'],
  [/\blotion\b/, 'Lotion'],
  [/\b(?:cream|gel)\b/, 'Cream / Gel'],
  [/\bcapsules?\b/, 'Capsule'],
];

/** Words said before the name ("tablet paracetamol") that are not part of it. */
const LEADING_FORM = /^(?:tablet|tab|capsule|cap|syrup|syp|injection|inj)\s+/;

export function parseMedicine(spoken: string, knownNames: string[] = []): Partial<Medicine> {
  let text = ` ${spoken.toLowerCase().replace(/[,.]/g, ' ')} `
    .replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fourteen|fifteen|twenty|thirty|forty|sixty|ninety)\b/g, (w) => NUMBER_WORDS[w])
    .replace(/\s+/g, ' ');
  // Chrome often writes "two" as "to"/"too": "0 0 to" is 0-0-2.
  text = text.replace(
    /\b([0-2]|to|too)\s+([0-2]|to|too)\s+([0-2]|to|too)\b/g,
    (whole) => whole.replace(/\btoo?\b/g, '2'),
  );
  const base = text; // same text before anything is blanked out, used for the name

  const result: Partial<Medicine> = {};
  const used: [number, number][] = []; // parts of the text that were understood

  const take = (pattern: RegExp): RegExpMatchArray | null => {
    const match = text.match(pattern);
    if (match && match.index !== undefined) {
      used.push([match.index, match.index + match[0].length]);
      // blank it out so a later rule does not read it again
      text = text.slice(0, match.index) + ' '.repeat(match[0].length) + text.slice(match.index + match[0].length);
    }
    return match;
  };

  // 1-0-1 (said as "1 0 1", "101", "0 0 2" or "1 dash 0 dash 1")
  const pattern =
    take(/\b([0-2])(?:\s*(?:-|dash)\s*|\s+)([0-2])(?:\s*(?:-|dash)\s*|\s+)([0-2])\b/) ||
    take(/\b([0-2])([0-2])([0-2])\b/);
  if (pattern) {
    result.frequency = `${pattern[1]}-${pattern[2]}-${pattern[3]}`;
  } else {
    for (const [rule, value] of FREQUENCIES) {
      if (take(rule)) {
        result.frequency = value;
        break;
      }
    }
  }

  const duration = take(/\b(?:for )?(\d+) (day|days|week|weeks|month|months)\b/);
  if (duration) {
    const unit = duration[2].replace(/s$/, '');
    result.duration = `${duration[1]} ${unit}${duration[1] === '1' ? '' : 's'}`;
  }

  for (const [rule, value] of TIMINGS) {
    if (take(rule)) {
      result.timing = value;
      break;
    }
  }

  for (const [rule, value] of DOSES) {
    const match = take(rule);
    if (match) {
      result.dosage = typeof value === 'string' ? value : value(match);
      break;
    }
  }

  // Name = what was said before the first understood part
  const firstUsed = used.length ? Math.min(...used.map(([start]) => start)) : text.length;
  const name = base
    .slice(0, firstUsed)
    .trim()
    .replace(LEADING_FORM, '')
    .trim();

  // Only digits left ("0 0") = no medicine name, the rest of the one said before.
  if (/[a-z]/.test(name)) {
    const known = knownNames.find((item) => item.toLowerCase() === name) ||
      knownNames.find((item) => item.toLowerCase().startsWith(name));
    result.name = known || name.replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
  return result;
}
