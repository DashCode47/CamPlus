import { draftPrice, ListingDraft, listingProblems } from '../src/features/marketplace/utils/listing-draft';

const full: ListingDraft = { title: 'Calculadora', category: 'TECHNOLOGY', price: '12.50', askPrice: false, description: 'Como nueva', contact: '099 123 4567', photos: 1 };

describe('listing draft', () => {
  it('accepts a complete listing and names everything that is missing', () => {
    expect(listingProblems(full, null)).toEqual({});
    const empty = { title: ' ', category: null, price: '', askPrice: false, description: '', contact: '', photos: 0 };
    expect(Object.keys(listingProblems(empty, null)).sort())
      .toEqual(['category', 'contact', 'description', 'photos', 'price', 'title']);
  });

  it('needs a price above zero, or to be asked for', () => {
    expect(draftPrice(full)).toBe(12.5);
    expect(draftPrice({ price: '0', askPrice: false })).toBeNull();
    expect(draftPrice({ price: '', askPrice: true })).toBe(0);
    expect(listingProblems({ ...full, price: '', askPrice: true }, null)).toEqual({});
  });

  it('refuses a short number, unless the listing already had that contact', () => {
    expect(listingProblems({ ...full, contact: '099' }, null).contact).toBeTruthy();
    expect(listingProblems({ ...full, contact: '@tienda' }, '@tienda')).toEqual({});
    expect(listingProblems({ ...full, contact: '' }, '').contact).toBeTruthy();
  });
});
