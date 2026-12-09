"use client";

/**
 * The footer's entrance, from below and with a little personality (owner,
 * 2026-12-09): the panel slides up into place; the links pop up one after
 * another on a soft spring; the wordmark springs up through the line at its
 * foot, overshooting a touch and settling with a squash; then the © fades
 * in. Transforms and opacity only. It plays once (the footer is a kept cue:
 * at the bottom of the page an iPhone's bounce would otherwise flip it in
 * and out — the glitch). Reduced motion: nothing moves.
 */

import gsap from "gsap";
import { useEffect } from "react";
import { CUE_IN, type CueInDetail } from "@/components/story/story";

export function FooterMotion() {
  useEffect(() => {
    const footer = document.querySelector<HTMLElement>("[data-footer]");
    if (!footer) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const links = [...footer.querySelectorAll<HTMLElement>("nav a")];
    const mark = footer.querySelector<HTMLElement>("[data-fm='mark']");
    const legal = footer.querySelector<HTMLElement>("[data-fm='legal']");
    if (!mark || !legal) return;

    gsap.set(footer, { y: 90 });
    gsap.set(links, { opacity: 0, y: 26 });
    gsap.set(mark, { yPercent: 105, scaleY: 1 });
    gsap.set(legal, { opacity: 0 });

    let tl: gsap.core.Timeline | null = null;
    const onIn = (e: Event) => {
      const { delay } = (e as CustomEvent<CueInDetail>).detail;
      tl?.kill();
      tl = gsap
        .timeline({ delay })
        .fromTo(footer, { y: 90 }, { y: 0, duration: 0.9, ease: "expo.out" }, 0)
        .fromTo(
          links,
          { opacity: 0, y: 26 },
          {
            opacity: 1,
            y: 0,
            duration: 0.6,
            ease: "back.out(2.2)",
            stagger: 0.06,
          },
          0.18,
        )
        .fromTo(
          mark,
          { yPercent: 105 },
          { yPercent: 0, duration: 0.85, ease: "back.out(1.5)" },
          0.42,
        )
        // it lands: a quick squash and back
        .fromTo(
          mark,
          { scaleY: 1 },
          {
            scaleY: 0.92,
            duration: 0.12,
            ease: "power2.out",
            yoyo: true,
            repeat: 1,
          },
          0.98,
        )
        .fromTo(legal, { opacity: 0 }, { opacity: 1, duration: 0.5 }, 1.05);
    };
    footer.addEventListener(CUE_IN, onIn);
    return () => {
      tl?.kill();
      footer.removeEventListener(CUE_IN, onIn);
      gsap.set([footer, mark, legal, ...links], {
        clearProps: "transform,opacity",
      });
    };
  }, []);

  return null;
}
