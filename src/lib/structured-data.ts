import type { Organization, WebSite, WithContext } from 'schema-dts';

import { siteConfig } from '@/site.config';

/** Every schema.org Organization subtype: LocalBusiness, Dentist, LegalService, Store... */
export type OrganizationType = Exclude<Organization, string>['@type'];

/**
 * The business itself. `organizationType` narrows it (LocalBusiness, Dentist,
 * LegalService...) so search engines get the most specific type available.
 */
export function organizationJsonLd(): WithContext<Organization> {
  const { contact } = siteConfig;

  return {
    '@context': 'https://schema.org',
    '@type': siteConfig.organizationType,
    // Stable id so page-level nodes (Service, Product…) can reference the business.
    '@id': `${siteConfig.url}#organization`,
    name: siteConfig.name,
    ...(siteConfig.legalName ? { legalName: siteConfig.legalName } : {}),
    description: siteConfig.description,
    url: siteConfig.url,
    logo: new URL('/icon.svg', siteConfig.url).toString(),
    ...(contact.email ? { email: contact.email } : {}),
    ...(contact.phone ? { telephone: contact.phone } : {}),
    ...(contact.address ? { address: { '@type': 'PostalAddress', ...contact.address } } : {}),
    ...(siteConfig.socials.length > 0 ? { sameAs: siteConfig.socials.map((s) => s.href) } : {}),
  } as WithContext<Organization>;
}

export function websiteJsonLd(): WithContext<WebSite> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteConfig.name,
    url: siteConfig.url,
    inLanguage: siteConfig.language,
    publisher: { '@id': `${siteConfig.url}#organization` },
  };
}
