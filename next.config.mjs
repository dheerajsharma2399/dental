// next.config.mjs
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
    // Allow exactly the S3 hosts you’ll serve from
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

    // You can keep this while debugging CORS/headers
    unoptimized: true,
  },
};

export default nextConfig;
