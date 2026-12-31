// Allergy matching for the visit form warning. Pure and dependency-free:
// it only compares text, so it can be checked by reading it, with no server
// or form involved. It never changes, fills in, or infers any clinical
// field; the doctor always decides what to do about a match.
//
// Two kinds of match:
//  - direct: the medicine name matches a recorded allergy text (substring
//    in either direction, as before).
//  - cross: the recorded allergy and the prescribed medicine belong to the
//    same drug class (or a known cross-reactive family, e.g. penicillins
//    and cephalosporins), even though the names differ — Penicillin allergy
//    vs Amoxicillin, NSAID allergy vs Diclofenac. These are labelled
//    "possible cross-reaction — doctor to confirm": the list below is
//    deliberately conservative (it may warn when the doctor judges the
//    medicine safe), and it is not a substitute for the doctor's judgement.
//    A medicine or allergy not in any list below can still cross-react;
//    absence of a warning never means "safe".

export interface AllergyMatchDetail {
  /** Medicine name as typed, trimmed. */
  medicine: string;
  /** Recorded allergy text(s) that matched this medicine. */
  texts: string[];
  /** 'direct' name match, or 'cross' possible class cross-reaction. */
  kind: 'direct' | 'cross';
  /** Drug class label for cross matches, e.g. "penicillins / cephalosporins (beta-lactams)". */
  classLabel?: string;
}

/** Lowercase, trim, hyphens/slashes to spaces, collapse whitespace. */
function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[-_/]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Whole-word/phrase containment on normalized text ("penicillin" in "penicillin rash"). */
function containsPhrase(haystack: string, phrase: string): boolean {
  return new RegExp(`(^| )${escapeRegExp(phrase)}( |$)`).test(haystack);
}

interface DrugClass {
  label: string;
  /** Generic names, common Indian brand names, and class words (normalized). */
  members: string[];
  /** Name endings that imply membership, checked on the first word. */
  suffixes?: string[];
  prefixes?: string[];
}

// Conservative cross-reactivity families. Brand names are the ones commonly
// prescribed/sold in India for these generics; generics are the main signal.
const DRUG_CLASSES: DrugClass[] = [
  {
    // Penicillins, cephalosporins and carbapenems share the beta-lactam ring;
    // cross-reactivity is possible, so they warn as one family.
    label: 'penicillins / cephalosporins (beta-lactams)',
    members: [
      'penicillin', 'penicillins', 'beta lactam', 'betalactam',
      'amoxicillin', 'amoxycillin', 'ampicillin', 'cloxacillin', 'flucloxacillin',
      'dicloxacillin', 'oxacillin', 'nafcillin', 'piperacillin', 'ticarcillin',
      'carbenicillin', 'mezlocillin', 'azlocillin', 'pivmecillinam', 'mecillinam',
      'co amoxiclav', 'amoxiclav', 'amoxicillin clavulanate', 'augmentin', 'clavam',
      'mox', 'novamox', 'tazocin', 'piperacillin tazobactam', 'pipzo',
      'cephalosporin', 'cephalosporins', 'cephalexin', 'cefalexin', 'cefadroxil',
      'cefuroxime', 'cefixime', 'cefpodoxime', 'ceftriaxone', 'cefotaxime',
      'ceftazidime', 'cefepime', 'cefdinir', 'ceftibuten', 'cefaclor', 'cefazolin',
      'cefoxitin', 'cefoperazone', 'ceftizoxime', 'cefpirome', 'ceftaroline',
      'ceftolozane', 'cefiderocol', 'cefditoren', 'cefradine', 'cephradine',
      'sporidex', 'taxim', 'monocef', 'ceftum', 'zifi', 'omnicef', 'suprax',
      'carbapenem', 'carbapenems', 'meropenem', 'imipenem', 'ertapenem',
      'doripenem', 'faropenem', 'aztreonam',
    ],
    suffixes: ['cillin'],
    prefixes: ['cef', 'ceph'],
  },
  {
    label: 'NSAIDs (painkillers like diclofenac / ibuprofen)',
    members: [
      'nsaid', 'nsaids', 'non steroidal anti inflammatory',
      'diclofenac', 'ibuprofen', 'naproxen', 'ketorolac', 'aceclofenac',
      'etoricoxib', 'celecoxib', 'meloxicam', 'piroxicam', 'indomethacin',
      'indometacin', 'ketoprofen', 'dexketoprofen', 'flurbiprofen',
      'mefenamic acid', 'mefenamic', 'nimesulide', 'tolmetin', 'sulindac',
      'nabumetone', 'parecoxib', 'valdecoxib', 'lornoxicam', 'tenoxicam',
      'aspirin', 'acetylsalicylic acid', 'salicylate', 'salicylates',
      'voveran', 'brufen', 'combiflam', 'zerodol', 'dynapar', 'hifenac',
      'nise', 'meftal', 'arcoxia', 'etoshine', 'flexon', 'ibugesic',
    ],
    suffixes: ['coxib', 'profen'],
  },
  {
    label: 'sulfonamides (sulfa drugs)',
    members: [
      'sulfonamide', 'sulfonamides', 'sulphonamide', 'sulphonamides',
      'sulfa', 'sulpha', 'sulfamethoxazole', 'sulphamethoxazole',
      'cotrimoxazole', 'co trimoxazole', 'trimethoprim sulfamethoxazole',
      'sulfasalazine', 'sulphasalazine', 'sulfadiazine', 'sulphadiazine',
      'sulfisoxazole', 'sulfadoxine', 'dapsone', 'celecoxib',
      'septran', 'bactrim', 'salazopyrin',
    ],
    prefixes: ['sulfa', 'sulpha'],
  },
  {
    label: 'macrolide antibiotics',
    members: [
      'macrolide', 'macrolides', 'erythromycin', 'azithromycin',
      'clarithromycin', 'roxithromycin', 'spiramycin', 'azithral', 'azee',
      'claribid',
    ],
  },
  {
    label: 'fluoroquinolone antibiotics',
    members: [
      'fluoroquinolone', 'fluoroquinolones', 'quinolone', 'quinolones',
      'ciprofloxacin', 'levofloxacin', 'moxifloxacin', 'ofloxacin',
      'norfloxacin', 'gatifloxacin', 'gemifloxacin', 'delafloxacin',
      'ciplox', 'cifran', 'levoflox', 'zanocin', 'norflox',
    ],
    suffixes: ['floxacin'],
  },
  {
    label: 'aminoglycoside antibiotics',
    members: [
      'aminoglycoside', 'aminoglycosides', 'gentamicin', 'gentamycin',
      'amikacin', 'tobramycin', 'streptomycin', 'neomycin', 'kanamycin',
      'netilmicin', 'paromomycin',
    ],
  },
  {
    label: 'tetracycline antibiotics',
    members: [
      'tetracycline', 'tetracyclines', 'doxycycline', 'minocycline',
      'oxytetracycline', 'tigecycline', 'demeclocycline', 'doxy', 'doxicip',
    ],
    suffixes: ['cycline'],
  },
  {
    label: 'azole antifungals',
    members: [
      'azole antifungal', 'fluconazole', 'itraconazole', 'ketoconazole',
      'voriconazole', 'posaconazole', 'isavuconazole', 'clotrimazole',
      'miconazole', 'econazole', 'luliconazole', 'sertaconazole',
      'zocon', 'forcan', 'candiforce', 'candid',
    ],
    suffixes: ['conazole'],
  },
  {
    label: 'opioids',
    members: [
      'opioid', 'opioids', 'morphine', 'codeine', 'tramadol', 'oxycodone',
      'hydrocodone', 'fentanyl', 'pethidine', 'meperidine', 'buprenorphine',
      'pentazocine', 'tapentadol', 'methadone', 'ultracet', 'tramazac',
    ],
  },
  {
    // ACE inhibitors and ARBs can both cause angioedema; warn as one family.
    label: 'ACE inhibitors / ARBs (BP medicines ending -pril / -sartan)',
    members: [
      'ace inhibitor', 'ace inhibitors', 'arb', 'arbs', 'angiotensin',
      'enalapril', 'lisinopril', 'ramipril', 'perindopril', 'benazepril',
      'captopril', 'fosinopril', 'quinapril', 'trandolapril',
      'losartan', 'valsartan', 'telmisartan', 'olmesartan', 'irbesartan',
      'candesartan', 'azilsartan', 'eprosartan', 'telma', 'losar', 'olmezest',
    ],
    suffixes: ['pril', 'sartan'],
  },
  {
    label: 'statins (cholesterol medicines)',
    members: [
      'statin', 'statins', 'atorvastatin', 'rosuvastatin', 'simvastatin',
      'pravastatin', 'pitavastatin', 'lovastatin', 'fluvastatin',
      'atorva', 'rozavel', 'rosuvas', 'storvas',
    ],
    suffixes: ['vastatin'],
  },
  {
    label: 'beta blockers',
    members: [
      'beta blocker', 'beta blockers', 'metoprolol', 'atenolol',
      'propranolol', 'bisoprolol', 'nebivolol', 'carvedilol', 'labetalol',
      'esmolol', 'sotalol', 'timolol', 'nadolol', 'pindolol',
      'metolar', 'aten', 'concor', 'inderal',
    ],
    suffixes: ['olol'],
  },
  {
    label: 'proton pump inhibitors (acidity medicines ending -prazole)',
    members: [
      'proton pump inhibitor', 'ppi', 'omeprazole', 'pantoprazole',
      'esomeprazole', 'rabeprazole', 'lansoprazole', 'dexlansoprazole',
      'ilaprazole', 'pantocid', 'omez', 'nexpro', 'razo', 'veloz',
    ],
  },
  {
    label: 'corticosteroids (steroids)',
    members: [
      'steroid', 'steroids', 'corticosteroid', 'corticosteroids',
      'prednisolone', 'prednisone', 'methylprednisolone', 'dexamethasone',
      'hydrocortisone', 'betamethasone', 'triamcinolone', 'deflazacort',
      'budesonide', 'fluticasone', 'beclomethasone', 'mometasone',
      'wysolone', 'omnacortil', 'dexona', 'betnesol', 'medrol',
    ],
  },
  {
    label: 'amide local anaesthetics',
    members: [
      'local anaesthetic', 'local anesthetic', 'lidocaine', 'lignocaine',
      'bupivacaine', 'ropivacaine', 'prilocaine', 'mepivacaine',
      'articaine', 'xylocaine', 'sensorcaine',
    ],
  },
  {
    label: 'ester local anaesthetics',
    members: ['procaine', 'benzocaine', 'tetracaine', 'chloroprocaine'],
  },
  {
    // Aromatic antiepileptics cross-react in hypersensitivity syndromes.
    label: 'antiepileptic medicines (carbamazepine family)',
    members: [
      'carbamazepine', 'oxcarbazepine', 'phenytoin', 'phenobarbital',
      'phenobarbitone', 'lamotrigine', 'primidone', 'tegretol', 'mazetol',
      'eptoin', 'gardenal', 'lamitor',
    ],
  },
  {
    label: 'heparins (blood thinners)',
    members: [
      'heparin', 'enoxaparin', 'dalteparin', 'tinzaparin', 'nadroparin',
      'fondaparinux', 'clexane', 'fragmin',
    ],
    suffixes: ['parin'],
  },
];

// Recorded texts that mean "nothing recorded", never a drug name. These are
// only ever skipped as match terms — nothing is filled in from them.
const EMPTY_ALLERGY_TEXTS = new Set([
  'no', 'none', 'nil', 'nkda', 'na', 'n a', 'not known', 'unknown',
  'no allergy', 'no allergies', 'no drug allergy', 'no known allergy',
  'no known allergies', 'no known drug allergy', 'no known drug allergies',
  'not allergic', 'no history of allergy',
]);

/**
 * Allergy terms from the recorded texts: each text split on commas/semicolons
 * so "Penicillin, Sulfa" gives two terms. Empty/"none recorded" pieces and
 * pieces shorter than 3 characters are dropped.
 */
function allergyTerms(
  allergyTexts: readonly (string | null | undefined)[] | null | undefined,
): { term: string; source: string }[] {
  const terms: { term: string; source: string }[] = [];
  for (const text of allergyTexts ?? []) {
    if (typeof text !== 'string') {
      continue;
    }
    for (const piece of text.split(/[,;\n]+/)) {
      const term = normalize(piece);
      if (term.length >= 3 && !EMPTY_ALLERGY_TEXTS.has(term)) {
        terms.push({ term, source: piece.trim() });
      }
    }
  }
  return terms;
}

/** Drug classes a normalized name/text belongs to (member, prefix or suffix hit). */
function classesOf(normalized: string): DrugClass[] {
  const firstWord = normalized.split(' ')[0] || '';
  return DRUG_CLASSES.filter(
    (drugClass) =>
      drugClass.members.some((member) => containsPhrase(normalized, member)) ||
      (drugClass.suffixes ?? []).some(
        (suffix) => firstWord.length > suffix.length && firstWord.endsWith(suffix),
      ) ||
      (drugClass.prefixes ?? []).some(
        (prefix) => firstWord.length > prefix.length && firstWord.startsWith(prefix),
      ),
  );
}

/**
 * Every medicine that matches a recorded allergy, directly by name or by
 * possible class cross-reaction. Direct matches win over cross matches for
 * the same medicine. Deduped case-insensitively, first spelling kept.
 */
export function findAllergyMatchDetails(
  medicines: readonly (string | null | undefined)[] | null | undefined,
  allergyTexts: readonly (string | null | undefined)[] | null | undefined,
): AllergyMatchDetail[] {
  const terms = allergyTerms(allergyTexts);
  if (!terms.length) {
    return [];
  }
  const termClasses = terms.map(({ term, source }) => ({
    term,
    source,
    classes: classesOf(term),
  }));

  const details: AllergyMatchDetail[] = [];
  const seen = new Set<string>();
  for (const medicine of medicines ?? []) {
    if (typeof medicine !== 'string') {
      continue;
    }
    const name = normalize(medicine);
    if (name.length < 3 || seen.has(name)) {
      continue;
    }

    const directTexts = termClasses
      .filter(({ term }) => name.includes(term) || term.includes(name))
      .map(({ source }) => source);
    if (directTexts.length) {
      seen.add(name);
      details.push({ medicine: medicine.trim(), texts: directTexts, kind: 'direct' });
      continue;
    }

    const medicineClasses = classesOf(name);
    if (!medicineClasses.length) {
      continue;
    }
    for (const drugClass of medicineClasses) {
      const crossTexts = termClasses
        .filter(({ classes }) => classes.includes(drugClass))
        .map(({ source }) => source);
      if (crossTexts.length) {
        seen.add(name);
        details.push({
          medicine: medicine.trim(),
          texts: crossTexts,
          kind: 'cross',
          classLabel: drugClass.label,
        });
        break;
      }
    }
  }
  return details;
}

/** Names only (direct + possible cross-reaction), for existing callers. */
export function findAllergyMatches(
  medicines: readonly (string | null | undefined)[] | null | undefined,
  allergyTexts: readonly (string | null | undefined)[] | null | undefined,
): string[] {
  return findAllergyMatchDetails(medicines, allergyTexts).map((detail) => detail.medicine);
}
