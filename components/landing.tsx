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

/**
 * The landing page itself, shared by `/` and `/test`. `loaderHoldAt` makes
 * the loader stop at that percentage and stay up (the /test page, for
 * looking at the loader on its own); without it the loader lifts once
 * everything is in.
 */
export function Landing({ loaderHoldAt }: { loaderHoldAt?: number }) {
  return (
    <>
      <Loader holdAt={loaderHoldAt} />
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
