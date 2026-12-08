"use client";

/**
 * Pricing's entrance (owner: "expand on scroll like the card itself, and
 * quick, until it gets to full size, and everything else animates into
 * it").
 *
 * 1. The card opens with the scroll: a small rounded window of sky in the
 *    middle widens to the full card over half a screen of scrolling —
 *    short, so it reads as one gesture, not a wait. It runs backwards if
 *    you scroll back up.
 * 2. The moment it is full size, the contents flow in on their own clock,
 *    in the order the eye reads a price: the title rises → the old price
 *    shows and a line is drawn through it → the new price drops in with a
 *    small settle → "/ Campaign" → the glass panel slides in and its items
 *    rise one by one → the Start Campaign link, the fine print → the glow
 *    blooms in the corner. ~1.6s.
 * 3. When the next section arrives (components/story's "chapter:out") the
 *    contents run back out, fast, and the card closes; coming back up opens
 *    it again and replays the contents.
 *
 * It only ever animates toward the resting state the stylesheet already
 * draws, so if this never runs (no JS, reduced motion) the card is simply
 * there.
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

const SMALL = "inset(20% 27% 20% 27% round 5cqw)";
const FULL = "inset(0% 0% 0% 0% round 2.45cqw)";
const CLOSED = "inset(9% 12% 9% 12% round 4cqw)";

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
    const titleWords = splitWords(title);
    const panelWords = splitWords(panelTitle);
    const itemWords = q("item").map((li) => splitWords(li));

    // Fail open: if the motion throws, the card is simply there.
    let ctx: gsap.Context | null = null;
    try {
      ctx = gsap.context(() => {
        // ── 2. The contents, once the card is full size.
        const fill = gsap.timeline({
          paused: true,
          defaults: { ease: "expo.out", duration: 0.8 },
        });
        riseWords(fill, titleWords, 0);
        fill
          .from(q("glow"), { opacity: 0, scale: 0.4, duration: 1.6 }, 0.1)
          .from(was, { opacity: 0, y: 10, duration: 0.45 }, 0.28)
          .fromTo(
            was,
            { "--strike": 0 },
            { "--strike": 1, duration: 0.36, ease: "power2.inOut" },
            0.52,
          )
          .from(
            q("now"),
            { yPercent: -55, opacity: 0, duration: 0.7, ease: "back.out(2.4)" },
            0.74,
          )
          .from(q("per"), { opacity: 0, x: -8, duration: 0.5 }, 0.88)
          .from(q("panel"), { x: 46, opacity: 0, duration: 0.9 }, 0.42);
        riseWords(fill, panelWords, 0.55);
        itemWords.forEach((words, i) => {
          riseWords(fill, words, 0.68 + i * 0.07);
        });
        fill
          .from(q("cta"), { x: -24, opacity: 0, duration: 0.7 }, 1.1)
          .from(q("fine"), { opacity: 0, duration: 0.6 }, 1.25);
        // the words start below their lines until the fill plays
        gsap.set([...titleWords, ...panelWords, ...itemWords.flat()], {
          yPercent: 115,
        });

        let filled = false;
        let closed = false;
        let opened = 0;
        const fillIn = () => {
          if (filled || closed) return;
          filled = true;
          fill.timeScale(1).play();
        };
        const fillOut = () => {
          if (!filled) return;
          filled = false;
          fill.timeScale(2.6).reverse();
        };

        // ── 1. The card opens with the scroll.
        // (its first update fires while it is being created — hence the guard)
        let open: gsap.core.Tween | null = null;
        open = gsap.fromTo(
          card,
          { clipPath: SMALL },
          {
            clipPath: FULL,
            ease: "power2.out",
            scrollTrigger: {
              trigger: frame,
              start: "top 92%",
              end: "top 42%",
              scrub: 0.35,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                opened = self.progress;
              },
            },
            onUpdate: () => {
              if (!open) return;
              const p = open.progress();
              if (p >= 0.999) fillIn();
              else if (p < 0.94) fillOut();
            },
          },
        );

        // ── 3. Out as the next section arrives; open again on return.
        const onOut = () => {
          closed = true;
          fillOut();
          gsap.to(card, {
            clipPath: CLOSED,
            opacity: 0,
            duration: 0.45,
            ease: "power3.in",
            overwrite: "auto",
          });
        };
        const onIn = () => {
          if (!closed) return;
          closed = false;
          gsap.to(card, {
            clipPath: FULL,
            opacity: 1,
            duration: 0.6,
            ease: "expo.out",
            overwrite: "auto",
            onComplete: () => {
              if (opened >= 0.999) fillIn();
            },
          });
        };
        chapter.addEventListener(CHAPTER_IN, onIn);
        chapter.addEventListener(CHAPTER_OUT, onOut);
        return () => {
          chapter.removeEventListener(CHAPTER_IN, onIn);
          chapter.removeEventListener(CHAPTER_OUT, onOut);
        };
      }, root);
    } catch {
      ctx?.revert();
      ctx = null;
    }

    return () => ctx?.revert();
  }, []);

  return null;
}
