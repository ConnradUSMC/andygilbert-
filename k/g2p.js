// Turns English text into the phonemes the Kokoro voices were trained on.
// A JavaScript port of the core of misaki (https://github.com/hexgrad/misaki,
// Apache License 2.0, see LICENSE-misaki.txt): its pronunciation dictionaries,
// suffix rules (-s, -ed, -ing), stress rules and eSpeak fallback mapping.
// misaki tags parts of speech with spaCy; that is too large for a phone, so a
// small set of rules below picks between words that have two pronunciations
// ("read", "live", "close", "record"...).

const PUNCTS = new Set(';:,.!?—…"“”');
const NON_QUOTE_PUNCTS = new Set(';:,.!?—…');
const SUBTOKEN_JUNKS = new Set("',-._‘’/");
const CONSONANTS = new Set('bdfhjklmnpstvwzðŋɡɹɾʃʒʤʧθ');
const US_TAUS = new Set('AIOWYiuæɑəɛɪɹʊʌ');
const DIPHTHONGS = new Set('AIOQWYʤʧ');
const VOWELS = new Set('AIOQWYaiuæɑɒɔəɛɜɪʊʌᵻ');
const PRIMARY = 'ˈ', SECONDARY = 'ˌ';
const SYMBOLS = { '%': 'percent', '&': 'and', '+': 'plus', '@': 'at' };
const ORDINALS = new Set(['st', 'nd', 'rd', 'th']);
const isLexWord = w => /^[A-Za-z'-]+$/.test(w);
const isAlpha = w => /^\p{L}+$/u.test(w);
const lower = w => w.toLowerCase();
const upper = w => w.toUpperCase();
const capitalize = w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

let golds = null, silvers = null;

function grow(d) {
  const e = {};
  for (const [k, v] of Object.entries(d)) {
    if (k.length < 2) continue;
    if (k === lower(k)) { if (k !== capitalize(k)) e[capitalize(k)] = v; }
    else if (k === capitalize(lower(k))) e[lower(k)] = v;
  }
  return Object.assign(e, d);
}

export async function loadLexicon(base) {
  if (golds) return;
  const [g, s] = await Promise.all(['us_gold.json', 'us_silver.json'].map(async f => {
    const r = await fetch(base + f);
    if (!r.ok) throw new Error('Could not load the pronunciation dictionary (' + r.status + ').');
    return r.json();
  }));
  golds = grow(g); silvers = grow(s);
}

function applyStress(ps, stress) {
  const restress = ps => {
    const ips = [...ps].map((p, i) => [i, p]);
    for (let i = 0; i < ips.length; i++) {
      const p = ips[i][1];
      if (p === PRIMARY || p === SECONDARY) {
        const j = ips.slice(i).find(([, v]) => VOWELS.has(v));
        if (j) ips[i] = [j[0] - 0.5, p];
      }
    }
    return ips.sort((a, b) => a[0] - b[0]).map(x => x[1]).join('');
  };
  if (ps == null || stress == null) return ps;
  const has = c => ps.includes(c), noStress = !has(PRIMARY) && !has(SECONDARY);
  const anyVowel = () => [...ps].some(c => VOWELS.has(c));
  if (stress < -1) return ps.replaceAll(PRIMARY, '').replaceAll(SECONDARY, '');
  if (stress === -1 || ((stress === 0 || stress === -0.5) && has(PRIMARY)))
    return ps.replaceAll(SECONDARY, '').replaceAll(PRIMARY, SECONDARY);
  if ((stress === 0 || stress === 0.5 || stress === 1) && noStress) return anyVowel() ? restress(SECONDARY + ps) : ps;
  if (stress >= 1 && !has(PRIMARY) && has(SECONDARY)) return ps.replaceAll(SECONDARY, PRIMARY);
  if (stress > 1 && noStress) return anyVowel() ? restress(PRIMARY + ps) : ps;
  return ps;
}

function parentTag(tag) {
  if (!tag) return tag;
  if (tag.startsWith('VB')) return 'VERB';
  if (tag.startsWith('NN')) return 'NOUN';
  if (tag.startsWith('ADV') || tag.startsWith('RB')) return 'ADV';
  if (tag.startsWith('ADJ') || tag.startsWith('JJ')) return 'ADJ';
  return tag;
}

function getNNP(word) {
  const ps = [];
  for (const c of word) if (isAlpha(c)) { const p = golds[upper(c)]; if (p == null) return null; ps.push(p); }
  const s = applyStress(ps.join(''), 0), k = s.lastIndexOf(SECONDARY);
  return k < 0 ? s : s.slice(0, k) + PRIMARY + s.slice(k + 1);
}

function isKnown(word) {
  if (word in golds || word in SYMBOLS || word in silvers) return true;
  if (!isAlpha(word) || !isLexWord(word)) return false;
  if (word.length === 1) return true;
  if (word === upper(word) && lower(word) in golds) return true;
  return word.slice(1) === upper(word.slice(1));
}

function lookup(word, tag, stress, ctx) {
  let isNNP = false;
  if (word === upper(word) && !(word in golds)) word = lower(word);
  let ps = golds[word];
  if (ps == null) ps = silvers[word];
  if (ps && typeof ps === 'object') {
    if (ctx && ctx.futureVowel == null && 'None' in ps) tag = 'None';
    else if (!(tag in ps)) tag = parentTag(tag);
    ps = ps[tag] !== undefined ? ps[tag] : ps.DEFAULT;
  }
  if (ps == null) { ps = getNNP(word); return ps; }
  return applyStress(ps, stress);
}

function specialCase(word, tag, stress, ctx) {
  if (word in SYMBOLS) return lookup(SYMBOLS[word], null, null, ctx);
  if (/\./.test(word.replace(/^\.+|\.+$/g, '')) && isAlpha(word.replace(/\./g, '')) && Math.max(...word.split('.').map(s => s.length)) < 3) return getNNP(word);
  if (word === 'a' || (word === 'A' && tag === 'DT')) return 'ɐ';
  if (word === 'am' || word === 'Am' || word === 'AM') {
    if (ctx.futureVowel == null || word !== 'am' || (stress && stress > 0)) return golds.am;
    return 'ɐm';
  }
  if (word === 'an' || word === 'An' || word === 'AN') return 'ɐn';
  if (word === 'I' && tag === 'PRP') return SECONDARY + 'I';
  if ((word === 'by' || word === 'By') && tag === 'RB') return 'bˈI';
  if (word === 'to' || word === 'To') return ctx.futureVowel == null ? golds.to : ctx.futureVowel ? 'tʊ' : 'tə';
  if (word === 'the' || word === 'The') return ctx.futureVowel === true ? 'ði' : 'ðə';
  if (/^vs\.?$/i.test(word) && tag === 'IN') return lookup('versus', null, null, ctx);
  if (word === 'used' || word === 'Used' || word === 'USED') return ctx.futureTo && tag === 'VBD' ? golds.used.VBD : golds.used.DEFAULT;
  return null;
}

const sfx = stem => !stem ? null : /[ptkfθ]$/.test(stem) ? stem + 's' : /[szʃʒʧʤ]$/.test(stem) ? stem + 'ᵻz' : stem + 'z';
function stemS(word, tag, stress, ctx) {
  let stem;
  if (word.length > 2 && word.endsWith('s') && !word.endsWith('ss') && isKnown(word.slice(0, -1))) stem = word.slice(0, -1);
  else if ((word.endsWith("'s") || (word.length > 4 && word.endsWith('es'))) && isKnown(word.slice(0, -2))) stem = word.slice(0, -2);
  else if (word.length > 4 && word.endsWith('ies') && isKnown(word.slice(0, -3) + 'y')) stem = word.slice(0, -3) + 'y';
  else return null;
  return sfx(lookup(stem, tag, stress, ctx));
}
function ed(stem) {
  if (!stem) return null;
  if (/[pkfθʃsʧ]$/.test(stem)) return stem + 't';
  if (stem.endsWith('d')) return stem + 'ᵻd';
  if (!stem.endsWith('t')) return stem + 'd';
  if (stem.length < 2) return stem + 'ɪd';
  if (US_TAUS.has(stem[stem.length - 2])) return stem.slice(0, -1) + 'ɾᵻd';
  return stem + 'ᵻd';
}
function stemEd(word, tag, stress, ctx) {
  let stem;
  if (word.endsWith('d') && !word.endsWith('dd') && isKnown(word.slice(0, -1))) stem = word.slice(0, -1);
  else if (word.endsWith('ed') && !word.endsWith('eed') && isKnown(word.slice(0, -2))) stem = word.slice(0, -2);
  else return null;
  return ed(lookup(stem, tag || 'VBD', stress, ctx));
}
function ing(stem) {
  if (!stem) return null;
  if (stem.length > 1 && stem.endsWith('t') && US_TAUS.has(stem[stem.length - 2])) return stem.slice(0, -1) + 'ɾɪŋ';
  return stem + 'ɪŋ';
}
function stemIng(word, tag, stress, ctx) {
  let stem;
  if (word.endsWith('ing') && isKnown(word.slice(0, -3))) stem = word.slice(0, -3);
  else if (word.endsWith('ing') && isKnown(word.slice(0, -3) + 'e')) stem = word.slice(0, -3) + 'e';
  else if (/([bcdgklmnprstvxz])\1ing$|cking$/.test(word) && isKnown(word.slice(0, -4))) stem = word.slice(0, -4);
  else return null;
  return ing(lookup(stem, tag || 'VBG', stress, ctx));
}

function getWord(word, tag, stress, ctx) {
  let ps = specialCase(word, tag, stress, ctx);
  if (ps != null) return ps;
  if (isKnown(word)) return lookup(word, tag, stress, ctx);
  if (word.endsWith("s'") && isKnown(word.slice(0, -2) + "'s")) return lookup(word.slice(0, -2) + "'s", tag, stress, ctx);
  if (word.endsWith("'") && isKnown(word.slice(0, -1))) return lookup(word.slice(0, -1), tag, stress, ctx);
  return stemS(word, tag, stress, ctx) ?? stemEd(word, tag, stress, ctx) ?? stemIng(word, tag, stress == null ? 0.5 : stress, ctx);
}

// numbers → words
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function cardinal(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
  if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' and ' + cardinal(n % 100) : '');
  for (const [v, w] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']])
    if (n >= v) { const r = n % v; return cardinal(Math.floor(n / v)) + ' ' + w + (r ? (r < 100 ? ' and ' : ' ') + cardinal(r) : ''); }
  return String(n);
}
const ORD = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
function ordinal(n) {
  const w = cardinal(n).split(' '), l = w.pop();
  return [...w, ORD[l] || (l.endsWith('y') ? l.slice(0, -1) + 'ieth' : l + 'th')].join(' ');
}
function year(n) {
  if (n % 1000 < 10 && n >= 2000) return cardinal(n);
  const a = Math.floor(n / 100), b = n % 100;
  return cardinal(a) + ' ' + (b === 0 ? 'hundred' : b < 10 ? 'oh ' + ONES[b] : cardinal(b));
}
function numberWords(word) {
  const m = /^(-?)([\d,]*\.?\d+)(st|nd|rd|th|s|'s)?$/.exec(word);
  if (!m) return null;
  const [, neg, num, suf] = m, out = [];
  if (neg) out.push('minus');
  if (num.includes('.')) {
    const [i, f] = num.split('.');
    if (i) out.push(cardinal(parseInt(i.replace(/,/g, ''), 10)));
    out.push('point', ...[...f].map(d => ONES[+d]));
  } else {
    const n = parseInt(num.replace(/,/g, ''), 10);
    if (!Number.isFinite(n) || n > 1e15) return [...num].filter(c => /\d/.test(c)).map(d => ONES[+d]).join(' ');
    if (ORDINALS.has(suf)) out.push(ordinal(n));
    else if (/^\d{4}$/.test(num) && n >= 1100 && n < 2100 && !neg) out.push(year(n));
    else out.push(cardinal(n));
  }
  let s = out.join(' ');
  if (suf === 's' || suf === "'s") s = s.endsWith('y') ? s.slice(0, -1) + 'ies' : s + 's';
  return s;
}
function getNumber(word) {
  const words = numberWords(word);
  if (!words) return null;
  const ps = [];
  for (const w of words.split(' ')) {
    const p = w === 'and' ? 'ænd' : getWord(w, null, w === 'point' ? -2 : null, {}) ;
    if (p == null) return null;
    ps.push(w === 'and' ? 'ən' : p);
  }
  return ps.join(' ');
}

function lexicon(text, tag, ctx) {
  const word = text.replace(/[‘’]/g, "'").normalize('NFKC');
  const stress = word === lower(word) ? null : word === upper(word) ? 2 : 0.5;
  let ps = getWord(word, tag, stress, ctx);
  if (ps != null) return ps;
  if (/\d/.test(word)) return getNumber(word);
  if (!isLexWord(word)) return null;
  if (word !== lower(word) && (word === upper(word) || word.slice(1) === lower(word.slice(1)))) return getWord(lower(word), tag, stress, ctx);
  return null;
}

// eSpeak output → misaki's symbols (the same table misaki uses)
const E2M = [['ʔn̩', 'tn'], ['ʔn', 'tn'], ['ʔ', 't'], ['aɪ', 'I'], ['aʊ', 'W'], ['dʒ', 'ʤ'], ['eɪ', 'A'], ['tʃ', 'ʧ'], ['ɔɪ', 'Y'],
  ['ʲo', 'jo'], ['ʲə', 'jə'], ['ʲ', ''], ['ɚ', 'əɹ'], ['r', 'ɹ'], ['x', 'k'], ['ç', 'k'], ['ɐ', 'ə'], ['ɬ', 'l'], ['̃', ''], ['e', 'A']];
export function espeakToMisaki(ps) {
  for (const [a, b] of E2M) ps = ps.replaceAll(a, b);
  ps = ps.replace(/(\S)̩/g, 'ᵊ$1').replaceAll('̩', '');
  ps = ps.replaceAll('oʊ', 'O').replaceAll('ɜːɹ', 'ɜɹ').replaceAll('ɜː', 'ɜɹ').replaceAll('ɪə', 'iə').replaceAll('ː', '');
  return ps.replaceAll('o', 'ɔ');
}

// a small part-of-speech guess for words with more than one pronunciation
const MODALS = new Set(['to', 'will', 'would', 'can', 'could', 'should', 'must', 'might', 'may', 'shall', 'do', 'does', 'did', "don't", "doesn't", "didn't", "won't", "can't", "cannot", "couldn't", "wouldn't", "shouldn't", "mustn't", 'never', 'please', 'let', "let's", "i'll", "you'll", "he'll", "she'll", "we'll", "they'll", "it'll"]);
const HAVE = new Set(['have', 'has', 'had', "i've", "you've", "we've", "they've", "i'd", "he'd", "she'd", "we'd", "they'd", 'having']);
const BE = new Set(['been', 'was', 'were', 'is', 'are', 'be', 'being', 'am', "he's", "she's", "it's", "i'm", "you're", "we're", "they're", 'get', 'got', 'gets', 'getting', 'not', 'so', 'too', 'very', 'more', 'most', 'as', 'quite', 'really']);
const FUNCTION = new Set(['to', 'and', 'or', 'but', 'of', 'in', 'on', 'at', 'with', 'for', 'from', 'by', 'as', 'than', 'that', 'it', 'him', 'her', 'them', 'me', 'us', 'is', 'was', 'were', 'are']);
const SUBJECTS = new Set(['i', 'you', 'he', 'she', 'we', 'they', 'it', 'who', 'which', 'that', 'everyone', 'someone', 'nobody', 'people']);
const DETS = new Set(['the', 'a', 'an', 'his', 'her', 'my', 'your', 'our', 'their', 'its', 'this', 'these', 'those', 'every', 'each', 'no', 'any', 'some', 'one', 'another', 'what', 'whose', 'such']);
const PREPS = new Set(['of', 'in', 'on', 'at', 'with', 'for', 'from', 'into', 'than', 'about', 'without', 'through', 'over', 'under', 'between', 'among', 'against']);
const PERSONAL = new Set(['i', 'you', 'we', 'they', 'he', 'she', 'who', 'that', 'which']);
const OBJECTS = new Set(['the', 'a', 'an', 'his', 'her', 'my', 'your', 'our', 'their', 'its', 'this', 'these', 'those', 'him', 'them', 'me', 'us', 'it', 'up', 'down', 'out', 'off', 'away', 'back', 'every', 'each', 'many', 'much', 'all', 'everyone', 'everything', 'nothing', 'something', 'anyone', 'anything', 'someone']);
function guessTag(word, prev, next, next2, sentStart) {
  const w = lower(word);
  if (word === 'I') return 'PRP';
  if (word === 'A') return next && /^[a-z]/.test(next) ? 'DT' : 'NN';
  const p = prev ? lower(prev) : '', n = next ? lower(next) : '', n2 = next2 ? lower(next2) : '';
  if (w === 'by') return !n || ['and', 'or', 'but', 'as', 'then', 'again'].includes(n) ? 'RB' : 'IN';
  if (w === 'used') {
    if (n !== 'to') return null;
    if (!p || SUBJECTS.has(p) || (prev && /^\p{Lu}/u.test(prev))) return 'VBD';
    if (BE.has(p) && (/ing$/.test(n2) || OBJECTS.has(n2) || ['this', 'that', 'it'].includes(n2))) return 'VBD';
    return 'VBN';
  }
  const e = golds[w] ?? golds[word];
  if (!e || typeof e !== 'object') return null;
  if (MODALS.has(p) || p.endsWith("'ll")) return 'VB';
  // "as deliberate as", "a learned man", "with elaborate care": the adjective
  if ('ADJ' in e && !('VBN' in e) && (/ˌAt$/.test(e.DEFAULT) || /^(un)?learned$|^minute$|^diffuse$/.test(w)) &&
      (BE.has(p) || DETS.has(p) || ['with', 'and', 'but', 'or', 'of'].includes(p))) return 'JJ';
  const verb = () => w.endsWith('s') && !('VBD' in e) ? 'VBZ' : 'VBD';
  if (PERSONAL.has(p)) return verb();
  if (HAVE.has(p) || BE.has(p)) return 'VBN' in e ? 'VBN' : null;
  if (n === 'to' || n === 'by') return null;
  if (DETS.has(p)) return n && !FUNCTION.has(n) ? 'JJ' : 'NN';
  if (PREPS.has(p)) return 'NN';
  if (SUBJECTS.has(p) || (prev && /^\p{Lu}/u.test(prev) && !sentStart)) return verb();
  if (!p && OBJECTS.has(n)) return 'VB';
  if (OBJECTS.has(n) && !('ADJ' in e)) return 'VBD';
  return null;
}

// split a whitespace-free chunk the way misaki does
const SUBTOKEN = /^['‘’]+|\p{Lu}(?=\p{Lu}\p{Ll})|(?:^-)?(?:\d?[,.]?\d)+|[-_]+|['‘’]{2,}|\p{L}*?(?:['‘’]\p{L})*?\p{Ll}(?=\p{Lu})|\p{L}+(?:['‘’]\p{L})*|[^-_\p{L}'‘’\d]|['‘’]+$/gu;
const isWordPiece = t => /[\p{L}\d]/u.test(t) || (/^[-_'‘’]+$/.test(t));

function normalize(t) {
  return t.replace(/­/g, '')
    .replace(/[‘’]/g, "'")
    .replace(/\.{3,}|…+\.*|\.\s?\.\s?\./g, '…')
    .replace(/\s*[–―]\s*/g, ' — ').replace(/\s*—\s*/g, ' — ').replace(/(\s)-(\s)/g, '$1—$2')
    .replace(/\bD[Rr]\.(?= [A-Z])/g, 'Doctor').replace(/\b(?:Mr\.|MR\.(?= [A-Z]))/g, 'Mister').replace(/\b(?:Ms\.|MS\.(?= [A-Z]))/g, 'Miss')
    .replace(/\b(?:Mrs\.|MRS\.(?= [A-Z]))/g, 'Missus').replace(/\bSt\.(?= [A-Z])/g, 'Saint').replace(/\betc\.(?! [A-Z])/gi, 'etc')
    .replace(/(?<=\d),(?=\d{3})/g, '').replace(/[$£€](\d+(?:\.\d\d)?)/g, (m, n) => n + (m[0] === '$' ? ' dollars' : m[0] === '£' ? ' pounds' : ' euros'))
    .replace(/(?<=\d)-(?=\d)/g, ' to ').replace(/[*_~#<>[\]{}|\\^`]/g, ' ')
    .replace(/[ \t]+/g, ' ').trim();
}

function tokenize(text) {
  const toks = [];
  const re = /(\S+)(\s*)/g;
  let m;
  while ((m = re.exec(text))) {
    const pieces = m[1].match(SUBTOKEN) || [m[1]];
    pieces.forEach((p, i) => toks.push({ text: p, ws: i === pieces.length - 1 ? m[2].replace(/\s+/g, ' ') : '' }));
  }
  // group runs of word pieces with no space between them (e.g. well-known, O…O…Of stays split by …)
  const out = [];
  for (const t of toks) {
    if (!isWordPiece(t.text)) {
      let ps = [...t.text].filter(c => PUNCTS.has(c)).join('');
      if (t.text === '(' || t.text === ')') ps = t.text;
      out.push({ text: t.text, ws: t.ws, ps, punct: true });
      continue;
    }
    const last = out[out.length - 1];
    if (last && last.group && !last.group[last.group.length - 1].ws) last.group.push(t);
    else out.push({ group: [t] });
  }
  // a stutter such as "m-my" or "Y-y-yes": say the start of the next word, then a short break
  const res = [];
  for (const t of out) {
    const g = t.group;
    if (!g || g.length < 3) { res.push(t); continue; }
    let start = 0;
    for (let i = 0; i + 2 < g.length; i++) {
      if (g[i].text.length <= 2 && /^\p{L}+$/u.test(g[i].text) && g[i + 1].text === '-' && lower(g[i + 2].text).startsWith(lower(g[i].text))) {
        if (i > start) res.push({ group: g.slice(start, i).map((x, k, a) => k === a.length - 1 ? { ...x, ws: '' } : x) });
        res.push({ stutter: true, text: g[i].text, ws: ' ' });
        start = i + 2; i++;
      }
    }
    res.push(start ? { group: g.slice(start) } : t);
  }
  return res;
}

const groupText = g => g.map((t, i) => t.text + (i < g.length - 1 ? t.ws : '')).join('');
const stressWeight = ps => ps ? [...ps].reduce((a, c) => a + (DIPHTHONGS.has(c) ? 2 : 1), 0) : 0;

function nextContext(ctx, ps, word) {
  let v = ctx.futureVowel;
  if (ps) for (const c of ps) {
    if (NON_QUOTE_PUNCTS.has(c)) { v = null; break; }
    if (VOWELS.has(c)) { v = true; break; }
    if (CONSONANTS.has(c)) { v = false; break; }
  }
  return { futureVowel: v, futureTo: word === 'to' || word === 'To' };
}

function resolve(g) {
  const text = groupText(g);
  const kinds = new Set([...text].filter(c => !SUBTOKEN_JUNKS.has(c)).map(c => /\p{L}/u.test(c) ? 0 : /\d/.test(c) ? 1 : 2));
  const prespace = /[ /]/.test(text) || kinds.size > 1;
  g.forEach((t, i) => {
    if (t.ps == null) t.ps = [...t.text].every(c => SUBTOKEN_JUNKS.has(c)) ? '' : (i === g.length - 1 && NON_QUOTE_PUNCTS.has(t.text) ? t.text : t.ps);
    else if (i > 0) t.prespace = prespace;
  });
  if (prespace) return;
  const idx = g.map((t, i) => [t.ps && t.ps.includes(PRIMARY) ? 1 : 0, stressWeight(t.ps), i]).filter(([, , i]) => g[i].ps);
  if (idx.length === 2 && g[idx[0][2]].text.length === 1) { const t = g[idx[1][2]]; t.ps = applyStress(t.ps, -0.5); return; }
  if (idx.length < 2 || idx.reduce((a, x) => a + x[0], 0) <= Math.floor((idx.length + 1) / 2)) return;
  idx.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).slice(0, Math.floor(idx.length / 2)).forEach(([, , i]) => { g[i].ps = applyStress(g[i].ps, -0.5); });
}

// fallback(word) → Promise<phonemes in eSpeak notation> for words the dictionaries do not know
export async function g2p(input, fallback) {
  const text = normalize(input);
  const toks = tokenize(text);
  // word list for the part-of-speech guesses
  const words = [];
  toks.forEach((t, i) => { if (t.group) words.push({ i, text: groupText(t.group) }); });
  const wordAt = new Map(words.map((w, k) => [w.i, k]));
  const tagOf = i => {
    const k = wordAt.get(i), w = words[k], prev = words[k - 1], next = words[k + 1];
    const between = prev ? toks.slice(prev.i + 1, i).some(t => t.punct && /[.!?;:“”"—…]/.test(t.text)) : true;
    const after = next ? toks.slice(i + 1, next.i).some(t => t.punct && /[.!?;:,“”"—…]/.test(t.text)) : true;
    const next2 = !after && words[k + 2] && !toks.slice(next.i + 1, words[k + 2].i).some(t => t.punct) ? words[k + 2].text : '';
    return guessTag(w.text, between ? '' : prev.text, after ? '' : next.text, next2, between);
  };
  let ctx = { futureVowel: null, futureTo: false };
  for (let i = toks.length - 1; i >= 0; i--) {
    const w = toks[i];
    if (w.punct) { ctx = nextContext(ctx, w.ps, w.text); continue; }
    if (w.stutter) {
      const nx = toks.slice(i + 1).find(t => t.group || t.stutter);
      const nps = (nx && (nx.group ? nx.group.map(t => t.ps || '').join('') : nx.ps) || '').replace(/[ˈˌ]/g, '');
      const m = /^[^AIOWYaiuæɑɔəɛɜɪʊʌᵻᵊ ]*[AIOWYaiuæɑɔəɛɜɪʊʌᵻᵊ]?/.exec(nps);
      w.ps = (m && m[0] ? m[0] : '') + '—';
      continue;
    }
    const g = w.group, tag = tagOf(i);
    if (g.length === 1) {
      const t = g[0];
      t.ps = lexicon(t.text, tag, ctx);
      if (t.ps == null) t.ps = [...t.text].every(c => SUBTOKEN_JUNKS.has(c)) ? '' : espeakToMisaki(await fallback(t.text));
      ctx = nextContext(ctx, t.ps, t.text);
      continue;
    }
    let left = 0, right = g.length, useFallback = false;
    while (left < right) {
      const span = g.slice(left, right);
      const ps = span.some(t => t.ps != null) ? null : lexicon(groupText(span), left === 0 ? tag : null, ctx);
      if (ps != null) {
        g[left].ps = ps; span.slice(1).forEach(t => { t.ps = ''; });
        ctx = nextContext(ctx, ps, groupText(span));
        right = left; left = 0;
      } else if (left + 1 < right) left++;
      else {
        right--;
        const t = g[right];
        if (t.ps == null) {
          if ([...t.text].every(c => SUBTOKEN_JUNKS.has(c))) t.ps = '';
          else { useFallback = true; break; }
        }
        left = 0;
      }
    }
    if (useFallback) {
      const ps = espeakToMisaki(await fallback(groupText(g)));
      g.forEach((t, k) => { t.ps = k ? '' : ps; t.prespace = false; });
    } else resolve(g);
  }
  let out = '';
  for (const t of toks) {
    if (t.punct || t.stutter) { out += t.ps + t.ws; continue; }
    t.group.forEach((s, k) => {
      if (s.prespace && out && !/\s$/.test(out) && s.ps) out += ' ';
      out += s.ps;
      if (k === t.group.length - 1) out += s.ws;
    });
  }
  return out.replace(/ +/g, ' ').replace(/ ([;:,.!?…”])/g, '$1').trim();
}
