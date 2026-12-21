import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // NASA APOD, NASA Image Library thumbnails and YouTube video thumbnails.
    remotePatterns: [
      new URL("https://apod.nasa.gov/**"),
      new URL("https://images-assets.nasa.gov/**"),
      new URL("https://images-api.nasa.gov/**"),
      new URL("https://i.ytimg.com/vi/**"),
    ],
  },
  async redirects() {
    return ["/demo", "/network", "/connect", "/agents"].map((source) => ({
      source,
      destination: "/ask",
      permanent: true,
    }));
  },
  turbopack: {
    // satellite.js's WebAssembly runtimes hang the build; we only use its JS SGP4.
    resolveAlias: {
      "#wasm-single-thread": "./lib/orbit/satellite-wasm-stub.ts",
      "#wasm-multi-thread": "./lib/orbit/satellite-wasm-stub.ts",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
