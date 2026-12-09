import type { MetadataRoute } from 'next';
import { siteOrigin } from '@/shared/constants/seo';

export default function robots(): MetadataRoute.Robots {
  const origin = siteOrigin();
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/how-to-play', '/llms.txt', '/opengraph-image'],
        disallow: ['/r/', '/dev/', '/api/'],
      },
      {
        userAgent: 'GPTBot',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/'],
      },
      {
        userAgent: 'ChatGPT-User',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/'],
      },
      {
        userAgent: 'ClaudeBot',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/'],
      },
      {
        userAgent: 'Anthropic-AI',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/'],
      },
      {
        userAgent: 'PerplexityBot',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/'],
      },
      {
        userAgent: 'Google-Extended',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/'],
      },
      {
        userAgent: 'Applebot-Extended',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/'],
      },
      {
        userAgent: 'Bytespider',
        disallow: '/',
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
