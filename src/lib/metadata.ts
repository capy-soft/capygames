import type { Metadata } from 'next';

import { siteConfig } from '@/site.config';

interface PageMetadataInput {
  /**
   * Page title without the site name; the root layout's template appends it.
   * The template doesn't reach pages in the root segment (the home page), so
   * those pass `{ absolute }` with the name included.
   */
  title?: string | { absolute: string };
  description?: string;
  /** Route path, e.g. `/services/roofing`. Becomes the canonical URL. */
  path: string;
  /** Absolute or root-relative image URL. Defaults to the generated `/opengraph-image`. */
  image?: string;
  noIndex?: boolean;
}

/**
 * Metadata for one page. Every page exports `metadata` (or `generateMetadata`)
 * built with this, so canonicals, Open Graph and Twitter tags never drift apart.
 */
export function createMetadata({
  title,
  description = siteConfig.description,
  path,
  image,
  noIndex = false,
}: PageMetadataInput): Metadata {
  const socialTitle =
    typeof title === 'object'
      ? title.absolute
      : title
        ? `${title} | ${siteConfig.name}`
        : siteConfig.name;
  // A page-level `openGraph` object replaces the parent's, file-based image
  // included, so the default card has to be named explicitly. A segment's own
  // opengraph-image file still takes precedence over this.
  const images = [
    image ?? { url: '/opengraph-image', width: 1200, height: 630, alt: siteConfig.name },
  ];

  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: siteConfig.name,
      locale: siteConfig.ogLocale,
      url: path,
      title: socialTitle,
      description,
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images,
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}
