export const LRI: '\u2066';
export const RLI: '\u2067';
export const FSI: '\u2068';
export const PDI: '\u2069';

export type Direction = 'rtl' | 'ltr' | 'neutral';

export function direction(text: string): Direction;
export function isRtl(text: string): boolean;
export function isMixed(text: string): boolean;
export function isolate(text: unknown, dir?: 'auto' | 'ltr' | 'rtl'): string;
export function stripBidiControls(text: unknown): string;
export function isolateLatinRuns(text: unknown): string;
export function toLatinDigits(text: unknown): string;
export function toArabicDigits(text: unknown, options?: { eastern?: boolean }): string;

export interface NormalizeArabicOptions {
  alef?: boolean;
  yaa?: boolean;
  taaMarbuta?: boolean;
  hamza?: boolean;
  digits?: boolean;
  latinCase?: boolean;
}

export function normalizeArabic(text: unknown, options?: NormalizeArabicOptions): string;
