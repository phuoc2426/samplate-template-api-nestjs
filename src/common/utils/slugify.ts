/**
 * Vietnamese-friendly slugify:
 * - case-insensitive
 * - removes accents
 * - maps đ/Đ -> d
 * - keeps [a-z0-9], other chars become '-'
 */
export function slugify(input: string): string {
  const s = (input ?? '').trim();
  if (!s) return '';

  // Normalize & remove combining diacritics
  const noAccents = s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd');

  return noAccents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
