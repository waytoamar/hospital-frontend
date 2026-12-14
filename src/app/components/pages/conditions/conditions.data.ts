// Public pages about the diseases the clinic treats (/conditions/...).
// Plain, general information for patients. Each page ends with "book a visit",
// it never replaces a consultation. Edit text here; the pages update by themselves.

export interface Condition {
  slug: string;
  name: string;
  icon: string;
  /** One line for the list page and Google's description */
  summary: string;
  about: string;
  symptoms: string[];
  tests: string[];
  care: string[];
  seeDoctor: string[];
}

export const CONDITIONS: Condition[] = [
  {
    slug: 'asthma',
    name: 'Asthma',
    icon: '🫁',
    summary: 'Wheezing, breathlessness and night cough. Asthma treatment and inhaler care in Chhindwara.',
    about:
      'Asthma is a long-term condition in which the air tubes of the lungs become swollen and narrow, especially after dust, smoke, cold air, infections or exercise. With the right inhalers most people with asthma live a normal, active life.',
    symptoms: [
      'Wheezing or a whistling sound while breathing',
      'Breathlessness, chest tightness',
      'Cough, often at night or early morning',
      'Symptoms that come and go, worse with dust, smoke or cold',
    ],
    tests: ['Spirometry / Pulmonary Function Test (PFT)', 'Peak flow measurement', 'Chest X-ray', 'Blood eosinophils and IgE when needed'],
    care: [
      'Controller and reliever inhalers, with the correct technique taught in the clinic',
      'A written asthma action plan for bad days',
      'Finding and avoiding triggers (dust, smoke, pets, pollen)',
      'Regular review to step the treatment up or down',
    ],
    seeDoctor: ['Breathlessness while talking or at rest', 'Reliever inhaler needed many times a day', 'Lips turning blue'],
  },
  {
    slug: 'copd',
    name: 'COPD',
    icon: '🌫️',
    summary: 'Long-term cough and breathlessness from smoking or smoke exposure. COPD care in Chhindwara.',
    about:
      'Chronic Obstructive Pulmonary Disease (COPD) is a long-term lung disease, mostly caused by smoking, biomass (chulha) smoke or dust at work. The air tubes narrow and the lungs lose their stretch, so breathing becomes harder over the years. Early treatment slows it down.',
    symptoms: ['Breathlessness on walking or climbing stairs', 'Daily cough with sputum', 'Frequent chest infections', 'Tiredness'],
    tests: ['Spirometry / PFT', 'Chest X-ray or HRCT chest', 'Oxygen saturation, 6-minute walk test', 'Arterial blood gas when needed'],
    care: [
      'Long-acting inhalers and nebulisation',
      'Stopping smoking and avoiding smoke',
      'Vaccines against flu and pneumonia',
      'Breathing exercises and pulmonary rehabilitation, home oxygen when needed',
    ],
    seeDoctor: ['Sudden increase in breathlessness', 'Change in sputum colour with fever', 'Drowsiness or confusion'],
  },
  {
    slug: 'tuberculosis',
    name: 'Tuberculosis (TB)',
    icon: '🦠',
    summary: 'Cough for more than 2 weeks, fever and weight loss. TB testing and treatment in Chhindwara.',
    about:
      'Tuberculosis is an infection, usually of the lungs, that spreads through the air when a person with TB coughs. It is fully curable when the complete course of medicines is taken without missing doses.',
    symptoms: ['Cough for more than 2 weeks', 'Evening fever and night sweats', 'Weight loss and loss of appetite', 'Blood in sputum'],
    tests: ['Sputum test (CBNAAT / TrueNat / smear)', 'Chest X-ray', 'CT scan or biopsy for TB outside the lungs'],
    care: [
      'Standard anti-TB treatment for the full course',
      'Regular follow-up and liver function checks',
      'Testing of family members',
      'Good nutrition during treatment',
    ],
    seeDoctor: ['Cough with blood', 'Yellow eyes or vomiting while on TB medicines', 'Breathlessness or chest pain'],
  },
  {
    slug: 'allergy',
    name: 'Allergy & Allergic Rhinitis',
    icon: '🤧',
    summary: 'Sneezing, running nose, itchy eyes and skin allergy. Allergy testing and treatment in Chhindwara.',
    about:
      'An allergy is the body over-reacting to harmless things such as dust mites, pollen, mould, pets or some foods. In the nose it causes allergic rhinitis; it can also cause asthma, hives (urticaria) and eczema.',
    symptoms: ['Repeated sneezing, running or blocked nose', 'Itchy, watery eyes', 'Itchy skin rashes or hives', 'Cough or wheeze with dust or smoke'],
    tests: ['Skin prick test', 'Blood IgE and specific IgE', 'Absolute eosinophil count'],
    care: [
      'Nasal sprays and anti-allergy tablets',
      'Avoiding the allergens found on testing',
      'Allergen immunotherapy for suitable patients',
      'Treating asthma when nose and chest allergy come together',
    ],
    seeDoctor: ['Swelling of lips, tongue or throat', 'Breathing difficulty after food, a sting or a medicine'],
  },
  {
    slug: 'sleep-apnoea',
    name: 'Sleep Apnoea & Snoring',
    icon: '😴',
    summary: 'Loud snoring, choking at night and daytime sleepiness. Sleep study and care in Chhindwara.',
    about:
      'In obstructive sleep apnoea the throat closes again and again during sleep, so breathing stops for a few seconds many times a night. It is linked with high BP, sugar, heart problems and road accidents from sleepiness.',
    symptoms: ['Loud snoring', 'Breathing pauses or choking during sleep', 'Morning headache', 'Feeling sleepy or tired during the day'],
    tests: ['Sleep study (polysomnography)', 'Overnight oximetry'],
    care: ['CPAP therapy', 'Weight reduction', 'Sleeping on the side', 'Treating nose blockage'],
    seeDoctor: ['Falling asleep while driving or at work', 'Snoring with high BP that is hard to control'],
  },
  {
    slug: 'ild',
    name: 'Interstitial Lung Disease (ILD)',
    icon: '🫧',
    summary: 'Dry cough and slowly increasing breathlessness from lung fibrosis. ILD care in Chhindwara.',
    about:
      'ILD is a group of diseases in which the lung tissue becomes swollen and scarred (fibrosis), so oxygen passes less easily into the blood. Causes include joint diseases, dust, bird or mould exposure, some medicines, and sometimes no clear cause.',
    symptoms: ['Dry cough', 'Breathlessness that slowly increases', 'Tiredness', 'Club-shaped finger tips'],
    tests: ['HRCT chest', 'Pulmonary function test and DLCO', '6-minute walk test', 'Blood tests for joint and autoimmune diseases'],
    care: ['Anti-fibrotic or anti-inflammatory medicines as suited', 'Oxygen when needed', 'Pulmonary rehabilitation', 'Vaccines and regular follow-up'],
    seeDoctor: ['Breathlessness getting worse over weeks', 'Oxygen level below 94% at rest'],
  },
  {
    slug: 'pneumonia-bronchiectasis',
    name: 'Pneumonia & Bronchiectasis',
    icon: '🌡️',
    summary: 'Fever with cough and sputum, or repeated chest infections. Pneumonia and bronchiectasis care in Chhindwara.',
    about:
      'Pneumonia is an infection of the lungs with fever, cough and breathlessness. Bronchiectasis is a long-term widening of the air tubes, often after old TB or severe infections, which leads to daily sputum and repeated chest infections.',
    symptoms: ['Fever with cough and yellow or green sputum', 'Chest pain on breathing', 'Breathlessness', 'Repeated chest infections every year'],
    tests: ['Chest X-ray', 'HRCT chest', 'Sputum culture', 'Blood tests'],
    care: ['Right antibiotics for the right germ', 'Chest physiotherapy and airway clearance', 'Nebulisation', 'Vaccines to prevent infections'],
    seeDoctor: ['High fever with breathlessness', 'Confusion or very low oxygen', 'Coughing blood'],
  },
];
