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
      {/* the owner's order; on phones Customer intelligence comes before
          How it works (CSS order — the conductor follows the screen) */}
      <main>
        <Chapter theme="photo" order={1}>
          <Hero />
        </Chapter>
        <Chapter theme="dark" order={2}>
          <Statement />
        </Chapter>
        <Chapter theme="light" order={3} phoneOrder={4} phoneHold={60}>
          <HowItWorks />
        </Chapter>
        <Chapter theme="light" order={4} phoneOrder={3}>
          <CustomerIntelligence />
        </Chapter>
        <Chapter theme="light" order={5}>
          <Guides />
        </Chapter>
        <Chapter theme="light" order={6}>
          <Pricing />
        </Chapter>
        <Chapter theme="light" order={7}>
          <Faq />
        </Chapter>
      </main>
      <Footer />
      <Story />
    </>
  );
}
