import { Landing } from "@/components/landing";
import { JsonLd } from "@/lib/json-ld";
import { siteConfig } from "@/lib/site-config";

// One @graph: who Proovd is (Organization) and the site (WebSite), cross-linked
// by @id. Facts only; no SearchAction (there is no site search) and no sameAs
// (no live profiles yet).
const url = siteConfig.siteUrl;
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${url}/#organization`,
      name: siteConfig.name,
      url,
      logo: `${url}/assets/Proovd%20Logo.webp`,
      description: siteConfig.tagline,
    },
    {
      "@type": "WebSite",
      "@id": `${url}/#website`,
      name: siteConfig.name,
      url,
      description: siteConfig.description,
      publisher: { "@id": `${url}/#organization` },
    },
  ],
};

export default function Home() {
  return (
    <>
      <JsonLd schema={structuredData} />
      {/* owner (2026-12-09): proovd.co is the full page, live (it held its
          loader at 90% for a while, with the page at /test — now gone) */}
      <Landing />
    </>
  );
}
