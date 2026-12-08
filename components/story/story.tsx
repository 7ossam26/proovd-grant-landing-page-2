"use client";

/**
 * The page's conductor. Renders nothing. Every section is a chapter. A
 * chapter plays its entrance as it comes into view — when its [data-anchor]
 * (or the chapter itself) rises past 84% of the way down the screen — and
 * its exit as it leaves — when its bottom rises above the top 30% of the
 * screen, so only a sliver of it is still showing. Each on its own clock,
 * once, never tied to the scroll position (owner); scrolling back plays
 * them the other way round. So what is in front of the visitor has always
 * arrived, and what has gone is never left half-there — and nothing exits
 * while it still fills the screen (an earlier version paired exits with the
 * next section's arrival, which blanked most of the screen).
 *
 * Both lines are watched with IntersectionObservers, against live layout.
 * (It used to be ScrollTrigger, whose stored positions went stale whenever
 * a section grew — the FAQ grows as it types — so the footer sometimes
 * played early, off screen, and sometimes not at all; and every growth
 * re-measured every trigger, which cost frames on phones.)
 *
 * Inside a chapter, by data attribute:
 * - [data-words]   text whose words rise from their own baseline, line by
 *                  line; on exit they rise out the top. Optional data-delay.
 * - [data-rise]    a block that fades up in, and up and out.
 * - [data-out]     a block the section's own engine brings in the first
 *                  time; it only fades away on exit and back on return
 *                  (data-out="fade": opacity only).
 * Components with their own choreography listen for "chapter:in" /
 * "chapter:out" on their chapter element.
 *
 * It also writes <html data-nav-theme> (photo / dark / light: what is under
 * the navbar now), and refreshes the page's one ScrollTrigger (pricing's
 * card) when a section above it changes height.
 */

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect } from "react";

gsap.registerPlugin(ScrollTrigger);

export const CHAPTER_IN = "chapter:in";
export const CHAPTER_OUT = "chapter:out";

/** How far down the screen the nav probe sits. */
const PROBE = 24;
/** A chapter arrives once its anchor's top is above this share of the screen… */
const ARRIVE = 0.84;
/** …and leaves once its bottom is above this share. */
const DEPART = 0.3;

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
        duration: 0.7,
        ease: "expo.out",
        stagger: 0.022,
        overwrite: true,
      },
      at + j * 0.06,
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
  state: "in" | "out";
  arrived: boolean;
  present: boolean;
  tl?: gsap.core.Timeline;
};

const pageTop = (el: HTMLElement) =>
  el.getBoundingClientRect().top + window.scrollY;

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
      state: "out",
      arrived: false,
      present: true,
    }));
    // the order on screen (phones move a chapter with CSS `order`)
    const sort = () => chapters.sort((a, b) => pageTop(a.el) - pageTop(b.el));
    sort();
    chapters[0].state = "in";
    chapters[0].arrived = true;
    const byAnchor = new Map(chapters.map((c) => [c.anchor, c]));
    const byEl = new Map(chapters.map((c) => [c.el, c]));
    const allWords = (c: Chapter) => c.words.flatMap((w) => w.spans);
    const emit = (c: Chapter, type: string) =>
      c.el.dispatchEvent(new CustomEvent(type));

    const enter = (c: Chapter) => {
      c.state = "in";
      c.tl?.kill();
      if (!reduced) {
        const tl = gsap.timeline();
        c.words.forEach((w, i) => {
          riseWords(tl, w.spans, Number(w.el.dataset.delay ?? i * 0.1));
        });
        c.rises.forEach((r, i) => {
          tl.fromTo(
            r,
            { opacity: 0, y: 32 },
            { opacity: 1, y: 0, duration: 0.8, ease: "expo.out" },
            Number(r.dataset.delay ?? 0.12 + i * 0.08),
          );
        });
        for (const o of c.outs) {
          tl.to(
            o,
            o.dataset.out === "fade"
              ? { opacity: 1, duration: 0.6, ease: "power2.out" }
              : { opacity: 1, y: 0, duration: 0.7, ease: "expo.out" },
            0,
          );
        }
        c.tl = tl;
      }
      emit(c, CHAPTER_IN);
    };
    const leave = (c: Chapter) => {
      c.state = "out";
      c.tl?.kill();
      if (!reduced) {
        const tl = gsap.timeline({ defaults: { ease: "power3.in" } });
        const words = allWords(c);
        if (words.length) {
          tl.to(words, { yPercent: -115, duration: 0.35, stagger: 0.003 }, 0);
        }
        if (c.rises.length) {
          tl.to(c.rises, { opacity: 0, y: -24, duration: 0.35 }, 0);
        }
        for (const o of c.outs) {
          tl.to(
            o,
            o.dataset.out === "fade"
              ? { opacity: 0, duration: 0.4 }
              : { opacity: 0, y: -32, duration: 0.4 },
            0,
          );
        }
        c.tl = tl;
      }
      emit(c, CHAPTER_OUT);
    };

    const settle = (c: Chapter) => {
      const want = c.arrived && c.present;
      if (want && c.state !== "in") enter(c);
      else if (!want && c.state === "in") leave(c);
    };
    let arriveIO: IntersectionObserver | null = null;
    let departIO: IntersectionObserver | null = null;
    try {
      if (!reduced) {
        // Everything after the first chapter waits, hidden, for its entrance.
        for (const c of chapters.slice(1)) {
          const words = allWords(c);
          if (words.length) gsap.set(words, { yPercent: 115 });
          if (c.rises.length) gsap.set(c.rises, { opacity: 0, y: 32 });
        }
      }
      // arrived: the anchor's top is above the 84% line (in view, or passed)
      arriveIO = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            const c = byAnchor.get(e.target as HTMLElement);
            if (!c) continue;
            const r = e.boundingClientRect;
            c.arrived = e.isIntersecting || r.bottom <= 0;
            settle(c);
          }
        },
        { rootMargin: `0px 0px -${Math.round((1 - ARRIVE) * 100)}% 0px` },
      );
      // present: its bottom is still below the 30% line (or it's still
      // below the screen altogether)
      departIO = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            const c = byEl.get(e.target as HTMLElement);
            if (!c) continue;
            const line = e.rootBounds?.top ?? window.innerHeight * DEPART;
            c.present = e.isIntersecting || e.boundingClientRect.bottom > line;
            settle(c);
          }
        },
        { rootMargin: `-${Math.round(DEPART * 100)}% 0px 0px 0px` },
      );
      for (const c of chapters) {
        arriveIO.observe(c.anchor);
        departIO.observe(c.el);
      }
    } catch {
      // Fail open: if the choreography throws, nothing stays hidden.
      for (const c of chapters) {
        gsap.set([...allWords(c), ...c.rises, ...c.outs], {
          clearProps: "transform,opacity",
        });
      }
    }

    // Which surface is under the navbar: the chapter covering the probe
    // line, the footer included.
    let raf = 0;
    const pick = () => {
      raf = 0;
      let theme = chapters[0].el.dataset.navTheme ?? "photo";
      for (const c of chapters) {
        const r = c.el.getBoundingClientRect();
        if (r.top <= PROBE && r.bottom > PROBE) {
          // owner: the bar is white everywhere but the statement
          theme = c.el === footer ? "light" : (c.el.dataset.navTheme ?? theme);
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

    // The page's one ScrollTrigger (pricing's card) stores positions:
    // re-measure it when a section above it changes height — but not for
    // the FAQ and footer below it, which grow while the FAQ types, and
    // never more than every 400ms.
    let pending = 0;
    const refresh = () => {
      window.clearTimeout(pending);
      pending = window.setTimeout(() => {
        sort();
        ScrollTrigger.refresh();
        pick();
      }, 400);
    };
    const ro = new ResizeObserver(refresh);
    for (const c of chapters) {
      if (c.el === footer || c.el.querySelector("#faq")) continue;
      ro.observe(c.el);
    }
    window.addEventListener("resize", refresh);

    return () => {
      arriveIO?.disconnect();
      departIO?.disconnect();
      for (const c of chapters) c.tl?.kill();
      ro.disconnect();
      window.clearTimeout(pending);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", refresh);
      if (raf) cancelAnimationFrame(raf);
      delete html.dataset.navTheme;
    };
  }, []);

  return null;
}
