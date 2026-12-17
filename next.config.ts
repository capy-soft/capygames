import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Render metadata in <head> for every client, not streamed into <body>.
  // Streamed tags were duplicated whenever TimeZoneSync refreshes the page on
  // a first visit; our metadata is static, so blocking on it costs nothing.
  htmlLimitedBots: /.*/,
};

export default nextConfig;
