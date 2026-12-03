import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LRI,
  RLI,
  FSI,
  PDI,
  direction,
  isRtl,
  isMixed,
  isolate,
  stripBidiControls,
  isolateLatinRuns,
  toLatinDigits,
  toArabicDigits,
  normalizeArabic,
} from '../src/index.js';

test('direction follows the first strong letter, like dir="auto"', () => {
  assert.equal(direction('فندق Hilton'), 'rtl');
  assert.equal(direction('Hilton فندق'), 'ltr');
  assert.equal(direction('5 نجوم'), 'rtl', 'leading digits are neutral');
  assert.equal(direction('١٢٣ Street'), 'ltr', 'Arabic-Indic digits are neutral too');
  assert.equal(direction('  ...  '), 'neutral');
  assert.equal(direction('123'), 'neutral');
  assert.equal(direction('שלום'), 'rtl', 'Hebrew');
  assert.equal(direction('Привет'), 'ltr', 'Cyrillic');
  assert.equal(direction('\u200Fabc'), 'ltr', 'invisible marks are ignored');
  assert.equal(direction(null), 'neutral');
  assert.equal(isRtl('مرحبا'), true);
  assert.equal(isRtl('Hello'), false);
});

test('isMixed detects Arabic and Latin letters together', () => {
  assert.equal(isMixed('جناح Deluxe مطل على البحر'), true);
  assert.equal(isMixed('جناح ديلوكس'), false);
  assert.equal(isMixed('Deluxe Suite 2'), false);
  assert.equal(isMixed('٣ غرف'), false);
});

test('isolate wraps text with the right isolate characters', () => {
  assert.equal(isolate('1 Hotel'), FSI + '1 Hotel' + PDI);
  assert.equal(isolate('1 Hotel', 'ltr'), LRI + '1 Hotel' + PDI);
  assert.equal(isolate('فندق', 'rtl'), RLI + 'فندق' + PDI);
  assert.equal(isolate(''), '');
  assert.equal(isolate(null), '');
  assert.equal(isolate(42, 'ltr'), LRI + '42' + PDI);
});

test('stripBidiControls removes every invisible direction character', () => {
  const dirty = '\u202Eexe.txt\u202C \u200Eabc\u200F \u2066x\u2069 \u061Cب';
  assert.equal(stripBidiControls(dirty), 'exe.txt abc x ب');
  assert.equal(stripBidiControls('نص عادي'), 'نص عادي');
});

test('isolateLatinRuns keeps Latin names whole inside Arabic text', () => {
  assert.equal(
    isolateLatinRuns('موعدنا في 7 Seas Café مساء الخميس'),
    'موعدنا في ' + LRI + '7 Seas Café' + PDI + ' مساء الخميس',
  );
  assert.equal(
    isolateLatinRuns('السعر 120 USD لليلة'),
    'السعر ' + LRI + '120 USD' + PDI + ' لليلة',
  );
  assert.equal(
    isolateLatinRuns('غرفة Deluxe و Suite'),
    'غرفة ' + LRI + 'Deluxe' + PDI + ' و ' + LRI + 'Suite' + PDI,
  );
  assert.equal(isolateLatinRuns('لديك 3 ليالٍ'), 'لديك 3 ليالٍ', 'a bare number is left alone');
  assert.equal(isolateLatinRuns('Hotel فندق'), 'Hotel فندق', 'LTR text is unchanged');
  assert.equal(
    isolateLatinRuns('راسلنا على info@example.com اليوم'),
    'راسلنا على ' + LRI + 'info@example.com' + PDI + ' اليوم',
  );
});

test('digit conversion both ways', () => {
  assert.equal(toLatinDigits('٠١٢٣٤٥٦٧٨٩'), '0123456789');
  assert.equal(toLatinDigits('۰۱۲۳۴۵۶۷۸۹'), '0123456789');
  assert.equal(toLatinDigits('غرفة ٣ - ليلتان'), 'غرفة 3 - ليلتان');
  assert.equal(toArabicDigits('Room 12'), 'Room ١٢');
  assert.equal(toArabicDigits('2026', { eastern: true }), '۲۰۲۶');
  assert.equal(toArabicDigits('۲۰۲۶'), '٢٠٢٦', 'Eastern digits are converted too');
});

test('normalizeArabic makes common spellings match', () => {
  assert.equal(normalizeArabic('إسطنبول'), normalizeArabic('اسطنبول'));
  assert.equal(normalizeArabic('مسقط '), 'مسقط');
  assert.equal(normalizeArabic('شَقَّةٌ'), normalizeArabic('شقه'));
  assert.equal(normalizeArabic('مستشفى'), normalizeArabic('مستشفي'));
  assert.equal(normalizeArabic('جنـــاح'), 'جناح', 'tatweel removed');
  assert.equal(normalizeArabic('مؤتمر'), 'موتمر');
  assert.equal(normalizeArabic('شاطئ'), 'شاطي');
  assert.equal(normalizeArabic('آل'), 'ال');
  assert.equal(normalizeArabic('غرفة  ٢   Deluxe'), 'غرفه 2 deluxe');
  assert.equal(normalizeArabic('\u200Fدبي\u200E'), 'دبي');
});

test('normalizeArabic steps can be turned off', () => {
  assert.equal(normalizeArabic('شقة', { taaMarbuta: false }), 'شقة');
  assert.equal(normalizeArabic('مستشفى', { yaa: false }), 'مستشفى');
  assert.equal(normalizeArabic('٢ Rooms', { digits: false, latinCase: false }), '٢ Rooms');
  assert.equal(normalizeArabic('أحمد', { alef: false }), 'أحمد');
  assert.equal(normalizeArabic('مؤتمر', { hamza: false }), 'مؤتمر');
});

test('decomposed alef with madda or hamza normalises like the composed form', () => {
  const decomposedMadda = 'آ';
  const decomposedHamza = 'أ';
  assert.equal(normalizeArabic(decomposedMadda), 'ا');
  assert.equal(normalizeArabic(decomposedHamza), 'ا');
});
