/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['replicate'],
  },
};

module.exports = nextConfig;
