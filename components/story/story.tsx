"use client";

/**
 * The page's conductor. Renders nothing. Every section is a chapter; when
 * the next one arrives, the one before it plays its exit and the new one
 * plays its entrance — both on their own clock, once, never tied to the
 * scroll position (owner: "I don't want shit to animate on scroll").
 * Scrolling back up past that point plays it the other way round.
 *
 * Inside a chapter, by data attribute:
 * - [data-anchor]  where "arrived" is measured: when its top reaches 82% of
 *                  the screen (the chapter itself if none).
 * - [data-words]   text whose words rise from their own baseline, line by
 *                  line (owner's pick: "rise from a line"); on exit they
 *                  rise out the top. Optional data-delay (s).
 * - [data-rise]    a block that fades up in, and up and out.
 * - [data-out]     a block the section's own engine brings in the first
 *                  time; it only fades away on exit and back on return
 *                  (data-out="fade": opacity only — the hero, whose layout
 *                  pass must not see a transform).
 * Sections with their own choreography listen for "chapter:in" /
 * "chapter:out" on their chapter element.
 *
 * It also writes <html data-nav-theme> (photo / dark / light: what is under
 * the navbar now; only "dark" — the statement — changes the bar) and keeps ScrollTrigger in step as sections settle their
 * height after load.
 */

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect } from "react";

gsap.registerPlugin(ScrollTrigger);

export const CHAPTER_IN = "chapter:in";
export const CHAPTER_OUT = "chapter:out";

/** How far down the screen the nav probe sits. */
const PROBE = 24;

/**
 * Wraps every word of `el` in a mask (<span class="rw"><span class="rwi">),
 * keeping its inline markup. Idempotent. Returns the inner spans.
 */
export function splitWords(el: HTMLElement): HTMLElement[] {
  if (!el.hasAttribute("data-split")) {
    el.setAttribute("data-split", "");
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const texts: Text[] = [];
    while (walker.nextNode()) texts.push(walker.currentNode as Text);
    for (const t of texts) {
      if (!t.data.trim()) continue;
      const frag = document.createDocumentFragment();
      for (const part of t.data.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          frag.append(part);
          continue;
        }
        const outer = document.createElement("span");
        outer.className = "rw";
        const inner = document.createElement("span");
        inner.className = "rwi";
        inner.textContent = part;
        outer.append(inner);
        frag.append(outer);
      }
      t.replaceWith(frag);
    }
  }
  return [...el.querySelectorAll<HTMLElement>(".rwi")];
}

/** Groups word spans into the lines they sit on now. */
function byLine(words: HTMLElement[]) {
  const lines: HTMLElement[][] = [];
  let top = Number.NaN;
  for (const w of words) {
    const t = (w.parentElement ?? w).getBoundingClientRect().top;
    if (!lines.length || Math.abs(t - top) > 4) {
      lines.push([]);
      top = t;
    }
    lines[lines.length - 1].push(w);
  }
  return lines;
}

/** Adds "words rise from their baseline, line by line" to a timeline. */
export function riseWords(
  tl: gsap.core.Timeline,
  words: HTMLElement[],
  at = 0,
) {
  byLine(words).forEach((line, j) => {
    tl.fromTo(
      line,
      { yPercent: 115 },
      {
        yPercent: 0,
        duration: 0.85,
        ease: "expo.out",
        stagger: 0.03,
        overwrite: true,
      },
      at + j * 0.08,
    );
  });
  return tl;
}

type Chapter = {
  el: HTMLElement;
  anchor: HTMLElement;
  words: { el: HTMLElement; spans: HTMLElement[] }[];
  rises: HTMLElement[];
  outs: HTMLElement[];
  tl?: gsap.core.Timeline;
};

export function Story() {
  useEffect(() => {
    const els = [
      ...document.querySelectorAll<HTMLElement>("main > [data-chapter]"),
    ];
    const footer = document.querySelector<HTMLElement>("[data-footer]");
    if (footer) els.push(footer);
    if (!els.length) return;
    const html = document.documentElement;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    ScrollTrigger.config({ ignoreMobileResize: true });

    const chapters: Chapter[] = els.map((el) => ({
      el,
      anchor: el.querySelector<HTMLElement>("[data-anchor]") ?? el,
      words: reduced
        ? []
        : [...el.querySelectorAll<HTMLElement>("[data-words]")].map((w) => ({
            el: w,
            spans: splitWords(w),
          })),
      rises: [...el.querySelectorAll<HTMLElement>("[data-rise]")],
      outs: [...el.querySelectorAll<HTMLElement>("[data-out]")],
    }));
    const allWords = (c: Chapter) => c.words.flatMap((w) => w.spans);
    const emit = (c: Chapter, type: string) =>
      c.el.dispatchEvent(new CustomEvent(type));

    const enter = (c: Chapter) => {
      c.tl?.kill();
      const tl = gsap.timeline();
      c.words.forEach((w, i) => {
        riseWords(tl, w.spans, Number(w.el.dataset.delay ?? i * 0.12));
      });
      c.rises.forEach((r, i) => {
        tl.fromTo(
          r,
          { opacity: 0, y: 36 },
          { opacity: 1, y: 0, duration: 0.9, ease: "expo.out" },
          Number(r.dataset.delay ?? 0.15 + i * 0.1),
        );
      });
      for (const o of c.outs) {
        tl.to(
          o,
          o.dataset.out === "fade"
            ? { opacity: 1, duration: 0.8, ease: "power2.out" }
            : { opacity: 1, y: 0, duration: 0.8, ease: "expo.out" },
          0,
        );
      }
      c.tl = tl;
      emit(c, CHAPTER_IN);
    };
    const leave = (c: Chapter) => {
      c.tl?.kill();
      const tl = gsap.timeline({ defaults: { ease: "power3.in" } });
      const words = allWords(c);
      if (words.length) {
        tl.to(words, { yPercent: -115, duration: 0.45, stagger: 0.004 }, 0);
      }
      if (c.rises.length) {
        tl.to(c.rises, { opacity: 0, y: -28, duration: 0.45 }, 0);
      }
      for (const o of c.outs) {
        tl.to(
          o,
          o.dataset.out === "fade"
            ? { opacity: 0, duration: 0.5 }
            : { opacity: 0, y: -40, duration: 0.5 },
          0,
        );
      }
      c.tl = tl;
      emit(c, CHAPTER_OUT);
    };

    // Fail open: if the choreography throws, nothing stays hidden.
    const ctx = gsap.context(() => {
      if (reduced) return;
      try {
        // Everything after the first chapter waits, hidden, for its entrance.
        for (const c of chapters.slice(1)) {
          const words = allWords(c);
          if (words.length) gsap.set(words, { yPercent: 115 });
          if (c.rises.length) gsap.set(c.rises, { opacity: 0, y: 36 });
        }
        for (let i = 1; i < chapters.length; i++) {
          const prev = chapters[i - 1];
          const next = chapters[i];
          ScrollTrigger.create({
            trigger: next.anchor,
            start: "top 82%",
            onEnter: () => {
              leave(prev);
              enter(next);
            },
            onLeaveBack: () => {
              leave(next);
              enter(prev);
            },
          });
        }
      } catch {
        for (const c of chapters) {
          gsap.set([...allWords(c), ...c.rises, ...c.outs], {
            clearProps: "transform,opacity",
          });
        }
      }
    });

    // Which surface is under the navbar: the chapter covering the probe
    // line (sections no longer overlap), the footer included.
    let raf = 0;
    const pick = () => {
      raf = 0;
      let theme = els[0].dataset.navTheme ?? "photo";
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (r.top <= PROBE && r.bottom > PROBE) {
          // owner: the bar is white everywhere but the statement — the
          // footer included
          theme = el === footer ? "light" : (el.dataset.navTheme ?? theme);
          break;
        }
      }
      if (html.dataset.navTheme !== theme) html.dataset.navTheme = theme;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(pick);
    };
    pick();
    window.addEventListener("scroll", onScroll, { passive: true });

    // Sections settle their own height after load (fonts, the engines'
    // stages): keep every trigger in step.
    let pending = 0;
    const refresh = () => {
      window.clearTimeout(pending);
      pending = window.setTimeout(() => {
        ScrollTrigger.refresh();
        pick();
      }, 120);
    };
    const ro = new ResizeObserver(refresh);
    for (const el of els) ro.observe(el);
    document.fonts?.ready?.then(refresh, () => {});

    return () => {
      ctx.revert();
      for (const c of chapters) c.tl?.kill();
      ro.disconnect();
      window.clearTimeout(pending);
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
      delete html.dataset.navTheme;
    };
  }, []);

  return null;
}
