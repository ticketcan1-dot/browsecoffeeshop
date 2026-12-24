/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: { root: import.meta.dirname },
  serverExternalPackages: ['sharp'],
  images: {
    formats: ['image/webp'],
    qualities: [75, 86],
    // The images of the film carry their version in the address
    localPatterns: [{ pathname: '/film/**' }, { pathname: '/**', search: '' }],
    deviceSizes: [390, 640, 828, 1080, 1440, 1920],
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
  // Files read from disk by a route must be shipped with it (Vercel)
  outputFileTracingIncludes: {
    '/api/admin/demo': ['./public/demo/**/*'],
    '/api/**/*': ['./node_modules/sharp/**/*', './node_modules/@img/**/*'],
  },
  async headers() {
    const forever = [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }];
    return [
      { source: '/film/:path*', headers: forever },
      { source: '/demo/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }] },
    ];
  },
};

export default nextConfig;
