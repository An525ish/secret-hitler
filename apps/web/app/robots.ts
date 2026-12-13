import type { MetadataRoute } from 'next';
import { siteOrigin } from '@/shared/constants/seo';

export default function robots(): MetadataRoute.Robots {
  const origin = siteOrigin();
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/how-to-play', '/llms.txt', '/opengraph-image'],
        disallow: ['/r/', '/dev/', '/admin', '/api/'],
      },
      {
        userAgent: 'GPTBot',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/', '/admin'],
      },
      {
        userAgent: 'ChatGPT-User',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/', '/admin'],
      },
      {
        userAgent: 'ClaudeBot',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/', '/admin'],
      },
      {
        userAgent: 'Anthropic-AI',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/', '/admin'],
      },
      {
        userAgent: 'PerplexityBot',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/', '/admin'],
      },
      {
        userAgent: 'Google-Extended',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/', '/admin'],
      },
      {
        userAgent: 'Applebot-Extended',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/', '/admin'],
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
