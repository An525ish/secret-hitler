import type { MetadataRoute } from 'next';
import { PUBLIC_PAGES, absoluteUrl } from '@/shared/constants/seo';

/** Set per deploy: pages change with releases, not on a schedule. */
const BUILT_AT = new Date();

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.map((page) => ({
    url: absoluteUrl(page.path),
    lastModified: BUILT_AT,
    changeFrequency: page.path === '/' ? 'weekly' : 'monthly',
    priority: page.path === '/' ? 1 : 0.8,
  }));
}
