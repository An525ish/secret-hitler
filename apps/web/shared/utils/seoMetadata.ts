import type { Metadata } from 'next';
import {
  DEFAULT_OG_IMAGE_PATH,
  SITE_KEYWORDS,
  SITE_NAME,
  absoluteUrl,
  buildTitle,
  siteOrigin,
  type PageSeo,
  type RobotsDirective,
} from '@/shared/constants/seo';

function robotsFor(directive: RobotsDirective | undefined): Metadata['robots'] {
  const value = directive ?? 'index, follow';
  const index = value.startsWith('index');
  const follow = value.includes('follow') && !value.includes('nofollow');
  return {
    index,
    follow,
    googleBot: {
      index,
      follow,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  };
}

/** Turn a PageSeo into Next Metadata so pages don't hand-roll OG/Twitter/canonical. */
export function metadataFor(page: PageSeo): Metadata {
  const canonical = absoluteUrl(page.path);
  const image = absoluteUrl(page.imagePath ?? DEFAULT_OG_IMAGE_PATH);
  const indexable = (page.robots ?? 'index, follow').startsWith('index');

  return {
    title: page.title,
    description: page.description,
    keywords: indexable ? [...SITE_KEYWORDS] : undefined,
    applicationName: SITE_NAME,
    authors: [{ name: SITE_NAME }],
    creator: SITE_NAME,
    referrer: 'strict-origin-when-cross-origin',
    robots: robotsFor(page.robots),
    alternates: {
      canonical,
      languages: { en: canonical, 'x-default': canonical },
      types: { 'text/plain': absoluteUrl('/llms.txt') },
    },
    openGraph: {
      type: page.ogType ?? 'website',
      siteName: SITE_NAME,
      locale: 'en_IN',
      url: canonical,
      title: buildTitle(page.title),
      description: page.description,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: `${SITE_NAME}: play online with 5 to 10 friends`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: buildTitle(page.title),
      description: page.description,
      images: [image],
    },
    appleWebApp: {
      title: SITE_NAME,
      capable: true,
    },
    metadataBase: new URL(siteOrigin()),
  };
}
