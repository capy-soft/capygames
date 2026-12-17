import { describe, expect, it } from 'vitest';

import { createMetadata } from './metadata';

describe('createMetadata', () => {
  it('sets the canonical to the page path', () => {
    const metadata = createMetadata({ title: 'About', path: '/about' });

    expect(metadata.alternates?.canonical).toBe('/about');
  });

  it('uses an absolute title as-is, for the page and its social cards', () => {
    const metadata = createMetadata({ title: { absolute: 'Acme | Plumber in Austin' }, path: '/' });

    expect(metadata.title).toEqual({ absolute: 'Acme | Plumber in Austin' });
    expect(metadata.openGraph?.title).toBe('Acme | Plumber in Austin');
  });

  it('only adds robots directives when a page opts out of indexing', () => {
    expect(createMetadata({ path: '/' }).robots).toBeUndefined();
    expect(createMetadata({ path: '/thanks', noIndex: true }).robots).toEqual({
      index: false,
      follow: false,
    });
  });
});
