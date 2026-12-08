"use client";

/**
 * Pricing's entrance (owner: the card should "expand on scroll … quick",
 * then everything animates into it — and later: it wasn't quick enough,
 * people scrolled past before it finished).
 *
 * 1. The card grows with the scroll — from 84% and a little low to full
 *    size — over the first 30% of a screen after it appears: one short,
 *    physical gesture (the whole card, not a window opening in it). It runs
 *    backwards if you scroll back up.
 * 2. When it is ~60% grown the contents flow in on their own clock, fast
 *    (~1s), in the order the eye reads a price: the title rises → the old
 *    price shows and is struck through → the new price drops in → "/
 *    Campaign" → the glass panel slides in and its items rise → the Start
 *    Campaign link → the fine print; the glow blooms behind it all. So it
 *    has landed while the card is still in front of the visitor.
 * 3. When the next section arrives (components/story's "chapter:out") the
 *    contents run out, fast, and the card lifts away; coming back plays it
 *    again.
 *
 * It only ever animates toward the resting state the stylesheet already
 * draws, so if this never runs (no JS, reduced motion) the card is simply
 * there. If it throws, everything is shown.
 */

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect } from "react";
import {
  CHAPTER_IN,
  CHAPTER_OUT,
  riseWords,
  splitWords,
} from "@/components/story/story";

gsap.registerPlugin(ScrollTrigger);

export function PricingMotion() {
  useEffect(() => {
    const root = document.getElementById("pricing");
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const chapter = root.closest<HTMLElement>("[data-chapter]") ?? root;
    const q = (k: string) => [
      ...root.querySelectorAll<HTMLElement>(`[data-pm="${k}"]`),
    ];
    const [card] = q("card");
    const [was] = q("was");
    const [title] = q("title");
    const [panelTitle] = q("panel-title");
    const frame = card?.parentElement;
    if (!card || !was || !title || !panelTitle || !frame) return;

    let ctx: gsap.Context | null = null;
    try {
      const titleWords = splitWords(title);
      const panelWords = splitWords(panelTitle);
      const itemWords = q("item").map((li) => splitWords(li));
      ctx = gsap.context(() => {
        // ── 2. The contents.
        const fill = gsap.timeline({
          paused: true,
          defaults: { ease: "expo.out", duration: 0.6 },
        });
        riseWords(fill, titleWords, 0);
        // explicit start AND end values everywhere: a from() reads its end
        // from GSAP's transform cache, which a remount (StrictMode, Fast
        // Refresh) leaves at the start value — the button stayed 16px left
        fill
          .fromTo(
            q("glow"),
            { opacity: 0, scale: 0.6 },
            { opacity: 1, scale: 1, duration: 1 },
            0,
          )
          .fromTo(
            q("panel"),
            { x: 36, opacity: 0 },
            { x: 0, opacity: 1, duration: 0.6 },
            0.12,
          )
          .fromTo(
            was,
            { opacity: 0, y: 8 },
            { opacity: 0.85, y: 0, duration: 0.3 },
            0.12,
          )
          .fromTo(
            was,
            { "--strike": 0 },
            { "--strike": 1, duration: 0.26, ease: "power2.inOut" },
            0.26,
          )
          .fromTo(
            q("now"),
            { yPercent: -50, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: 0.5, ease: "back.out(2)" },
            0.38,
          )
          .fromTo(
            q("per"),
            { opacity: 0, x: -6 },
            { opacity: 1, x: 0, duration: 0.35 },
            0.46,
          );
        riseWords(fill, panelWords, 0.2);
        itemWords.forEach((words, i) => {
          riseWords(fill, words, 0.28 + i * 0.045);
        });
        fill
          .fromTo(
            q("cta"),
            { x: -16, opacity: 0 },
            { x: 0, opacity: 1, duration: 0.5 },
            0.5,
          )
          .fromTo(
            q("fine"),
            { opacity: 0 },
            { opacity: 0.9, duration: 0.4 },
            0.6,
          );
        gsap.set([...titleWords, ...panelWords, ...itemWords.flat()], {
          yPercent: 115,
        });

        let filled = false;
        let away = false;
        let grown = 0;
        const fillIn = () => {
          if (filled || away) return;
          filled = true;
          fill.timeScale(1).play();
        };
        const fillOut = () => {
          if (!filled) return;
          filled = false;
          fill.timeScale(3).reverse();
        };

        // ── 1. The card grows with the scroll.
        gsap.set(
          [
            ...q("glow"),
            ...q("panel"),
            was,
            ...q("now"),
            ...q("per"),
            ...q("cta"),
            ...q("fine"),
          ],
          { opacity: 0 },
        );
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
              end: "top 70%",
              scrub: 0.25,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                grown = self.progress;
                if (grown >= 0.6) fillIn();
                else if (grown < 0.3) fillOut();
              },
            },
          },
        );

        // ── 3. Away as the next section arrives; back on return.
        const onOut = () => {
          away = true;
          fillOut();
          gsap.to(frame, {
            opacity: 0,
            y: -32,
            duration: 0.4,
            ease: "power3.in",
            overwrite: "auto",
          });
        };
        const onIn = () => {
          if (!away) return;
          away = false;
          gsap.to(frame, {
            opacity: 1,
            y: 0,
            duration: 0.55,
            ease: "expo.out",
            overwrite: "auto",
          });
          if (grown >= 0.6) fillIn();
        };
        chapter.addEventListener(CHAPTER_IN, onIn);
        chapter.addEventListener(CHAPTER_OUT, onOut);
        return () => {
          chapter.removeEventListener(CHAPTER_IN, onIn);
          chapter.removeEventListener(CHAPTER_OUT, onOut);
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
