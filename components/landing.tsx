import { CustomerIntelligence } from "@/components/customer-intelligence/customer-intelligence";
import { Days } from "@/components/days/days";
import { Faq } from "@/components/faq/faq";
import { Footer } from "@/components/footer/footer";
import { Guides } from "@/components/guides/guides";
import { Hero } from "@/components/hero";
import { HowItWorks } from "@/components/how-it-works/how-it-works";
import { Loader } from "@/components/loader";
import { Nav } from "@/components/nav/nav";
import { Payments } from "@/components/payments/payments";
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
      {/* Chapters (components/story): every element inside plays its own
          entrance when it is on screen, and its exit as it leaves. The
          owner's order (2026-12-09): How it works → the visuals (Guides) →
          How payments work, then Customer intelligence. */}
      <main>
        <Chapter theme="photo" order={1} layer={2}>
          <Hero />
        </Chapter>
        <Chapter theme="dark" order={2} layer={1}>
          <Statement />
        </Chapter>
        <Chapter theme="light" order={3}>
          <HowItWorks />
        </Chapter>
        <Chapter theme="light" order={4}>
          <Guides />
        </Chapter>
        <Chapter theme="dark" order={5}>
          <Payments />
        </Chapter>
        <Chapter theme="light" order={6}>
          <CustomerIntelligence />
        </Chapter>
        <Chapter theme="light" order={7}>
          <Days />
        </Chapter>
        <Chapter theme="light" order={8}>
          <Pricing />
        </Chapter>
        <Chapter theme="light" order={9}>
          <Faq />
        </Chapter>
      </main>
      <Footer />
      <Story />
    </>
  );
}
