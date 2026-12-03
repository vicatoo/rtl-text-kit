// rtl-text-kit: small, dependency-free helpers for right-to-left and mixed
// Arabic/English text. Node 20+ and modern browsers.

export const LRI = '\u2066'; // LEFT-TO-RIGHT ISOLATE
export const RLI = '\u2067'; // RIGHT-TO-LEFT ISOLATE
export const FSI = '\u2068'; // FIRST STRONG ISOLATE
export const PDI = '\u2069'; // POP DIRECTIONAL ISOLATE

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const EASTERN_ARABIC_INDIC = '۰۱۲۳۴۵۶۷۸۹';

// Letters of right-to-left scripts (bidi class R or AL). Digits are not letters,
// so Arabic-Indic digits are correctly treated as neutral for direction.
const RTL_LETTER =
  /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Samaritan}\p{Script=Mandaic}\p{Script=Adlam}\p{Script=Hanifi_Rohingya}]/u;
const LETTER = /\p{L}/u;

// Every invisible bidi control character, plus the Arabic letter mark.
const BIDI_CONTROLS = /[\u200E\u200F\u202A-\u202E\u2066-\u2069\u061C]/g;

/**
 * Direction of a string by its first strong letter, the way `dir="auto"` decides.
 * @returns {'rtl'|'ltr'|'neutral'}
 */
export function direction(text) {
  if (typeof text !== 'string') return 'neutral';
  for (const ch of text.replace(BIDI_CONTROLS, '')) {
    if (!LETTER.test(ch)) continue;
    return RTL_LETTER.test(ch) ? 'rtl' : 'ltr';
  }
  return 'neutral';
}

/** True when the first strong letter is right-to-left. */
export function isRtl(text) {
  return direction(text) === 'rtl';
}

/** True when the string has letters from both a right-to-left and a left-to-right script. */
export function isMixed(text) {
  if (typeof text !== 'string') return false;
  let rtl = false;
  let ltr = false;
  for (const ch of text) {
    if (!LETTER.test(ch)) continue;
    if (RTL_LETTER.test(ch)) rtl = true;
    else ltr = true;
    if (rtl && ltr) return true;
  }
  return false;
}

/**
 * Wrap a piece of text in bidi isolate characters so it cannot reorder the
 * sentence around it. Use it when you insert a name, number or user input into
 * a sentence written in the other direction.
 *
 * @param {string} text
 * @param {'auto'|'ltr'|'rtl'} [dir='auto']  'auto' uses FIRST STRONG ISOLATE.
 */
export function isolate(text, dir = 'auto') {
  const s = String(text ?? '');
  if (s === '') return s;
  const open = dir === 'ltr' ? LRI : dir === 'rtl' ? RLI : FSI;
  return open + s + PDI;
}

/**
 * Remove every invisible bidi control (LRM, RLM, ALM, embeddings, overrides,
 * isolates). Use it on user input before storing, comparing or searching, and
 * before showing file names or links, where override characters can disguise
 * the real text.
 */
export function stripBidiControls(text) {
  return String(text ?? '').replace(BIDI_CONTROLS, '');
}

/**
 * Isolate every run of Latin text inside a right-to-left string, for places
 * that have no HTML `dir` support: push notifications, SMS, chat messages,
 * PDF text. A run starts and ends with a Latin letter or a digit and may hold
 * spaces and common punctuation in between, so "Hotel 1 Seasons" stays one run.
 * Runs with no Latin letter (a bare number) are left alone.
 * Text whose first strong letter is not right-to-left is returned unchanged.
 */
export function isolateLatinRuns(text) {
  const s = String(text ?? '');
  if (direction(s) !== 'rtl') return s;
  const run = /[\p{Script=Latin}0-9](?:[\p{Script=Latin}0-9 .,'’&@:\/_+#%-]*[\p{Script=Latin}0-9%])?/gu;
  return s.replace(run, (m) => (/\p{Script=Latin}/u.test(m) ? LRI + m + PDI : m));
}

/** Convert Arabic-Indic (٠-٩) and Eastern Arabic-Indic (۰-۹) digits to 0-9. */
export function toLatinDigits(text) {
  let out = '';
  for (const ch of String(text ?? '')) {
    let i = ARABIC_INDIC.indexOf(ch);
    if (i === -1) i = EASTERN_ARABIC_INDIC.indexOf(ch);
    out += i === -1 ? ch : String(i);
  }
  return out;
}

/**
 * Convert 0-9 to Arabic-Indic digits (٠-٩), or to Eastern Arabic-Indic (۰-۹)
 * with `{ eastern: true }`, as used in Persian and Urdu.
 */
export function toArabicDigits(text, options = {}) {
  const table = options.eastern ? EASTERN_ARABIC_INDIC : ARABIC_INDIC;
  return toLatinDigits(text).replace(/[0-9]/g, (d) => table[Number(d)]);
}

const TASHKEEL = /[ؐ-ًؚ-ٰٟۖ-ۜ۟-۪ۨ-ۭ]/g;
const TATWEEL = /ـ/g;

/**
 * Normalise Arabic text for search and matching, so that the ways people
 * actually type a word compare equal. Never use the result for display.
 *
 * Default steps (each can be turned off):
 * - stripBidiControls, tashkeel (harakat) and tatweel (ـ) removed;
 * - alef: أ إ آ ٱ -> ا;
 * - yaa: ى -> ي;
 * - taaMarbuta: ة -> ه;
 * - hamza: ؤ -> و, ئ -> ي;
 * - digits: Arabic-Indic digits -> 0-9;
 * - latinCase: Latin letters lower-cased;
 * - whitespace collapsed and trimmed.
 *
 * @param {string} text
 * @param {{alef?: boolean, yaa?: boolean, taaMarbuta?: boolean, hamza?: boolean,
 *          digits?: boolean, latinCase?: boolean}} [options]
 */
export function normalizeArabic(text, options = {}) {
  const o = {
    alef: true,
    yaa: true,
    taaMarbuta: true,
    hamza: true,
    digits: true,
    latinCase: true,
    ...options,
  };
  let s = stripBidiControls(String(text ?? '').normalize('NFC'));
  s = s.replace(TASHKEEL, '').replace(TATWEEL, '');
  if (o.alef) s = s.replace(/[أإآٱ]/g, 'ا');
  if (o.yaa) s = s.replace(/ى/g, 'ي');
  if (o.taaMarbuta) s = s.replace(/ة/g, 'ه');
  if (o.hamza) s = s.replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  if (o.digits) s = toLatinDigits(s);
  if (o.latinCase) s = s.toLowerCase();
  return s.replace(/\s+/g, ' ').trim();
}
