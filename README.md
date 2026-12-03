# rtl-text-kit

Small, dependency-free helpers for right-to-left and mixed Arabic/English text.

<div dir="rtl">

**بالعربية:** مجموعة دوال صغيرة بلا اعتماديات للنصوص التي تُكتب من اليمين إلى اليسار والنصوص المختلطة بين العربية والإنجليزية: معرفة اتجاه النص، وعزل الأسماء والأرقام الإنجليزية داخل الجملة العربية حتى لا تنقلب، وإزالة رموز الاتجاه الخفية، وتحويل الأرقام العربية، وتوحيد طرق كتابة الكلمة العربية لأغراض البحث.

</div>

## Why

Arabic and English often share one line: a name, a price or an e-mail address inside an Arabic sentence. The Unicode Bidirectional Algorithm places most text well. What it needs from you is to mark where an inserted piece starts and ends. This kit does that, plus the cleanup around it:

- it keeps a name that starts with a digit, such as `7 Seas Café`, in reading order inside an Arabic sentence;
- it keeps `120 USD` together, next to its label;
- it removes invisible direction marks copied from chats, so strings that look equal compare equal;
- it matches `إسطنبول` and `اسطنبول`, or `شقة` and `شقه`, with or without harakat, for search.

## Install

```sh
npm install github:vicatoo/rtl-text-kit
```

Node 20 or newer, or any modern browser (ES modules).

## Use

```js
import {
  direction, isRtl, isMixed,
  isolate, isolateLatinRuns, stripBidiControls,
  toLatinDigits, toArabicDigits, normalizeArabic,
} from '@vicatoo/rtl-text-kit';
```

### Direction

```js
direction('فندق Hilton');  // 'rtl'  (first strong letter is Arabic)
direction('5 نجوم');        // 'rtl'  (digits are neutral, like dir="auto")
direction('123');           // 'neutral'
isMixed('جناح Deluxe');     // true
```

`direction` follows the first-strong-letter rule that browsers use for `dir="auto"`. Use it to set `dir` on user-generated content you render.

### Isolate inserted text

```js
const name = '7 Seas Café';
const sentence = `موعدنا في ${isolate(name)} مساء الخميس`;
```

`isolate(text, dir)` wraps the text in a bidi isolate: FIRST STRONG ISOLATE (U+2068) by default, or LEFT-TO-RIGHT ISOLATE (U+2066) / RIGHT-TO-LEFT ISOLATE (U+2067), closed by POP DIRECTIONAL ISOLATE (U+2069). The inserted piece keeps its own order, and the words around it keep theirs.

In HTML, prefer markup: `<bdi>` or `<span dir="auto">`. Use `isolate` for plain text: push notifications, SMS, chat messages, e-mail subjects, PDF text and logs.

### Isolate every Latin run at once

```js
isolateLatinRuns('موعدنا في 7 Seas Café مساء الخميس');
// 'موعدنا في \u20667 Seas Café\u2069 مساء الخميس'

isolateLatinRuns('راسلنا على info@example.com اليوم');
// 'راسلنا على \u2066info@example.com\u2069 اليوم'
```

A run starts and ends with a Latin letter or a digit and may contain spaces and common punctuation, so multi-word names stay whole. A run with no Latin letter, such as a bare number, is left alone, because the algorithm already places it correctly. Text whose first strong letter is not right-to-left is returned unchanged.

### Remove invisible direction characters

```js
stripBidiControls('\u202Eexe.txt');   // 'exe.txt'
```

It removes LRM, RLM, ALM, the embedding and override characters (U+202A–U+202E) and the isolates (U+2066–U+2069). Run it on user input before you store, compare or search it. Override characters can also disguise file names and links (`invoice\u202Efdp.exe` displays as `invoiceexe.pdf`), so strip them before you show such text.

### Digits

```js
toLatinDigits('غرفة ٣');                 // 'غرفة 3'
toLatinDigits('۲۰۲۶');                   // '2026'
toArabicDigits('Room 12');               // 'Room ١٢'
toArabicDigits('2026', { eastern: true }); // '۲۰۲۶'
```

### Normalise Arabic for search

```js
normalizeArabic('إسطنبول') === normalizeArabic('اسطنبول'); // true
normalizeArabic('شَقَّةٌ');            // 'شقه'
normalizeArabic('جنـــاح');            // 'جناح'
normalizeArabic('غرفة  ٢   Deluxe');   // 'غرفه 2 deluxe'
```

Steps, all on by default:

| Option | What it does |
| --- | --- |
| (always) | removes bidi controls, harakat (tashkeel) and tatweel; collapses spaces |
| `alef` | أ إ آ ٱ → ا |
| `yaa` | ى → ي |
| `taaMarbuta` | ة → ه |
| `hamza` | ؤ → و and ئ → ي |
| `digits` | Arabic-Indic digits → 0–9 |
| `latinCase` | lower-cases Latin letters |

Turn any step off with `normalizeArabic(text, { taaMarbuta: false })`. Apply the same function to the stored text and to the query, and compare the results. **Never show the normalised text to users**: it is spelled for matching, not for reading.

## TypeScript

Types ship in `src/index.d.ts`.

## Tests

```sh
npm test
```

The tests use Node's built-in test runner and need no install.

## See also

[gulf-format](https://github.com/vicatoo/gulf-format): Gulf currencies with the right decimals, and Gulf phone numbers in E.164.

## License

MIT © 2026 Vicatoo, Inc. Made by the team behind [VICATOO](https://www.vicatoo.com), hotel apartments and suites for families.
