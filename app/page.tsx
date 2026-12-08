import { CustomerIntelligence } from "@/components/customer-intelligence/customer-intelligence";
import { Faq } from "@/components/faq/faq";
import { Footer } from "@/components/footer/footer";
import { Guides } from "@/components/guides/guides";
import { Hero } from "@/components/hero";
import { HowItWorks } from "@/components/how-it-works/how-it-works";
import { Loader } from "@/components/loader";
import { Nav } from "@/components/nav/nav";
import { Pricing } from "@/components/pricing/pricing";
import { Statement } from "@/components/statement/statement";
import { Chapter } from "@/components/story/chapter";
import { Story } from "@/components/story/story";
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
      {/* Covers the hero until every asset is in, then lifts. */}
      <Loader />
      <Nav />
      {/* Chapters (components/story): each section plays its entrance when
          it arrives and its exit when the next one does. */}
      <main>
        <Chapter theme="photo">
          <Hero />
        </Chapter>
        <Chapter theme="dark">
          <Statement />
        </Chapter>
        <Chapter theme="light">
          <HowItWorks />
        </Chapter>
        <Chapter theme="light">
          <CustomerIntelligence />
        </Chapter>
        <Chapter theme="light">
          <Guides />
        </Chapter>
        <Chapter theme="light">
          <Pricing />
        </Chapter>
        <Chapter theme="light">
          <Faq />
        </Chapter>
      </main>
      <Footer />
      <Story />
    </>
  );
}
