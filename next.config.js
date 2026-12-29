const isDev = process.env.NODE_ENV === 'development';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,

  onDemandEntries: {
    maxInactiveAge: 25 * 1000,
    pagesBufferLength: 2,
  },

  webpack: (config, { dev }) => {
    config.resolve = config.resolve || {};
    config.resolve.fallback = {
      ...(config.resolve.fallback || {}),
      bufferutil: false,
      'utf-8-validate': false,
    };

    // Previene bucles de re-compilación ignorando carpetas de caché
    if (dev) {
      config.watchOptions = {
        poll: 800, // Revisa cambios en archivos cada 800ms
        aggregateTimeout: 300,
        ignored: ['**/.git', '**/node_modules', '**/.next'],
      };
    }

    return config;
  },

  skipTrailingSlashRedirect: true, // necesario para socket.io

  async rewrites() {
    const server = process.env.SERVER_API_URL || 'http://localhost:3001';
    return [
      { source: '/backend/:path*', destination: `${server}/:path*` },
      { source: '/socket.io/', destination: `${server}/socket.io/` },
    ];
  },

  async headers() {
    // Evita forzar 'no-store' a los assets estáticos internos de Next.js (_next/static)
    if (isDev) {
      return [
        {
          source: '/((?!_next/static|_next/image|favicon.ico).*)',
          headers: [
            {
              key: 'Cache-Control',
              value: 'no-store, must-revalidate',
            },
          ],
        },
      ];
    }
    return [];
  },
};

module.exports = nextConfig;