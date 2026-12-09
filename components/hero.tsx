"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import {
  coverPlacement,
  currentPosture,
  HERO_PHOTOS,
  PORTRAIT_QUERY,
  subjectLeft,
} from "@/lib/hero-photo";
import { siteConfig } from "@/lib/site-config";
import styles from "./hero.module.css";

/** Satoshi's font box vs its ink: a text rect from the DOM is the font's
 *  ascent+descent box (1.01em + 0.24em), but the tallest glyphs only reach
 *  0.76em above the baseline. Trimming the difference off the top keeps the
 *  check honest about where the letters actually are. */
const ASCENT_GAP_EM = 1.01 - 0.76;

/** Smallest the type group may shrink to before the check gives up. */
const MIN_FIT = 0.3;

/** Rects of every word (not every line: a wrapped line's rect can carry the
 *  trailing space, which would read as type reaching ~0.25em further right
 *  than any letter does). */
function wordRects(el: HTMLElement): DOMRect[] {
  const out: DOMRect[] = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.textContent ?? "";
    for (const m of text.matchAll(/\S+/g)) {
      const at = m.index ?? 0;
      range.setStart(n, at);
      range.setEnd(n, at + m[0].length);
      for (const r of range.getClientRects()) out.push(r);
    }
  }
  return out;
}

export function Hero() {
  const rootRef = useRef<HTMLElement>(null);

  // ── THE FACE RULE: the type never goes onto him, at any screen size.
  //
  // CSS lays the type out 1:1 with the design (hero.module.css). This effect
  // then checks the result against his measured silhouette
  // (HERO_PHOTOS[…].edge, mapped through the same `cover` placement the
  // photo gets) and, only if a word, the logo or the button would come
  // within `clear` px of him — or leave the hero — shrinks the whole group
  // uniformly via --fit until nothing does. At the design sizes it stays 1.
  // The result is published as data-fit / data-clear for the e2e check.
  // The scroll arrow leaves as soon as the visitor scrolls (owner: "make
  // the arrow animate out when you scroll"), and stays gone. Scrolled
  // before it showed, it simply never appears.
  useEffect(() => {
    const cue = rootRef.current?.querySelector<HTMLElement>("[data-hero-cue]");
    if (!cue) return;
    const onScroll = () => {
      if (window.scrollY < 8) return;
      window.removeEventListener("scroll", onScroll);
      const shown = Number(getComputedStyle(cue).opacity) > 0.5;
      cue.dataset.gone = shown ? "out" : "early";
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const photo = root.querySelector<HTMLImageElement>("[data-hero-photo]");
    const items = Array.from(
      root.querySelectorAll<HTMLElement>("[data-hero-item]"),
    );

    const rects = (): DOMRect[] => {
      const out: DOMRect[] = [];
      for (const el of items) {
        if (el.dataset.heroItem === "text") {
          const f = Number.parseFloat(getComputedStyle(el).fontSize) || 0;
          for (const r of wordRects(el)) {
            const trim = ASCENT_GAP_EM * f;
            out.push(new DOMRect(r.x, r.y + trim, r.width, r.height - trim));
          }
        } else {
          out.push(el.getBoundingClientRect());
        }
      }
      return out;
    };

    const collides = (): boolean => {
      const box = root.getBoundingClientRect();
      if (!box.width || !box.height) return false;
      const profile = HERO_PHOTOS[currentPosture()];
      const at = coverPlacement(profile, box.width, box.height);
      // Breathing room kept between any letter and him: 0.5vw, never < 8px.
      const clear = Math.max(8, window.innerWidth * 0.005);
      for (const r of rects()) {
        const top = r.top - box.top - clear;
        const bottom = r.bottom - box.top + clear;
        const right = r.right - box.left + clear;
        if (top < 0 || bottom > box.height || right > box.width) return true;
        const x = subjectLeft(
          profile.edge,
          (top - at.y) / at.h,
          (bottom - at.y) / at.h,
        );
        if (x < 1 && right > at.x + x * at.w) return true;
      }
      return false;
    };

    const setFit = (f: number) => root.style.setProperty("--fit", String(f));

    // The photo is laid out from the very placement the check maps his
    // silhouette through (cover + zoom + slide, lib/hero-photo.ts), so what
    // is checked is exactly what is painted.
    const placePhoto = () => {
      if (!photo) return;
      const box = root.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const at = coverPlacement(
        HERO_PHOTOS[currentPosture()],
        box.width,
        box.height,
      );
      photo.style.left = `${at.x}px`;
      photo.style.top = `${at.y}px`;
      photo.style.width = `${at.w}px`;
      photo.style.height = `${at.h}px`;
    };

    const fitType = () => {
      // The entrance moves the type (hero.module.css); measuring mid-flight
      // would read the moving words, not where they land. Measure after.
      // Not the scroll arrow's: it bobs for good and isn't measured.
      const moving =
        root
          .getAnimations?.({ subtree: true })
          .filter(
            (a) =>
              a.playState === "running" &&
              !(
                (a.effect as KeyframeEffect | null)?.target as Element | null
              )?.closest?.("[data-hero-cue]"),
          ) ?? [];
      if (moving.length) {
        Promise.all(moving.map((a) => a.finished)).then(schedule, schedule);
        return;
      }
      try {
        placePhoto();
        setFit(1);
        let best = 1;
        if (collides()) {
          let lo = MIN_FIT;
          let hi = 1;
          for (let i = 0; i < 9; i++) {
            const mid = (lo + hi) / 2;
            setFit(mid);
            if (collides()) hi = mid;
            else lo = mid;
          }
          best = lo;
          setFit(best);
        }
        root.dataset.fit = best.toFixed(3);
        root.dataset.clear = String(!collides());
      } catch {
        // No layout engine (unit tests) — leave the design size in place.
        setFit(1);
      }
    };

    // Coalesce bursts (a drag-resize fires many) into one pass per frame. A
    // background tab runs no frames, so there it falls back to a timer —
    // the page must be laid out correctly before anyone switches to it.
    let raf = 0;
    let timer = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      if (document.hidden) timer = window.setTimeout(fitType, 0);
      else raf = requestAnimationFrame(fitType);
    };

    // Posture swap after load. The loader puts the first photo in; if the
    // window then crosses 5:4 (rotation, resize) the other file is needed.
    const mq = window.matchMedia(PORTRAIT_QUERY);
    const onPosture = () => {
      const posture = currentPosture();
      if (photo?.getAttribute("src") && photo.dataset.posture !== posture) {
        if (photo.src.startsWith("blob:")) URL.revokeObjectURL(photo.src);
        photo.dataset.posture = posture;
        photo.src = HERO_PHOTOS[posture].src;
      }
      schedule();
    };

    fitType();
    mq.addEventListener?.("change", onPosture);
    let ro: ResizeObserver | null = null;
    try {
      ro = new ResizeObserver(schedule);
      ro.observe(root);
    } catch {
      window.addEventListener("resize", schedule);
    }
    // Satoshi changes every width — measure again once it is in.
    document.fonts?.ready?.then(schedule, () => {});

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      mq.removeEventListener?.("change", onPosture);
      ro?.disconnect();
      window.removeEventListener("resize", schedule);
      root.style.removeProperty("--fit");
    };
  }, []);

  return (
    <section
      ref={rootRef}
      className={styles.hero}
      aria-label="Proovd"
      data-hero
    >
      <div className={styles.bg} aria-hidden="true">
        {/* No src on purpose: components/loader.tsx fetches the photo for
            this posture with real byte progress and hands it over, so it is
            downloaded once. With JS off, hero.module.css paints it as a
            background instead. */}
        <img className={styles.photo} alt="" data-hero-photo />
      </div>
      {/* fades (opacity only — see the layout pass) as the next section
          arrives: components/story */}
      <div className={styles.content} data-out="fade">
        <img
          className={`${styles.logo} ${styles.item}`}
          src="/assets/proovd-logo.svg"
          alt="Proovd"
          width={497}
          height={103}
          data-hero-logo
          data-hero-item="box"
        />
        <h1
          className={`${styles.headline} ${styles.item}`}
          data-hero-item="text"
        >
          {/* the owner's break (live site): "old" ends the first line */}
          <span className={styles.hline}>Don’t grow old</span>{" "}
          <span className={styles.hline}>finding your first user</span>
        </h1>
        <p className={`${styles.sub} ${styles.item}`} data-hero-item="text">
          ...our affiliates market while you build
        </p>
        <a
          className={`${styles.start} ${styles.item}`}
          href={siteConfig.founderInvite}
          data-hero-item="box"
        >
          Start
        </a>
      </div>
      {/* owner: an arrow that shows after a second of waiting and bobs —
          bottom centre on wider screens, bottom right on phones. Tapping it
          takes you past the hero. */}
      <button
        type="button"
        className={styles.cue}
        aria-label="Scroll down"
        data-hero-cue
        onClick={() => {
          const hero = rootRef.current;
          if (!hero) return;
          const still = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
          ).matches;
          window.scrollTo({
            top: hero.getBoundingClientRect().bottom + window.scrollY,
            behavior: still ? "auto" : "smooth",
          });
        }}
      >
        {/* owner: taller and slimmer than the first cut, with a thicker
            outline */}
        <svg viewBox="0 -4 100 152" aria-hidden="true">
          <path d="M39 4H61V99L77 83L92 98L50 140L8 98L23 83L39 99Z" />
        </svg>
      </button>
    </section>
  );
}
