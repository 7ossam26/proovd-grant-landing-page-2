"use client";

/**
 * The footer's entrance — from below, with personality (owner, 2026-12-09;
 * then on phones: "doesn't animate from down to up … boring"). Three kept
 * cues, each playing when it is itself on screen (as one cue, the wordmark
 * rose while still below a phone's screen):
 *  - the panel slides up into place as its top arrives;
 *  - the links pop up on a spring, one after another;
 *  - the wordmark's letters spring up through their baseline one after
 *    another, each tipped a little and overshooting, then a hop runs across
 *    them P → D, and the © fades in.
 * Kept: the footer never plays an exit (at the very bottom an iPhone's
 * bounce would flip it in and out). Transforms and opacity only. Reduced
 * motion: nothing moves.
 */

import gsap from "gsap";
import { useEffect } from "react";
import { CUE_IN, type CueInDetail } from "@/components/story/story";

export function FooterMotion() {
  useEffect(() => {
    const footer = document.querySelector<HTMLElement>("[data-footer]");
    if (!footer) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const nav = footer.querySelector<HTMLElement>("nav");
    const links = [...footer.querySelectorAll<HTMLElement>("nav a")];
    const line = footer.querySelector<HTMLElement>("[data-fm='line']");
    const letters = [
      ...footer.querySelectorAll<HTMLElement>("[data-fm='letter']"),
    ];
    const legal = footer.querySelector<HTMLElement>("[data-fm='legal']");
    if (!nav || !line || !legal || !letters.length) return;

    line.setAttribute("data-armed", "");
    gsap.set(footer, { y: 90 });
    gsap.set(links, { opacity: 0, y: 30 });
    gsap.set(letters, { yPercent: 110, rotation: 0 });
    gsap.set(legal, { opacity: 0 });

    const tls: gsap.core.Animation[] = [];
    const onPanel = (e: Event) => {
      const { delay } = (e as CustomEvent<CueInDetail>).detail;
      tls.push(
        gsap.fromTo(
          footer,
          { y: 90 },
          { y: 0, duration: 1, ease: "expo.out", delay },
        ),
      );
    };
    const onLinks = (e: Event) => {
      const { delay } = (e as CustomEvent<CueInDetail>).detail;
      tls.push(
        gsap.fromTo(
          links,
          { opacity: 0, y: 30, scale: 0.9 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.7,
            ease: "back.out(2.4)",
            stagger: 0.055,
            delay,
          },
        ),
      );
    };
    const onMark = (e: Event) => {
      const { delay } = (e as CustomEvent<CueInDetail>).detail;
      const tl = gsap.timeline({ delay });
      letters.forEach((l, k) => {
        tl.fromTo(
          l,
          { yPercent: 110, rotation: k % 2 ? 7 : -7 },
          {
            yPercent: 0,
            rotation: 0,
            duration: 0.75,
            ease: "back.out(2.1)",
          },
          k * 0.075,
        );
      });
      // the hop: once all are up, a quick wave runs across them
      const hop = 0.075 * letters.length + 0.45;
      letters.forEach((l, k) => {
        tl.to(
          l,
          {
            yPercent: -9,
            duration: 0.16,
            ease: "power2.out",
            yoyo: true,
            repeat: 1,
          },
          hop + k * 0.06,
        );
      });
      tl.fromTo(
        legal,
        { opacity: 0 },
        { opacity: 1, duration: 0.5 },
        hop + 0.3,
      );
      tls.push(tl);
    };
    footer.addEventListener(CUE_IN, onPanel as EventListener);
    nav.addEventListener(CUE_IN, onLinks);
    line.addEventListener(CUE_IN, onMark);
    return () => {
      for (const t of tls) t.kill();
      footer.removeEventListener(CUE_IN, onPanel);
      nav.removeEventListener(CUE_IN, onLinks);
      line.removeEventListener(CUE_IN, onMark);
      line.removeAttribute("data-armed");
      gsap.set([footer, legal, ...links, ...letters], {
        clearProps: "transform,opacity",
      });
    };
  }, []);

  return null;
}
