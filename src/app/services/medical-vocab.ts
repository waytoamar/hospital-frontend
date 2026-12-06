import { MORE_TERMS } from './medical-terms';

// Chest, heart and lung words the clinic uses. Voice typing often writes them a
// little wrong ("bronco ectasis", "hemoptisis", "expectorations"); fixMedicalWords()
// swaps a near miss for the right word. Add the doctor's own words to TERMS.

export const TERMS: string[] = [
  // ---- Symptoms ----
  'breathlessness', 'dyspnoea', 'orthopnoea', 'paroxysmal nocturnal dyspnoea', 'wheezing',
  'cough', 'dry cough', 'productive cough', 'expectoration', 'sputum', 'haemoptysis',
  'yellowish expectoration', 'whitish expectoration', 'greenish expectoration',
  'blood stained expectoration', 'mucoid expectoration', 'purulent expectoration', 'foul smelling sputum',
  'chest pain', 'chest tightness', 'palpitations', 'syncope', 'presyncope', 'giddiness',
  'fever', 'chills', 'rigors', 'night sweats', 'weight loss', 'loss of appetite', 'fatigue',
  'hoarseness', 'sore throat', 'nasal congestion', 'rhinorrhoea', 'sneezing', 'post nasal drip',
  'snoring', 'daytime sleepiness', 'pedal oedema', 'facial puffiness', 'cyanosis', 'clubbing',
  'pallor', 'icterus', 'jaundice', 'lymphadenopathy', 'polyuria', 'polydipsia', 'nausea',
  'vomiting', 'heartburn', 'dysphagia', 'headache', 'myalgia', 'arthralgia', 'itching', 'urticaria',

  // ---- Examination: lungs ----
  'vesicular breath sounds', 'bronchial breath sounds', 'decreased breath sounds',
  'bilateral air entry', 'air entry equal', 'crepitations', 'fine crepitations',
  'coarse crepitations', 'basal crepitations', 'rhonchi', 'wheeze', 'stridor',
  'pleural rub', 'dull note', 'stony dullness', 'hyperresonance', 'tracheal deviation',
  'accessory muscles', 'barrel chest', 'intercostal recession',

  // ---- Examination: heart ----
  'S1 S2 heard', 'no murmur', 'murmur', 'systolic murmur', 'diastolic murmur', 'gallop',
  'pericardial rub', 'tachycardia', 'bradycardia', 'irregularly irregular', 'raised JVP',
  'apex beat', 'heaves', 'thrills',

  // ---- Lung diseases ----
  'bronchial asthma', 'asthma', 'acute exacerbation', 'chronic obstructive pulmonary disease',
  'COPD', 'emphysema', 'chronic bronchitis', 'bronchitis', 'bronchiolitis', 'bronchiectasis',
  'pneumonia', 'community acquired pneumonia', 'aspiration pneumonia', 'lower respiratory tract infection',
  'upper respiratory tract infection', 'pulmonary tuberculosis', 'tuberculosis', 'extrapulmonary tuberculosis',
  'pleural effusion', 'empyema', 'pneumothorax', 'hydropneumothorax', 'lung abscess',
  'interstitial lung disease', 'idiopathic pulmonary fibrosis', 'pulmonary fibrosis', 'sarcoidosis',
  'hypersensitivity pneumonitis', 'pneumonitis', 'pulmonary embolism', 'pulmonary hypertension',
  'cor pulmonale', 'obstructive sleep apnoea', 'allergic rhinitis', 'sinusitis', 'nasal polyps',
  'allergic bronchopulmonary aspergillosis', 'aspergilloma', 'atelectasis', 'consolidation',
  'collapse', 'fibrosis', 'cavity', 'nodule', 'mass lesion', 'lung cancer', 'bronchogenic carcinoma',
  'silicosis', 'pneumoconiosis', 'respiratory failure', 'hypoxia', 'hypercapnia', 'post covid fibrosis',
  'eosinophilia', 'tropical pulmonary eosinophilia', 'whooping cough', 'laryngitis', 'pharyngitis',
  'tonsillitis', 'gastroesophageal reflux disease',

  // ---- Heart and other diseases ----
  'hypertension', 'diabetes mellitus', 'type 2 diabetes mellitus', 'hypothyroidism', 'hyperthyroidism',
  'coronary artery disease', 'ischaemic heart disease', 'myocardial infarction', 'angina',
  'unstable angina', 'heart failure', 'congestive cardiac failure', 'cardiomyopathy',
  'dilated cardiomyopathy', 'atrial fibrillation', 'mitral stenosis', 'mitral regurgitation',
  'aortic stenosis', 'rheumatic heart disease', 'pericardial effusion', 'arrhythmia',
  'dyslipidaemia', 'anaemia', 'chronic kidney disease', 'obesity', 'cerebrovascular accident',

  // ---- Investigations ----
  'complete blood picture', 'chest X-ray', 'X-ray chest PA view', 'HRCT chest', 'CT chest',
  'CT pulmonary angiography', 'pulmonary function test', 'spirometry', 'post bronchodilator',
  'peak expiratory flow', 'DLCO', 'six minute walk test', 'arterial blood gas', 'sputum AFB',
  'sputum culture', 'CBNAAT', 'GeneXpert', 'Mantoux test', 'IgE', 'absolute eosinophil count',
  'echocardiography', '2D Echo', 'electrocardiogram', 'ECG', 'treadmill test', 'troponin',
  'D-dimer', 'BNP', 'lipid profile', 'thyroid profile', 'HbA1c', 'random blood sugar',
  'fasting blood sugar', 'serum creatinine', 'liver function test', 'renal function test',
  'pleural fluid analysis', 'thoracocentesis', 'bronchoscopy', 'bronchoalveolar lavage',
  'polysomnography', 'sleep study', 'oxygen saturation', 'ultrasound chest',

  // ---- Medicines and devices ----
  'inhaler', 'metered dose inhaler', 'dry powder inhaler', 'rotacap', 'rotahaler', 'spacer',
  'nebulisation', 'nebuliser', 'respules', 'budesonide', 'formoterol', 'salmeterol',
  'fluticasone', 'tiotropium', 'glycopyrronium', 'ipratropium', 'salbutamol', 'levosalbutamol',
  'montelukast', 'levocetirizine', 'fexofenadine', 'cetirizine', 'bilastine', 'doxofylline',
  'theophylline', 'acebrophylline', 'deriphyllin', 'prednisolone', 'methylprednisolone',
  'deflazacort', 'hydrocortisone', 'dexamethasone', 'amoxicillin', 'amoxicillin clavulanate',
  'azithromycin', 'clarithromycin', 'doxycycline', 'cefixime', 'cefuroxime', 'cefpodoxime',
  'ceftriaxone', 'levofloxacin', 'moxifloxacin', 'linezolid', 'rifampicin', 'isoniazid',
  'pyrazinamide', 'ethambutol', 'pirfenidone', 'nintedanib', 'paracetamol', 'pantoprazole',
  'rabeprazole', 'domperidone', 'ondansetron', 'ambroxol', 'guaifenesin', 'dextromethorphan',
  'acetylcysteine', 'carbocisteine', 'bromhexine', 'fluticasone nasal spray', 'mometasone',
  'azelastine', 'oxymetazoline', 'aspirin', 'clopidogrel', 'atorvastatin', 'rosuvastatin',
  'metoprolol', 'bisoprolol', 'amlodipine', 'telmisartan', 'losartan', 'furosemide',
  'spironolactone', 'torsemide', 'digoxin', 'warfarin', 'apixaban', 'rivaroxaban', 'metformin',
  'glimepiride', 'vildagliptin', 'sitagliptin', 'dapagliflozin', 'empagliflozin', 'insulin',
  'thyroxine', 'vitamin D3', 'calcium', 'multivitamin', 'oxygen therapy', 'BiPAP', 'CPAP',
  'omalizumab', 'roflumilast', 'ciclesonide', 'beclomethasone', 'umeclidinium', 'vilanterol',
  'indacaterol', 'olodaterol', 'aclidinium', 'terbutaline', 'bambuterol', 'ketotifen',
  'desloratadine', 'loratadine', 'chlorpheniramine', 'hydroxyzine', 'rupatadine', 'olopatadine',
  'fluconazole', 'itraconazole', 'voriconazole', 'oseltamivir', 'nitrofurantoin', 'cotrimoxazole',
  'metronidazole', 'ivermectin', 'albendazole', 'diethylcarbamazine', 'colchicine', 'ivabradine',
  'nitroglycerin', 'isosorbide mononitrate', 'ranolazine', 'trimetazidine', 'ramipril', 'enalapril',
  'sacubitril valsartan', 'carvedilol', 'nebivolol', 'torsemide', 'hydrochlorothiazide',
  'chlorthalidone', 'enoxaparin', 'heparin', 'ticagrelor', 'prasugrel', 'ecosprin', 'sildenafil',
  'bosentan', 'ambrisentan', 'tadalafil',

  // ---- Brand names often dictated in Indian chest clinics ----
  'Foracort', 'Budecort', 'Seroflo', 'Asthalin', 'Levolin', 'Duolin', 'Tiova', 'Combitide',
  'Formonide', 'Synasma', 'Duova', 'Montair', 'Montair LC', 'Montek LC', 'Telekast', 'Monticope',
  'Levocet', 'Allegra', 'Allegra M', 'Bilasure', 'Atarax', 'Doxolin', 'Deriphyllin', 'Phylobid',
  'Unicontin', 'Ab Phylline', 'Omnacortil', 'Wysolone', 'Medrol', 'Defcort', 'Azee', 'Azithral',
  'Augmentin', 'Moxclav', 'Clavam', 'Taxim', 'Zifi', 'Cefakind', 'Levoflox', 'Glevo', 'Moxif',
  'Doxt', 'Ascoril', 'Ascoril LS', 'Alex', 'Benadryl', 'Grilinctus', 'Mucinac', 'Fluticone',
  'Flomist', 'Nasonex', 'Otrivin', 'Azep', 'Pan 40', 'Pantocid', 'Razo', 'Rablet', 'Dolo 650',
  'Crocin', 'Calpol', 'Ecosprin', 'Clopilet', 'Atorva', 'Rosuvas', 'Telma', 'Amlong', 'Metolar',
  'Lasix', 'Dytor', 'Glycomet', 'Thyronorm', 'Eltroxin', 'Shelcal', 'Uprise D3', 'Becosules',
  'Pirfenex', 'Nintib', 'Akt 4', 'Forecox', 'Rotacaps',

  // ---- Allergy ----
  'allergy', 'drug allergy', 'food allergy', 'dust allergy', 'pollen allergy', 'dust mite',
  'skin prick test', 'immunotherapy', 'anaphylaxis', 'angioedema', 'atopic dermatitis', 'eczema',
  'allergic conjunctivitis', 'atopy', 'hay fever', 'aeroallergen',
];

// Ordinary words that must never be "corrected" into a medical word.
const COMMON = new Set(
  (
    'about after again along also always another because before being between body breath ' +
    'breathing bring cannot chest coming could daily doctor during every evening family feeling ' +
    'getting given going having health heart history inside little lungs medicine minutes morning ' +
    'mother months normal nothing number other patient people please pressure problem really ' +
    'reduced report should since sitting sleep small something sometimes still sugar taking ' +
    'tablet tablets there these things think three today tomorrow twice under until walking ' +
    'water weeks where which while without within would years yesterday left right severe mild ' +
    'moderate present absent positive negative history known since increased decreased'
  ).split(' '),
);

const onlyLetters = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

// Sound-alike form: "haemoptysis", "hemoptisis" and "hemo ptysis" come out the same.
function soundKey(text: string): string {
  return onlyLetters(text)
    .replace(/ph/g, 'f')
    .replace(/ae|oe/g, 'e')
    .replace(/ck|q/g, 'k')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c/g, 'k')
    .replace(/x/g, 'ks')
    .replace(/z/g, 's')
    .replace(/y/g, 'i')
    .replace(/h/g, '')
    .replace(/(.)\1+/g, '$1');
}

function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const saved = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = saved;
    }
  }
  return row[b.length];
}

function likeness(a: string, b: string): number {
  if (!a || !b) return 0;
  return 1 - editDistance(a, b) / Math.max(a.length, b.length);
}

const ALL_TERMS = [...new Map([...TERMS, ...MORE_TERMS].map((term) => [term.toLowerCase(), term])).values()];

const INDEX = ALL_TERMS.map((term) => ({ term, plain: onlyLetters(term), sound: soundKey(term) }));
const EXACT = new Map(INDEX.map((entry) => [entry.plain, entry.term]));

/** Closest clinic word for a heard phrase, or null when nothing is close enough. */
function closestTerm(phrase: string): string | null {
  const plain = onlyLetters(phrase);
  // Split by the voice typing: "honey combing" -> "honeycombing"
  if (phrase.includes(' ') && EXACT.has(plain)) {
    return EXACT.get(plain) ?? null;
  }
  if (plain.length < 6 || EXACT.has(plain) || COMMON.has(plain) || /\d/.test(plain)) {
    return null;
  }
  const sound = soundKey(phrase);
  let best: string | null = null;
  let bestScore = 0;
  for (const entry of INDEX) {
    // quick skip: lengths too different to be the same word
    if (Math.abs(entry.plain.length - plain.length) > Math.max(3, plain.length * 0.3)) continue;
    const score = Math.max(likeness(plain, entry.plain), likeness(sound, entry.sound));
    if (score > bestScore) {
      bestScore = score;
      best = entry.term;
    }
  }
  const needed = plain.length >= 10 ? 0.8 : 0.84;
  if (bestScore < needed || !best) {
    return null;
  }
  // Only singular / plural differs ("lobes" / "lobe"): keep what the doctor said.
  const bestPlain = onlyLetters(best);
  // "advised" -> "advice": a word ending in -ed / -ing / -ly only matches a term with that ending
  const ending = plain.match(/(?:ed|ing|ly)$/)?.[0];
  if (ending && !bestPlain.endsWith(ending)) {
    return null;
  }
  if (bestPlain + 's' === plain || plain + 's' === bestPlain || bestPlain + 'es' === plain) {
    return null;
  }
  return best;
}

/** Small words that change the meaning or join phrases; never part of a fixed word. */
const KEEP = new Set(
  'no not nil non with without on of in at to for from and or the a an is was has had by as'.split(' '),
);

function canJoin(group: string[]): boolean {
  const first = onlyLetters(group[0]);
  const last = onlyLetters(group[group.length - 1]);
  return (
    !KEEP.has(first) &&
    !KEEP.has(last) &&
    first.length > 2 &&
    last.length > 2 &&
    group.every((word) => !EXACT.has(onlyLetters(word)) && !COMMON.has(onlyLetters(word)))
  );
}

/**
 * "bronco ectasis, hemoptisis since 3 days" -> "bronchiectasis, haemoptysis since 3 days".
 * Tries three, two, then one word at a time, so split words are joined back.
 */
export function fixMedicalWords(text: string): string {
  return text
    .split(/([,.;\n]+)/) // keep commas/full stops; fix each part on its own
    .map((part) => {
      if (/^[,.;\n]+$/.test(part)) return part;
      const words = part.split(/\s+/).filter(Boolean);
      const out: string[] = [];
      for (let i = 0; i < words.length; ) {
        let replaced = false;
        for (let size = Math.min(3, words.length - i); size >= 1; size--) {
          const group = words.slice(i, i + size);
          // Joining words must never swallow a real word: "no chest pain" stays as it is
          // (dropping "no" would turn the finding around).
          if (size > 1 && !canJoin(group)) continue;
          const term = closestTerm(group.join(' '));
          if (term) {
            out.push(term);
            i += size;
            replaced = true;
            break;
          }
        }
        if (!replaced) {
          out.push(words[i]);
          i += 1;
        }
      }
      return (part.match(/^\s*/)?.[0] ? ' ' : '') + out.join(' ');
    })
    .join('');
}
