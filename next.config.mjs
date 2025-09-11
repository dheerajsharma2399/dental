
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    config.resolve.alias['@'] = path.resolve(__dirname, './');
    return config;
  },

  images: {

    // Add both domains and remotePatterns for maximum compatibility
    domains: [
      'dentalhyd-uploads-123.s3.ap-south-1.amazonaws.com',
      's3.ap-south-1.amazonaws.com'
    ],


    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'dentalhyd-uploads-123.s3.ap-south-1.amazonaws.com',
        pathname: '/**',
      },
      // (optional) regionless virtual-hosted–style in case you ever use it
      {
        protocol: 'https',
        hostname: 'dentalhyd-uploads-123.s3.amazonaws.com',
        pathname: '/**',
      },
      // (optional) path-style endpoint pattern
      {
        protocol: 'https',
        hostname: 's3.ap-south-1.amazonaws.com',
        pathname: '/dentalhyd-uploads-123/**',
      },
    ],

    // Enable optimized image handling
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96],
    minimumCacheTTL: 3600,
    
    unoptimized: true,

  },

  output: 'standalone',
};

export default nextConfig;
