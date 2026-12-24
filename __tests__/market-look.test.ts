import { JOB_LOOKS } from '../src/features/jobs/domain/job-look';
import { CATEGORY_LOOKS, toShelves } from '../src/features/marketplace/utils/category-look';
import { Product } from '../src/features/marketplace/domain/entities/product.entity';
import { contrast } from '../src/features/home/valley/valley-scene';

const listing = (id: string, isFeatured = false) => ({ id, isFeatured }) as Product;

test('shelves keep every listing, featured ones alone', () => {
  const ids = toShelves([listing('a', true), listing('b'), listing('c', true), listing('d'), listing('e')])
    .map(s => s.map(p => p.id));
  expect(ids).toEqual([['a'], ['b', 'd'], ['c'], ['e']]);
  expect(toShelves([])).toEqual([]);
});

test('text is readable on every category and flyer', () => {
  [...Object.values(CATEGORY_LOOKS), ...Object.values(JOB_LOOKS)].forEach(l =>
    expect(contrast(l.ink, l.color)).toBeGreaterThan(4.5),
  );
});
