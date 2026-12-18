/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    instrumentationHook: true,                              // starts the built-in broker + bridge when the server starts
    serverComponentsExternalPackages: ["aedes", "mqtt"],    // node-only packages stay out of the webpack bundle
  },
};
module.exports = nextConfig;
