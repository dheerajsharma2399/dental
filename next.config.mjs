// Solution 1: Update next.config.mjs to handle S3 images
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
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'dentalhyd-uploads-123.s3.ap-south-1.amazonaws.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.s3.ap-south-1.amazonaws.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https', 
        hostname: 's3.ap-south-1.amazonaws.com',
        port: '',
        pathname: '/dentalhyd-uploads-123/**',
      }
    ],
    // Optional: Disable optimization for external images if issues persist
    unoptimized: process.env.NODE_ENV === 'production' ? false : false,
  },
};

export default nextConfig;