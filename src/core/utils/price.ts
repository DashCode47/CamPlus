/**
 * Price fields. The decimal keyboard shows a comma on phones set to Ecuador
 * and a dot on others, so both must mean the same thing.
 */

/**
 * Cleans what the user typed ("12,5" → "12.5"). Returns null when the change
 * isn't a valid price, so the field keeps its previous text.
 */
export function cleanPriceInput(text: string): string | null {
  let value = text.replace(/[^0-9.,]/g, '');
  // Pasted with thousands ("1.250,50" or "1,250.50"): only the last separator is
  // the decimal one. Anything else with two separators is a typo and is refused.
  if (/^\d{1,3}([.,]\d{3})+[.,]\d{1,2}$/.test(value)) {
    const decimal = Math.max(value.lastIndexOf(','), value.lastIndexOf('.'));
    value = `${value.slice(0, decimal).replace(/[.,]/g, '')}.${value.slice(decimal + 1)}`;
  }
  value = value.replace(/,/g, '.');
  if (value.startsWith('.')) {value = `0${value}`;}
  return /^\d*(\.\d{0,2})?$/.test(value) ? value : null;
}

/** The number to save, or null when there is no valid price. */
export function parsePrice(text: string): number | null {
  const clean = cleanPriceInput(text);
  if (!clean) {return null;}
  const value = Number(clean);
  return Number.isFinite(value) ? value : null;
}

/** A saved price, ready to edit: 12.5 → "12.50", 12 → "12". */
export function priceToInput(price: number): string {
  return Number.isInteger(Number(price)) ? String(price) : Number(price).toFixed(2);
}
