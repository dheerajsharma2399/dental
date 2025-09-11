// next.config.mjs - Optimized for Vercel S3 deployment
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
    // Disable optimization for S3 images to prevent INVALID_IMAGE_OPTIMIZE_REQUEST errors
    unoptimized: true,
    // Alternative: You can also try deviceSizes and imageSizes optimization
    // deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    // imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  // Optional: Add output configuration for better Vercel compatibility
  output: 'standalone',
};

export default nextConfig;