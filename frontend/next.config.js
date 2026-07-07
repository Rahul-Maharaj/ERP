/** @type {import('next').NextConfig} */
const nextConfig = {
  // 'standalone' is for Docker/server deployments (Vercel, Railway, etc.)
  // DO NOT use 'export' — this app uses server features (auth, API rewrites)
  output: 'standalone',
  images: {
    domains: ['localhost'],
    unoptimized: process.env.NODE_ENV === 'development',
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1'}/:path*`,
      },
    ];
  },
  // Fixes hydration issues with zustand persist
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
};

module.exports = nextConfig;
