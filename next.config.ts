import type { NextConfig } from 'next';

// Fully static site: the single page is prerendered at build time into `out/`.
const nextConfig: NextConfig = {
  output: 'export',
};

export default nextConfig;
