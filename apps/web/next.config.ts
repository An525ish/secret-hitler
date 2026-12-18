import type { NextConfig } from 'next';

/**
 * Where the socket may connect: the configured server (http polling, then the ws upgrade), or
 * any host on port 4000 when unset, matching `serverUrl()` for phones on the LAN.
 */
function socketSources(): string {
  const configured = process.env.NEXT_PUBLIC_SERVER_URL?.trim();
  if (!configured) return 'http://*:4000 https://*:4000 ws://*:4000 wss://*:4000';
  const origin = new URL(configured).origin;
  return `${origin} ${origin.replace(/^http/, 'ws')}`;
}

const dev = process.env.NODE_ENV === 'development';

// Inline scripts stay allowed: nonces would make every page dynamic and lose prerendering.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${socketSources()}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(process.env.VERCEL ? ['upgrade-insecure-requests'] : []),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
];

const nextConfig: NextConfig = {
  // Enabled by the project owner; see AGENTS.md.
  experimental: {
    agentFeedback: true,
  },
  poweredByHeader: false,
  headers: async () => [
    { source: '/:path*', headers: securityHeaders },
    // Kept out of robots.txt on purpose (it would advertise the path); noindex does the job.
    { source: '/admin-panel', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
  ],
  transpilePackages: ['@secret-hitler/core'],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
