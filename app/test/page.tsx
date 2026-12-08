import type { Metadata } from "next";
import { Landing } from "@/components/landing";

/**
 * proovd.co/test — the full landing page (owner: "test to be the live
 * one"), while proovd.co itself holds its loader at 90%. Kept out of search
 * (noindex, not in the sitemap) so it doesn't compete with the home page.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  alternates: { canonical: "/test" },
};

export default function LiveTest() {
  return <Landing />;
}
