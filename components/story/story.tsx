"use client";

/**
 * The page's conductor. Renders nothing.
 *
 * Every element animates on its own, when it is itself in front of the
 * visitor (owner: "every single element animates in and out", "the user's
 * focus on what's in front of him") — not when its section starts. On a
 * phone most sections are taller than the screen; when the section's
 * arrival played everything, whatever sat below the fold had finished
 * before anyone saw it, and it looked like it was "just there".
 *
 * So each cue — an element marked below — is watched on its own:
 * - it ARRIVES when its top rises past 88% of the way down the screen
 *   (or its own `data-line`), and plays its entrance, from below;
 * - it LEAVES when its bottom rises above the top 14% (just under the
 *   navbar), and plays its exit up and away;
 * - scrolling back reverses both: it comes back down from above, and sinks
 *   out the bottom when it drops back below the line.
 * Each on its own clock, never tied to the scroll position (owner: nothing
 * animates *with* the scroll).
 *
 * What arrives together plays in order, so the page reads like a story:
 * cues that arrive in the same moment are sorted by rank, then top to
 * bottom, then left to right, and each starts `data-after` seconds (default
 * 0.08) after the one before it. Visuals carry a higher rank and a longer
 * `data-after`, so the words always come first and the visual follows them
 * (owner: "the text animates in, then the visual").
 *
 * Cues, by data attribute:
 * - [data-words]  text whose words rise from their own baseline, line by
 *                 line (masks: .rw/.rwi in globals.css), and leave the same
 *                 way.
 * - [data-rise]   a block that comes in and goes out; its value picks how:
 *                 "" / "up", "scale", "from-right", "from-left", "fade",
 *                 "bloom". It returns to its stylesheet opacity.
 * - [data-out]    a block its section's own engine brings in the first
 *                 time (the hero's type, CI's scene, the FAQ); it only
 *                 fades away as it leaves and back as it returns
 *                 (data-out="fade": opacity only).
 * - [data-cue]    the component animates it itself: it gets "cue:in"
 *                 ({ from, delay }) and "cue:out" ({ to }) events.
 * data-rise-phone picks a different variant on phones (≤760px).
 * Optional on any: data-keep (plays its entrance, never leaves — How it
 * works' pill, owner), data-rank (default 1), data-after (s), data-delay (s),
 * data-line (the arrive line, a share of the screen height).
 *
 * It also writes <html data-nav-theme> (photo / dark / light: what is under
 * the navbar now), and refreshes the page's one ScrollTrigger (pricing's
 * card) when a section above it changes height.
 */

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect } from "react";

gsap.registerPlugin(ScrollTrigger);

export const CUE_IN = "cue:in";
export const CUE_OUT = "cue:out";
export type Side = "below" | "above";
export type CueInDetail = { from: Side; delay: number };
export type CueOutDetail = { to: Side };

/** How far down the screen the nav probe sits. */
const PROBE = 24;
/** A cue arrives once its top is above this share of the screen… */
const ARRIVE = 0.88;
/** …and leaves once its bottom is above this share. */
const DEPART = 0.14;
/** Seconds between cues that arrive together. */
const GAP = 0.08;
/** However long the queue, nothing waits longer than this to start. */
const MAX_WAIT = 1;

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

/**
 * Adds "words rise from their baseline, line by line" to a timeline.
 * `from` is where they start, in % of their height: 115 below the line,
 * -115 above it (coming back down).
 */
export function riseWords(
  tl: gsap.core.Timeline,
  words: HTMLElement[],
  at = 0,
  from = 115,
) {
  byLine(words).forEach((line, j) => {
    tl.fromTo(
      line,
      { yPercent: from },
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

/** Words leave through their line: up (-115) or down (115). */
export function sinkWords(words: HTMLElement[], to: number) {
  return gsap.to(words, {
    yPercent: to,
    duration: 0.32,
    ease: "power3.in",
    stagger: 0.003,
    overwrite: true,
  });
}

type Pose = gsap.TweenVars;
/** Where a [data-rise] block waits, by variant: below the line / above. */
const RISE: Record<string, { below: Pose; above: Pose }> = {
  up: { below: { y: 44 }, above: { y: -32 } },
  scale: { below: { y: 30, scale: 0.94 }, above: { y: -24, scale: 0.97 } },
  "from-right": { below: { x: 56 }, above: { y: -28 } },
  "from-left": { below: { x: -28 }, above: { y: -28 } },
  fade: { below: {}, above: {} },
  bloom: { below: { scale: 0.55 }, above: { scale: 0.85 } },
  /* a list item: in from a little low and left, one after another */
  item: { below: { x: -18, y: 10 }, above: { y: -12 } },
};
const pose = (variant: string, side: Side): Pose => ({
  opacity: 0,
  x: 0,
  y: 0,
  scale: 1,
  ...(RISE[variant] ?? RISE.up)[side],
});

/** The opacity the stylesheet gives `el` (not a hidden state left inline). */
function restOpacity(el: HTMLElement) {
  const inline = el.style.opacity;
  el.style.opacity = "";
  const o = Number.parseFloat(getComputedStyle(el).opacity);
  el.style.opacity = inline;
  return Number.isFinite(o) ? o : 1;
}

type Kind = "words" | "rise" | "out" | "cue";
type Cue = {
  el: HTMLElement;
  kind: Kind;
  spans: HTMLElement[];
  variant: string;
  rest: number;
  rank: number;
  after: number;
  delay: number;
  line: number;
  state: "in" | Side;
  arrived: boolean;
  present: boolean;
  seen: boolean;
  keep: boolean;
  anim?: gsap.core.Animation;
};

export function Story() {
  useEffect(() => {
    const html = document.documentElement;
    const chapters = [
      ...document.querySelectorAll<HTMLElement>("main > [data-chapter]"),
    ];
    const footer = document.querySelector<HTMLElement>("[data-footer]");
    if (footer) chapters.push(footer);
    if (!chapters.length) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    ScrollTrigger.config({ ignoreMobileResize: true });

    const cues: Cue[] = [];
    const observers: IntersectionObserver[] = [];
    let flushTimer = 0;
    try {
      if (!reduced) {
        const onPhone = window.matchMedia("(max-width: 760px)").matches;
        const make = (el: HTMLElement, kind: Kind): Cue => {
          const d = el.dataset;
          return {
            el,
            kind,
            spans: kind === "words" ? splitWords(el) : [],
            variant:
              kind === "rise"
                ? (onPhone && d.risePhone) || d.rise || "up"
                : (d.out ?? ""),
            rest: kind === "rise" ? restOpacity(el) : 1,
            rank: Number(d.rank ?? (kind === "out" ? 2 : 1)),
            after: Number(d.after ?? GAP),
            delay: Number(d.delay ?? 0),
            line: Number(d.line ?? ARRIVE),
            state: "below",
            arrived: false,
            present: true,
            seen: false,
            keep: el.hasAttribute("data-keep"),
          };
        };
        for (const el of document.querySelectorAll<HTMLElement>("[data-words]"))
          cues.push(make(el, "words"));
        for (const el of document.querySelectorAll<HTMLElement>("[data-rise]"))
          cues.push(make(el, "rise"));
        for (const el of document.querySelectorAll<HTMLElement>("[data-out]"))
          cues.push(make(el, "out"));
        for (const el of document.querySelectorAll<HTMLElement>("[data-cue]"))
          cues.push(make(el, "cue"));

        // Everything waits, hidden, for its own entrance.
        for (const c of cues) {
          if (c.kind === "words") gsap.set(c.spans, { yPercent: 115 });
          else if (c.kind === "rise") gsap.set(c.el, pose(c.variant, "below"));
        }

        // The queue: what arrives together starts in order, each `after`
        // the one before; nothing waits more than MAX_WAIT.
        let clock = Number.NEGATIVE_INFINITY;
        const slot = (after: number) => {
          const now = performance.now() / 1000;
          const start = Math.min(Math.max(now, clock + after), now + MAX_WAIT);
          clock = start;
          return start - now;
        };

        const enter = (c: Cue, from: Side, delay: number) => {
          c.state = "in";
          c.anim?.kill();
          c.anim = undefined;
          if (c.kind === "words") {
            const tl = gsap.timeline({ delay });
            riseWords(tl, c.spans, 0, from === "above" ? -115 : 115);
            c.anim = tl;
          } else if (c.kind === "rise") {
            c.anim = gsap.fromTo(c.el, pose(c.variant, from), {
              opacity: c.rest,
              x: 0,
              y: 0,
              scale: 1,
              duration: c.variant === "bloom" ? 1.4 : 0.85,
              ease: "expo.out",
              delay,
              overwrite: true,
            });
          } else if (c.kind === "out") {
            // the first time, its own engine brings it in
            if (c.seen) {
              c.anim = gsap.to(c.el, {
                opacity: 1,
                y: 0,
                duration: 0.6,
                ease: "power2.out",
                delay,
                overwrite: true,
              });
            }
            c.seen = true;
          } else {
            c.el.dispatchEvent(
              new CustomEvent<CueInDetail>(CUE_IN, { detail: { from, delay } }),
            );
          }
        };
        const leave = (c: Cue, to: Side) => {
          c.state = to;
          c.anim?.kill();
          c.anim = undefined;
          if (c.kind === "words") {
            c.anim = sinkWords(c.spans, to === "above" ? -115 : 115);
          } else if (c.kind === "rise") {
            c.anim = gsap.to(c.el, {
              ...pose(c.variant, to),
              duration: 0.35,
              ease: "power3.in",
              overwrite: true,
            });
          } else if (c.kind === "out") {
            if (c.seen) {
              c.anim = gsap.to(c.el, {
                opacity: 0,
                ...(c.variant === "fade"
                  ? {}
                  : { y: to === "above" ? -32 : 32 }),
                duration: 0.4,
                ease: "power3.in",
                overwrite: true,
              });
            }
          } else {
            c.el.dispatchEvent(
              new CustomEvent<CueOutDetail>(CUE_OUT, { detail: { to } }),
            );
          }
        };

        const pending = new Set<Cue>();
        const flush = () => {
          flushTimer = 0;
          const ins: Cue[] = [];
          for (const c of pending) {
            const want = c.arrived && c.present;
            if (want) {
              if (c.state !== "in") ins.push(c);
            } else {
              const side: Side = c.present ? "below" : "above";
              // a kept cue (data-keep) stays once it has come in
              if (c.state === "in") {
                if (!c.keep) leave(c, side);
              } else c.state = side;
            }
          }
          pending.clear();
          const box = new Map(
            ins.map((c) => [c, c.el.getBoundingClientRect()]),
          );
          const at = (c: Cue) => box.get(c) as DOMRect;
          ins.sort(
            (a, b) =>
              a.rank - b.rank ||
              at(a).top - at(b).top ||
              at(a).left - at(b).left,
          );
          for (const c of ins) {
            const from: Side = c.state === "above" ? "above" : "below";
            enter(c, from, slot(c.after) + c.delay);
          }
        };
        const queue = (c: Cue) => {
          pending.add(c);
          if (!flushTimer) flushTimer = window.setTimeout(flush, 0);
        };

        const byEl = new Map(cues.map((c) => [c.el, c]));
        // arrived: the top is above the cue's line (in view, or passed)
        const lines = [...new Set(cues.map((c) => c.line))];
        for (const line of lines) {
          const io = new IntersectionObserver(
            (entries) => {
              for (const e of entries) {
                const c = byEl.get(e.target as HTMLElement);
                if (!c) continue;
                c.arrived =
                  e.isIntersecting || e.boundingClientRect.bottom <= 0;
                queue(c);
              }
            },
            {
              rootMargin: `0px 0px -${Math.round((1 - line) * 100)}% 0px`,
            },
          );
          for (const c of cues) if (c.line === line) io.observe(c.el);
          observers.push(io);
        }
        // present: the bottom is still below the depart line (or the whole
        // thing is still below the screen)
        const departIO = new IntersectionObserver(
          (entries) => {
            for (const e of entries) {
              const c = byEl.get(e.target as HTMLElement);
              if (!c) continue;
              const line = e.rootBounds?.top ?? window.innerHeight * DEPART;
              c.present =
                e.isIntersecting || e.boundingClientRect.bottom > line;
              queue(c);
            }
          },
          { rootMargin: `-${Math.round(DEPART * 100)}% 0px 0px 0px` },
        );
        for (const c of cues) departIO.observe(c.el);
        observers.push(departIO);
      }
    } catch {
      // Fail open: if the choreography throws, nothing stays hidden.
      for (const o of observers) o.disconnect();
      for (const c of cues) {
        c.anim?.kill();
        gsap.set([c.el, ...c.spans], { clearProps: "transform,opacity" });
      }
    }

    // Which surface is under the navbar: the chapter covering the probe
    // line, the footer included.
    let raf = 0;
    const pick = () => {
      raf = 0;
      let theme = chapters[0].dataset.navTheme ?? "photo";
      for (const el of chapters) {
        const r = el.getBoundingClientRect();
        if (r.top <= PROBE && r.bottom > PROBE) {
          // owner: the bar is white everywhere but the statement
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

    // The page's one ScrollTrigger (pricing's card) stores positions:
    // re-measure it when a section above it changes height — but not for
    // the FAQ and footer below it, which grow while the FAQ types, and
    // never more than every 400ms.
    let pending = 0;
    const refresh = () => {
      window.clearTimeout(pending);
      pending = window.setTimeout(() => {
        ScrollTrigger.refresh();
        pick();
      }, 400);
    };
    const ro = new ResizeObserver(refresh);
    for (const el of chapters) {
      if (el === footer || el.querySelector("#faq")) continue;
      ro.observe(el);
    }
    window.addEventListener("resize", refresh);

    return () => {
      for (const o of observers) o.disconnect();
      window.clearTimeout(flushTimer);
      for (const c of cues) c.anim?.kill();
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
