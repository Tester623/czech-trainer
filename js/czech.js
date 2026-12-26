// Czech grammar helpers: cases, prepositions, adjective endings, declension patterns.

export const CASES = {
  1: { cz: 'nominativ', ru: 'именительный', q: 'kdo? co?' },
  2: { cz: 'genitiv', ru: 'родительный', q: 'koho? čeho?' },
  3: { cz: 'dativ', ru: 'дательный', q: 'komu? čemu?' },
  4: { cz: 'akuzativ', ru: 'винительный', q: 'koho? co?' },
  5: { cz: 'vokativ', ru: 'звательный', q: 'oslovení: hej, …!' },
  6: { cz: 'lokál', ru: 'предложный', q: 'o kom? o čem?' },
  7: { cz: 'instrumentál', ru: 'творительный', q: 'kým? čím?' },
};

export function caseLabel(nums) {
  if (!nums || !nums.length) return '';
  return nums.map(n => n + '.').join(' / ') + ' pád';
}

export const GENDER = {
  'm-an': 'м. р. одуш.', 'm-in': 'м. р. неодуш.', 'f': 'ж. р.', 'n': 'ср. р.',
  'm-an-p': 'м. р., только мн.', 'm-in-p': 'м. р., только мн.', 'f-p': 'ж. р., только мн.', 'n-p': 'ср. р., только мн.',
};
export const ASPECT = { impf: 'несов.', pf: 'сов.', both: 'двувид.' };
export const POS = {
  noun: 'сущ.', verb: 'глаг.', adj: 'прил.', adv: 'нар.', pron: 'мест.', num: 'числ.',
  prep: 'предл.', conj: 'союз', particle: 'част.', det: 'мест.',
};

// What each preposition demands, with the question it answers.
export const PREP_INFO = {
  bez: '2. pád — без кого/чего', během: '2. pád — во время', do: '2. pád — куда (внутрь), до',
  kolem: '2. pád — вокруг, мимо; около, примерно (kolem pěti hodin)', okolo: '2. pád — вокруг', kromě: '2. pád — кроме', od: '2. pád — от',
  podle: '2. pád — по, согласно', u: '2. pád — у, возле', vedle: '2. pád — рядом с', z: '2. pád — из, с',
  uprostřed: '2. pád — посреди', podél: '2. pád — вдоль', blízko: '2. pád — близко от',
  ohledně: '2. pád — относительно', pomocí: '2. pád — с помощью', včetně: '2. pád — включая',
  místo: '2. pád — вместо', namísto: '2. pád — вместо', poblíž: '2. pád — возле',
  k: '3. pád — к кому/чему', kvůli: '3. pád — из-за', díky: '3. pád — благодаря', proti: '3. pád — против',
  naproti: '3. pád — напротив', vůči: '3. pád — по отношению к', oproti: '3. pád — в сравнении с',
  navzdory: '3. pád — вопреки',
  pro: '4. pád — для; за (jít pro vodu — сходить за водой)', přes: '4. pád — через; несмотря на (přes všechno); свыше (přes sto lidí)', skrz: '4. pád — сквозь', mimo: '4. pád — кроме, вне',
  při: '6. pád — при',
  s: '7. pád — с кем/чем · 2. pád — с (поверхности, книжн.: s kopce)',
  na: '4. pád — куда? (na stůl); на срок/для чего (na týden, na oběd); при глаголах (čekat na, myslet na) · 6. pád — где? (na stole); при глаголах (záležet na, pracovat na)',
  v: '6. pád — где? (v Praze); когда? (v říjnu, v zimě, v poslední době) · 4. pád — когда? день недели (v sobotu); во что (věřit v Boha)',
  o: '6. pád — о ком/чём; когда? (o víkendu, o prázdninách) · 4. pád — о что / за что (opřít se o zeď, starat se o, prosit o); на сколько (o hodinu později)',
  po: '6. pád — после, по (po obědě, po městě) · 4. pád — до (po kolena); в течение (po celý rok)',
  za: '7. pád — где? за (za domem); к кому (jít za doktorem) · 4. pád — куда? за; через (za týden); за что (děkovat za, platit za) · 2. pád — во времена (za války)',
  před: '7. pád — где? перед; назад (před rokem); от чего (chránit před) · 4. pád — куда? перед',
  nad: '7. pád — где? над · 4. pád — куда? над',
  pod: '7. pád — где? под · 4. pád — куда? под',
  mezi: '7. pád — где? между · 4. pád — куда? между',
};
const PREP_ALIAS = { ke: 'k', ku: 'k', se: 's', ze: 'z', ve: 'v', beze: 'bez', ode: 'od', přede: 'před', nade: 'nad', pode: 'pod' };
export function prepInfo(p) { return PREP_INFO[PREP_ALIAS[p] || p] || ''; }

// Phrases for the "constructor" drill: preposition + case + hint.
export const CONSTRUCT = [
  { p: 's', c: 7, hint: 'с кем? с чем?' }, { p: 'bez', c: 2, hint: 'без кого? без чего?' },
  { p: 'do', c: 2, hint: 'куда? (внутрь)' }, { p: 'k', c: 3, hint: 'к кому? к чему?' },
  { p: 'pro', c: 4, hint: 'для кого? для чего?' }, { p: 'o', c: 6, hint: 'о ком? о чём? (mluvit o)' },
  { p: 'v', c: 6, hint: 'где? (в)' }, { p: 'na', c: 6, hint: 'где? (на)' }, { p: 'na', c: 4, hint: 'куда? (на)' },
  { p: 'před', c: 7, hint: 'где? (перед)' }, { p: 'za', c: 7, hint: 'где? (за)' }, { p: 'u', c: 2, hint: 'у кого? у чего?' },
  { p: 'z', c: 2, hint: 'откуда? (из)' }, { p: 'kvůli', c: 3, hint: 'из-за кого? из-за чего?' },
  { p: 'po', c: 6, hint: 'после чего? / по чему? (po městě)' }, { p: 'mezi', c: 7, hint: 'где? (между) — мн. ч.' , pl: true },
  { p: 'přes', c: 4, hint: 'через что?' }, { p: 'proti', c: 3, hint: 'против кого? чего?' },
  { p: 'od', c: 2, hint: 'от кого? от чего?' }, { p: 'při', c: 6, hint: 'при чём?' },
  { p: 'díky', c: 3, hint: 'благодаря кому? чему?' }, { p: 'pod', c: 7, hint: 'где? (под)' },
];

// "Which case after this preposition?" questions; ambiguous ones get a context question.
export const PREP_Q = [
  ['bez', 2], ['během', 2], ['do', 2], ['kolem', 2], ['kromě', 2], ['od', 2], ['podle', 2], ['u', 2],
  ['vedle', 2], ['z', 2], ['uprostřed', 2], ['včetně', 2], ['místo', 2], ['ohledně', 2], ['pomocí', 2],
  ['k', 3], ['kvůli', 3], ['díky', 3], ['proti', 3], ['naproti', 3], ['vůči', 3], ['oproti', 3], ['navzdory', 3],
  ['pro', 4], ['přes', 4], ['mimo', 4], ['při', 6], ['s', 7],
  ['na', 4, 'куда? (položit ___ stůl)'], ['na', 6, 'где? (ležet ___ stole)'],
  ['v', 6, 'где? (bydlet ___ Praze)'], ['v', 4, 'когда? день недели (___ sobotu)'],
  ['o', 6, 'о ком/чём? (mluvit ___ …)'], ['o', 4, 'opřít se ___ zeď'],
  ['po', 6, 'после чего? (___ obědě)'], ['za', 7, 'где? (___ domem)'], ['za', 4, 'через (время): ___ týden'],
  ['před', 7, 'где? (___ domem) / назад (___ rokem)'], ['před', 4, 'куда? (postavit se ___ …)'],
  ['nad', 7, 'где? (___ stolem)'], ['pod', 7, 'где? (___ stolem)'], ['pod', 4, 'куда? (spadnout ___ stůl)'],
  ['mezi', 7, 'где? (___ stromy)'], ['mezi', 4, 'куда? (sednout si ___ …)'],
];

// Vocalised forms: s → se, v → ve, k → ke, z → ze before hard-to-pronounce clusters.
export function vocalize(p, next) {
  const n = (next || '').toLowerCase();
  const C = '[bcčdďfghjklmnňpqrřsštťvwxzž]';
  const sib = /^[szšž]/.test(n);
  if (p === 's' && (sib || /^mn/.test(n))) return 'se';                         // se sestrou, se ženou, se mnou
  if (p === 'z' && (sib || /^(lv|ps|dn|mn)/.test(n))) return 'ze';             // ze školy, ze života, ze lva
  if (p === 'v' && (/^[vf]/.test(n) || /^(druh|dvo|dvě|dva)/.test(n) || new RegExp('^[szšžc]' + C).test(n) && !/^sr/.test(n) || /^(tř|tm|čt|mn)/.test(n))) return 've';  // ve vodě, ve škole, ve třídě
  if (p === 'k' && (/^[kg]/.test(n) || new RegExp('^[szšž]' + C).test(n) || /^(mn|vš|ps)/.test(n))) return 'ke';  // ke stolu, ke snídani, ke mně
  return p;
}

// Adjective endings (regular hard -ý and soft -í types). Gender keys: Ma Mi F N.
const HARD = {
  '1s': { Ma: 'ý', Mi: 'ý', F: 'á', N: 'é' }, '2s': { Ma: 'ého', Mi: 'ého', F: 'é', N: 'ého' },
  '3s': { Ma: 'ému', Mi: 'ému', F: 'é', N: 'ému' }, '4s': { Ma: 'ého', Mi: 'ý', F: 'ou', N: 'é' },
  '6s': { Ma: 'ém', Mi: 'ém', F: 'é', N: 'ém' }, '7s': { Ma: 'ým', Mi: 'ým', F: 'ou', N: 'ým' },
  '1p': { Ma: '*', Mi: 'é', F: 'é', N: 'á' }, '2p': { Ma: 'ých', Mi: 'ých', F: 'ých', N: 'ých' },
  '3p': { Ma: 'ým', Mi: 'ým', F: 'ým', N: 'ým' }, '4p': { Ma: 'é', Mi: 'é', F: 'é', N: 'á' },
  '6p': { Ma: 'ých', Mi: 'ých', F: 'ých', N: 'ých' }, '7p': { Ma: 'ými', Mi: 'ými', F: 'ými', N: 'ými' },
};
const SOFT = {
  '1s': { Ma: 'í', Mi: 'í', F: 'í', N: 'í' }, '2s': { Ma: 'ího', Mi: 'ího', F: 'í', N: 'ího' },
  '3s': { Ma: 'ímu', Mi: 'ímu', F: 'í', N: 'ímu' }, '4s': { Ma: 'ího', Mi: 'í', F: 'í', N: 'í' },
  '6s': { Ma: 'ím', Mi: 'ím', F: 'í', N: 'ím' }, '7s': { Ma: 'ím', Mi: 'ím', F: 'í', N: 'ím' },
  '1p': { Ma: 'í', Mi: 'í', F: 'í', N: 'í' }, '2p': { Ma: 'ích', Mi: 'ích', F: 'ích', N: 'ích' },
  '3p': { Ma: 'ím', Mi: 'ím', F: 'ím', N: 'ím' }, '4p': { Ma: 'í', Mi: 'í', F: 'í', N: 'í' },
  '6p': { Ma: 'ích', Mi: 'ích', F: 'ích', N: 'ích' }, '7p': { Ma: 'ími', Mi: 'ími', F: 'ími', N: 'ími' },
};

export function genderKey(g) {
  if (!g) return null;
  if (g.startsWith('m-an')) return 'Ma';
  if (g.startsWith('m-in')) return 'Mi';
  if (g.startsWith('f')) return 'F';
  if (g.startsWith('n')) return 'N';
  return null;
}

// word: {w, a: 'h'|'s', np}; c: 1..7; num: 's'|'p'
export function adjForm(word, c, num, gk) {
  const cc = c === 5 ? 1 : c;
  const stem = word.w.slice(0, -1);
  const table = word.a === 'h' ? HARD : SOFT;
  const end = table[cc + num][gk];
  if (end === '*') return word.np || stem + 'í';
  return stem + end;
}

// Noun table index: sg 1..7 → 0..6, pl → 7..13
export function nounForm(word, c, num) {
  if (!word.f) return '';
  const v = word.f[(c - 1) + (num === 'p' ? 7 : 0)] || '';
  return v.split('/')[0];
}

export function pluralOnly(word) { return (word.g || '').endsWith('-p'); }

export const PATTERNS = {
  'pán': 'м. р. одуш., твёрдый', 'muž': 'м. р. одуш., мягкий', 'předseda': 'м. р. одуш. на -a',
  'soudce': 'м. р. одуш. на -ce', 'hrad': 'м. р. неодуш., твёрдый', 'stroj': 'м. р. неодуш., мягкий',
  'žena': 'ж. р. на -a', 'růže': 'ж. р. на -e/-ě', 'píseň': 'ж. р. на согласный (род. -e)',
  'kost': 'ж. р. на согласный (род. -i)', 'město': 'ср. р. на -o', 'moře': 'ср. р. на -e',
  'kuře': 'ср. р. на -e (род. -ete)', 'stavení': 'ср. р. на -í', 'muzeum': 'ср. р. на -um',
};

// Comparison that tolerates case and surrounding spaces but not missing diacritics.
export function sameAnswer(a, b) {
  const n = s => (s || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return n(a) === n(b);
}
export function stripDiacritics(s) {
  return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
}
