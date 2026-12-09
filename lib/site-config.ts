/**
 * Single source of truth for site-wide identity + SEO.
 *
 * Everything the Metadata API, robots.ts, sitemap.ts, JSON-LD and llms.txt need
 * reads from here. Environment-specific values (the canonical origin) come from
 * NEXT_PUBLIC_* with a production-safe fallback.
 */
export const siteConfig = {
  /** Brand / site name — used in the title template and social cards. */
  name: "Proovd",

  /**
   * Homepage <title> (default) — the tab text, all-caps per the owner.
   * Sub-pages get "%s | Proovd" via the title template in layout.tsx.
   * e2e/smoke.spec.ts asserts the tab title straight from this value.
   */
  defaultTitle: "PROOVD",

  /**
   * Default meta description (≤155 chars) — intent-matching, grounded in the
   * on-page story. Override per-page via the Metadata API.
   */
  description:
    "Describe your idea, get matched with vetted creators who pitch it to their audience, and let real backers pre-order before you build.",

  /**
   * One plain, self-contained definition of the product — the answer to
   * "What is Proovd?". Reused verbatim in JSON-LD and llms.txt (GEO).
   */
  tagline:
    "Proovd is a pre-order validation platform for founders: get matched with vetted creators who pitch your idea to their audience, so you only build what people will pay for.",

  /**
   * Canonical origin (no trailing slash). Drives `metadataBase`, canonical URLs,
   * robots.txt, sitemap.xml and JSON-LD @ids. Set NEXT_PUBLIC_SITE_URL in the
   * deploy env; the fallback is the production origin so a missing var can't ship
   * localhost URLs.
   */
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://proovd.co",

  /**
   * Where the page's calls to action lead while Proovd is invite only
   * (owner, 2026-12-09): Start, Jump in and Start Campaign → the founders'
   * invite page; "Got an audience?" → the affiliates' (components/invite).
   */
  founderInvite: "/founders",
  affiliateInvite: "/affiliates",

  /** Founders' sign-in to the app (the footer, and the invite page). */
  founderUrl: "https://app.proovd.co/login",
  /** Affiliates' sign-in to the app (the footer, and the invite page). */
  affiliateUrl: "https://app.proovd.co/affiliate/login",

  /**
   * Link previews (WhatsApp, Instagram, iMessage, X…): the share image —
   * the wordmark on the pricing sky with the share title under it, 1200×630
   * (owner, 2026-12-09) — and the title they show. The tab title stays
   * `defaultTitle`.
   */
  ogImage: "/og.jpg",
  shareTitle: "Your startup Proovd.",
} as const;
