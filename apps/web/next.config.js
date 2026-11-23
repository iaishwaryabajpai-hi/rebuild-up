/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  ...(process.env.NEXT_EXPORT === 'true' ? { output: 'export' } : {}),
  images: {
    unoptimized: true,
    domains: ['images.unsplash.com', 'world.openfoodfacts.org'],
  },
};

module.exports = nextConfig;
