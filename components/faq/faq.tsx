"use client";

/**
 * Founder FAQs — "Quick questions", ported 1:1 from the owner's Founder
 * FAQs.html. Each answer is an iOS-5-style text thread that springs in bubble
 * by bubble. Laptops (≥900px): a left column of the headline, the questions
 * and two cards, with the chosen thread beside it. Phones: questions that open
 * into their thread in place. The top 6 questions show; "All FAQs" adds the
 * rest.
 *
 * The owner's engine (engine.js) renders everything into #faq-root and owns
 * its listeners for the life of the page, so it mounts once. Its entrance
 * (the headline typing itself out, the questions rising, the first thread)
 * waits until the section is on screen.
 */

import gsap from "gsap";
import { useEffect, useRef } from "react";
import "./faq.css";

let mounted = false;

export function Faq() {
  const hostRef = useRef<HTMLElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const root = rootRef.current;
    if (!host || !root || mounted) return;
    mounted = true;
    let cancelled = false;
    import("./engine.js")
      .then(({ mountFaq }) => {
        if (!cancelled) mountFaq({ gsap, host, root });
      })
      // A failed engine leaves an empty section, never a broken page.
      .catch(() => {});
    return () => {
      cancelled = true;
      mounted = false;
    };
  }, []);

  return (
    <section id="faq" ref={hostRef} aria-label="Founder FAQs">
      <div id="faq-root" ref={rootRef} data-anchor data-out />
    </section>
  );
}
