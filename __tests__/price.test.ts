import { cleanPriceInput, parsePrice, priceToInput } from '../src/core/utils/price';

const type = (text: string) =>
  [...text].reduce((value, char) => cleanPriceInput(value + char) ?? value, '');

describe('price input', () => {
  it('reads comma and dot as the same decimal separator', () => {
    expect(parsePrice(type('12,50'))).toBe(12.5);
    expect(parsePrice(type('12.50'))).toBe(12.5);
    expect(parsePrice(type('0,75'))).toBe(0.75);
    expect(parsePrice(type(',5'))).toBe(0.5);
  });

  it('keeps two decimals and one separator', () => {
    expect(type('12,505')).toBe('12.50');
    expect(type('1,2,3')).toBe('1.23');
  });

  it('understands pasted thousands', () => {
    expect(parsePrice('$1.250,50')).toBe(1250.5);
    expect(parsePrice('1,250.50')).toBe(1250.5);
  });

  it('has no price for empty text, and accepts zero', () => {
    expect(parsePrice('')).toBeNull();
    expect(parsePrice('abc')).toBeNull();
    expect(parsePrice('0')).toBe(0);
  });
});

test('prefills a saved price with its cents', () => {
  expect(priceToInput(12.5)).toBe('12.50');
  expect(priceToInput(180)).toBe('180');
  expect(parsePrice(priceToInput(9.75))).toBe(9.75);
});
