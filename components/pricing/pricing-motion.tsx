"use client";

/**
 * Pricing's own motion; the rest of the card's pieces are cues in
 * components/story (each comes in as it is on screen).
 *
 * 1. The card grows with the scroll (owner: "expand on scroll … quick") —
 *    from 84% and a little low to full size over the first 30% of a screen
 *    after it appears: one short, physical gesture (the whole card, not a
 *    window opening in it). It runs backwards if you scroll back up.
 * 2. The price, as the eye reads it: the old price shows and is struck
 *    through → the new price drops in → "/ Campaign" slides up beside it.
 *    It is a cue: it plays when the price is on screen, after the title,
 *    and leaves with a quick fade.
 *
 * Both only ever animate toward the resting state the stylesheet already
 * draws, so if this never runs (no JS, reduced motion) the card is simply
 * there. If it throws, everything is shown. Every tween is fromTo with
 * explicit ends: a from() reads its end from GSAP's transform cache, which
 * a remount (StrictMode, Fast Refresh) leaves at the start value.
 */

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect } from "react";
import { CUE_IN, CUE_OUT, type CueInDetail } from "@/components/story/story";

gsap.registerPlugin(ScrollTrigger);

export function PricingMotion() {
  useEffect(() => {
    const root = document.getElementById("pricing");
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const q = (k: string) =>
      root.querySelector<HTMLElement>(`[data-pm="${k}"]`);
    const card = q("card");
    const price = q("price");
    const frame = card?.parentElement;
    const was = price?.querySelector<HTMLElement>("s");
    const now = price?.firstElementChild as HTMLElement | null;
    const per = price?.lastElementChild as HTMLElement | null;
    if (!card || !price || !frame || !was || !now || !per) return;

    // wider than a phone, everything here is quicker (owner: "animates too
    // slow on desktop"); the conductor passes the same pace to the cues
    const wide = !window.matchMedia("(max-width: 760px)").matches;
    let ctx: gsap.Context | null = null;
    try {
      ctx = gsap.context(() => {
        // ── 1. The card grows with the scroll.
        gsap.fromTo(
          card,
          { scale: 0.84, y: 48, transformOrigin: "50% 60%" },
          {
            scale: 1,
            y: 0,
            ease: "power2.out",
            scrollTrigger: {
              trigger: frame,
              start: "top 100%",
              end: wide ? "top 84%" : "top 70%",
              scrub: 0.25,
              invalidateOnRefresh: true,
              // grown once, it stays grown (owner: no animating out and
              // in again as you scroll past and back)
              onLeave: (self) => {
                self.kill(true);
                gsap.set(card, { scale: 1, y: 0 });
              },
            },
          },
        );

        // ── 2. The price.
        gsap.set([was, now, per], { opacity: 0 });
        gsap.set(was, { "--strike": 0 });
        let tl: gsap.core.Timeline | null = null;
        const onIn = (e: Event) => {
          const { delay, pace = 1 } = (e as CustomEvent<CueInDetail>).detail;
          tl?.kill();
          tl = gsap
            .timeline({ delay, defaults: { ease: "expo.out" } })
            .timeScale(1 / pace)
            .fromTo(
              was,
              { opacity: 0, y: 8 },
              { opacity: 0.85, y: 0, duration: 0.3 },
              0,
            )
            .fromTo(
              was,
              { "--strike": 0 },
              { "--strike": 1, duration: 0.28, ease: "power2.inOut" },
              0.16,
            )
            .fromTo(
              now,
              { yPercent: -50, opacity: 0 },
              { yPercent: 0, opacity: 1, duration: 0.55, ease: "back.out(2)" },
              0.3,
            )
            .fromTo(
              per,
              { opacity: 0, y: 10 },
              { opacity: 1, y: 0, duration: 0.45 },
              0.42,
            );
        };
        const onOut = () => {
          tl?.kill();
          tl = gsap
            .timeline()
            .to([was, now, per], {
              opacity: 0,
              duration: 0.3,
              ease: "power3.in",
            })
            .set(was, { "--strike": 0 });
        };
        price.addEventListener(CUE_IN, onIn);
        price.addEventListener(CUE_OUT, onOut);

        // ── 3. The Start Campaign link: the words slide in, then the arrow
        // springs out after them and settles — the last beat, the action.
        const cta = q("cta");
        const arrow = cta?.querySelector<HTMLElement>("[data-arrow]");
        let ctaTl: gsap.core.Timeline | null = null;
        const ctaIn = (e: Event) => {
          if (!cta || !arrow) return;
          const {
            from,
            delay,
            pace = 1,
          } = (e as CustomEvent<CueInDetail>).detail;
          ctaTl?.kill();
          ctaTl = gsap
            .timeline({ delay, defaults: { ease: "expo.out" } })
            .timeScale(1 / pace)
            .fromTo(
              cta,
              {
                opacity: 0,
                x: from === "above" ? 0 : -28,
                y: from === "above" ? -20 : 0,
              },
              { opacity: 1, x: 0, y: 0, duration: 0.8 },
              0,
            )
            .fromTo(
              arrow,
              { opacity: 0, x: "-0.7em", scale: 0.6 },
              {
                opacity: 1,
                x: "0em",
                scale: 1,
                duration: 0.7,
                ease: "back.out(2.6)",
              },
              0.28,
            );
        };
        const ctaOut = () => {
          if (!cta) return;
          ctaTl?.kill();
          ctaTl = gsap.timeline().to(cta, {
            opacity: 0,
            duration: 0.3,
            ease: "power2.in",
          });
        };
        // ── 4. The sheen across the glass, once its points are in.
        const sheen = q("sheen");
        const sheenIn = (e: Event) => {
          if (!sheen) return;
          const { delay, pace = 1 } = (e as CustomEvent<CueInDetail>).detail;
          gsap.fromTo(
            sheen,
            { xPercent: -130 },
            {
              xPercent: 130,
              duration: 1.2 * pace,
              ease: "power2.inOut",
              delay: delay + 0.2 * pace,
              overwrite: true,
            },
          );
        };
        sheen?.addEventListener(CUE_IN, sheenIn);
        if (cta && arrow) {
          gsap.set(cta, { opacity: 0 });
          cta.addEventListener(CUE_IN, ctaIn);
          cta.addEventListener(CUE_OUT, ctaOut);
        }
        return () => {
          tl?.kill();
          ctaTl?.kill();
          price.removeEventListener(CUE_IN, onIn);
          price.removeEventListener(CUE_OUT, onOut);
          cta?.removeEventListener(CUE_IN, ctaIn);
          sheen?.removeEventListener(CUE_IN, sheenIn);
          cta?.removeEventListener(CUE_OUT, ctaOut);
        };
      }, root);
    } catch {
      // Fail open: show the card as the stylesheet draws it.
      ctx?.revert();
      ctx = null;
    }

    return () => ctx?.revert();
  }, []);

  return null;
}
