import { fixMedicalWords } from './medical-vocab';

// Fixes words that speech recognition often hears wrongly, and spoken punctuation.
// Add the doctor's own words here: [what Chrome wrote, what it should be].

const CORRECTIONS: [RegExp, string][] = [
  // ---- Symptoms and findings ----
  [/\bpoly ?ur(?:ea|ia|eya)\b/gi, 'polyuria'],
  [/\bpolly ?ur(?:ea|ia)\b/gi, 'polyuria'],
  [/\bpoly ?dips(?:ia|iya)\b/gi, 'polydipsia'],
  [/\bdisp ?n(?:ea|oea|ia)\b/gi, 'dyspnoea'],
  [/\bhem(?:o|e) ?pt(?:y|i)sis\b/gi, 'haemoptysis'],
  [/\bhaemo ?ptysis\b/gi, 'haemoptysis'],
  [/\bron ?chi\b/gi, 'rhonchi'],
  [/\bron ?key\b/gi, 'rhonchi'],
  [/\bcrepit(?:ation)?s\b/gi, 'crepitations'],
  [/\bbronchi ?ectasis\b/gi, 'bronchiectasis'],
  [/\bpleural ?a? ?fusion\b/gi, 'pleural effusion'],
  [/\bpneu?monia\b/gi, 'pneumonia'],
  [/\bnew ?monia\b/gi, 'pneumonia'],
  [/\bsinus ?itis\b/gi, 'sinusitis'],
  [/\bpedal o?edema\b/gi, 'pedal oedema'],

  [/\bmont(?:are|air|er|ar)\b/gi, 'Montair'],
  [/\b(?:yellow|jello|yello)[- ]?(?:ish|is)\b/gi, 'yellowish'], // "yellow ish", "yellow is"
  [/\ba low[- ]?ish\b/gi, 'yellowish'], // "a low-ish"
  [/\b(?:white|whit)[- ]?ish\b/gi, 'whitish'],
  [/\bgreen[- ]?ish\b/gi, 'greenish'],
  [/\bcoffee\b/gi, 'cough'],
  [/\b(?:cuff|cuf|caugh|kof)\b/gi, 'cough'], // heard for "cough"
  [/\bcup with\b/gi, 'cough with'],
  [/\byellow(?:ies|ie|y|ys|ice)\b/gi, 'yellowish'], // "yellowies", "yellowy" // heard for "cough" (coffee is never dictated here)

  // ---- Short forms (said letter by letter) ----
  [/\bc ?o ?p ?d\b/gi, 'COPD'],
  [/\bi ?l ?d\b/gi, 'ILD'],
  [/\bh ?t ?n\b/gi, 'HTN'],
  [/\bt ?b\b/gi, 'TB'],
  [/\bc ?b ?c\b/gi, 'CBC'],
  [/\be ?c ?g\b/gi, 'ECG'],
  [/\bh ?r ?c ?t\b/gi, 'HRCT'],
  [/\bp ?f ?t\b/gi, 'PFT'],
  [/\ba ?f ?b\b/gi, 'AFB'],
  [/\br ?b ?s\b/gi, 'RBS'],
  [/\bc ?r ?p\b/gi, 'CRP'],
  [/\be ?s ?r\b/gi, 'ESR'],
  [/\bs ?p ?o ?2\b/gi, 'SpO2'],
  [/\bx[ -]?ray\b/gi, 'X-ray'],
  [/\bc ?t scan\b/gi, 'CT scan'],
  [/\bm ?r ?i\b/gi, 'MRI'],
  [/\bu ?s ?g\b/gi, 'USG'],
  [/\b2 ?d echo\b/gi, '2D Echo'],
  [/\bc ?v ?s\b/gi, 'CVS'],
  [/\bc ?n ?s\b/gi, 'CNS'],
  [/\bh ?b ?a ?1 ?c\b/gi, 'HbA1c'],
  [/\ban(?:ae|e|a)mia\b/gi, 'anaemia'],
  [/\bj(?:a|o|ou|au)n?dis\b/gi, 'jaundice'],
  [/\bjaundis\b/gi, 'jaundice'],
  [/\blymph(?:o|a)? ?n(?:ide|ode|oid)s?\b/gi, 'lymph node'],
  [/\bc ?b ?s\b/gi, 'CVS'],
  [/\bdrug?(?:al|a)? ?(?:ology|allergy|alogy|lergy)\b/gi, 'drug allergy'],
  [/\bdragology\b/gi, 'drug allergy'],
  [/\bbl(?:a|e)de sugar\b/gi, 'blood sugar'],
  [/\bblood suger\b/gi, 'blood sugar'],
  [/\bdiabet(?:ies|is)\b/gi, 'diabetes'],

  // ---- Spoken punctuation ----
  [/\s*\bcomma\b/gi, ','],
  [/\s*\b(?:full stop|period)\b/gi, '.'],
  [/\s*\bnew line\b\s*/gi, '\n'],
];

/** Cleans what Chrome heard: medical words, short forms, "comma", "full stop", "new line". */
export function cleanDictation(text: string): string {
  let result = ` ${text.trim()} `;
  for (const [pattern, replacement] of CORRECTIONS) {
    result = result.replace(pattern, replacement);
  }
  result = fixMedicalWords(result);
  return result
    .replace(/[ \t]+([,.])/g, '$1') // no space before , and .
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}
