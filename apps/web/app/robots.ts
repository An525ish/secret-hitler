import type { MetadataRoute } from 'next';
import { siteOrigin } from '@/shared/constants/seo';

export default function robots(): MetadataRoute.Robots {
  const origin = siteOrigin();
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/how-to-play', '/llms.txt', '/opengraph-image'],
        disallow: ['/r/', '/dev/', '/admin-panel', '/api/'],
      },
      {
        userAgent: 'GPTBot',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/', '/admin-panel'],
      },
      {
        userAgent: 'ChatGPT-User',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/', '/admin-panel'],
      },
      {
        userAgent: 'ClaudeBot',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/', '/admin-panel'],
      },
      {
        userAgent: 'Anthropic-AI',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/', '/admin-panel'],
      },
      {
        userAgent: 'PerplexityBot',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/', '/admin-panel'],
      },
      {
        userAgent: 'Google-Extended',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/', '/admin-panel'],
      },
      {
        userAgent: 'Applebot-Extended',
        allow: ['/', '/how-to-play', '/llms.txt'],
        disallow: ['/r/', '/dev/', '/admin-panel'],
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
