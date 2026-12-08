import type { NextConfig } from "next";

/**
 * The section assets in /public: let a browser reuse what it has for an
 * hour (then serve it while revalidating for a day). Next's default for
 * /public is `max-age=0` — every reuse a round trip to the server — so
 * after the loader had downloaded everything, each image, script and clip
 * still asked the server again as its section used it, and on a phone line
 * the page visibly loaded in after the cover lifted (owner: "the website
 * loads without all the assets loading in"). The names aren't hashed, so
 * this is kept short: a replaced file reaches everyone within the hour.
 */
const SECTION_ASSETS = ["assets", "videos", "ci", "guides", "pricing"];

const nextConfig: NextConfig = {
  // Emit a minimal, self-contained server build for the Docker runner stage.
  output: "standalone",
  async headers() {
    return SECTION_ASSETS.map((dir) => ({
      source: `/${dir}/:path*`,
      headers: [
        {
          key: "Cache-Control",
          value: "public, max-age=3600, stale-while-revalidate=86400",
        },
      ],
    }));
  },
};

export default nextConfig;
