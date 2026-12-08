import type { Metadata } from "next";
import { Landing } from "@/components/landing";

/**
 * proovd.co/test — the landing page with its loader held at 90%: the count
 * runs up to 90% with the real loading and stays there; the page never
 * opens. For looking at the loader. Kept out of search (noindex, and not in
 * the sitemap).
 */
export const metadata: Metadata = {
  title: "Loader test",
  robots: { index: false, follow: false },
  alternates: { canonical: "/test" },
};

export default function LoaderTest() {
  return <Landing loaderHoldAt={90} />;
}
