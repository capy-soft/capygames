import type { MetadataRoute } from 'next';

import { deploymentEnv } from '@/env';
import { siteConfig } from '@/site.config';

export default function robots(): MetadataRoute.Robots {
  if (deploymentEnv !== 'production') {
    return { rules: { userAgent: '*', disallow: '/' } };
  }

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/auth/', '/account/', '/history', '/reset-password', '/signup/complete'],
    },
    sitemap: new URL('/sitemap.xml', siteConfig.url).toString(),
  };
}
