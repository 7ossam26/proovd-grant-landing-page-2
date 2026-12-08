"use client";

/**
 * Guides — the owner's "I'm stuck on visuals" section with the steel drawer
 * cabinet, ported from their proovd (7).html.
 *
 * The cabinet is the owner's own canvas engine (public/guides/cabinet.js,
 * plain JS, ~40 KB): it paints the drawers and guidebooks from a texture
 * atlas and runs the hover lens and the drawer interactions. Its own
 * fly-in is not used any more (owner: the text should come first, and the
 * visual "feels just there") — the entrance is choreographed here, in the
 * order the eye reads the section:
 *
 *   the headline rises line by line, then the paragraph (components/story,
 *   data-words) → then the cabinet comes up into place: from below,
 *   smaller and a degree off, settling on a long, soft ease, by which time
 *   its drawers are already moving. It is a visual cue (rank 2): whatever
 *   words arrive with it go first, and it waits for them; on a phone,
 *   where it sits under the text, it plays when it is itself on screen.
 *
 * As each scrolls away it leaves on its own — the words rise out, the
 * cabinet lifts and fades; coming back down plays them in again. The engine script loads ahead of time (its files
 * are already in the cache — the loader fetched them), so it is drawing
 * before the cabinet appears. With JS off the poster
 * image stands in for the live cabinet. The engine installs document-level
 * listeners and never tears down — the load is guarded so a remount can't
 * run it twice.
 */

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { CI_DONE } from "@/components/customer-intelligence/events";
import {
  CUE_IN,
  CUE_OUT,
  type CueInDetail,
  type CueOutDetail,
} from "@/components/story/story";
import "./guides.css";

const SCRIPT_SRC = "/guides/cabinet.js";
/** Where the cabinet waits below the line, and where it went above it. */
const CABINET_BELOW = { opacity: 0, y: 70, scale: 0.9, rotation: -1.5 };
const CABINET_ABOVE = { opacity: 0, y: -40, scale: 0.97, rotation: 0 };

export function Guides() {
  const ref = useRef<HTMLDivElement>(null);
  const figureRef = useRef<HTMLElement>(null);

  // The engine: loaded once, ahead of time — its WebGL set-up and texture
  // upload are a burst of main-thread work, and done during the entrance
  // they made the cabinet stutter in. The quiet moment is right after the
  // Customer intelligence story ends (the page is held until then, and
  // Guides is next); approaching the section any other way loads it a
  // screen early.
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (document.querySelector(`script[src="${SCRIPT_SRC}"]`)) return;
    let loaded = false;
    const load = () => {
      if (loaded) return;
      loaded = true;
      io.disconnect();
      window.removeEventListener(CI_DONE, load);
      const s = document.createElement("script");
      s.src = SCRIPT_SRC;
      s.async = true;
      document.body.append(s);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) load();
      },
      { rootMargin: "0px 0px 100% 0px" },
    );
    io.observe(root);
    window.addEventListener(CI_DONE, load);
    return () => {
      io.disconnect();
      window.removeEventListener(CI_DONE, load);
    };
  }, []);

  // The engine draws only while the section is on screen (a patch in
  // cabinet.js reads window.__cabinetOffscreen): off screen it would keep
  // rendering — and reading pixels back from WebGL — for nobody, and every
  // other section's motion paid for it in frames. Its clock pauses with it.
  // On touch screens it also holds still while the page is being scrolled
  // (owner: scrolling was "especially bad" here) and picks up the moment
  // the finger lets go; the last frame stays on screen meanwhile. And on
  // phones its lens renders at two-thirds resolution — the fisheye's own
  // softness hides it, and it is ~55% less work per frame.
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const w = window as Window & { __cabinetOffscreen?: boolean };
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (window.matchMedia("(max-width: 760px)").matches) {
      const lens = document.getElementById("cabinet-lens");
      if (lens instanceof HTMLCanvasElement && !lens.dataset.scaled) {
        lens.dataset.scaled = "";
        lens.width = 1040;
        lens.height = 1033;
      }
    }
    let inView = false;
    let scrolling = false;
    let idle = 0;
    const apply = () => {
      const off = !inView || scrolling;
      if (w.__cabinetOffscreen === off) return;
      w.__cabinetOffscreen = off;
      window.dispatchEvent(new Event("cabinet:visibility"));
    };
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      apply();
    });
    io.observe(root);
    const onScroll = () => {
      if (!scrolling) {
        scrolling = true;
        apply();
      }
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        scrolling = false;
        apply();
      }, 140);
    };
    if (touch) window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(idle);
      w.__cabinetOffscreen = false;
      window.dispatchEvent(new Event("cabinet:visibility"));
    };
  }, []);

  // The cabinet's entrance and exit, after the words (components/story).
  useEffect(() => {
    const figure = figureRef.current;
    if (!figure) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.set(figure, { ...CABINET_BELOW, transformOrigin: "60% 65%" });
    const onIn = (e: Event) => {
      const { from, delay } = (e as CustomEvent<CueInDetail>).detail;
      gsap.fromTo(figure, from === "above" ? CABINET_ABOVE : CABINET_BELOW, {
        opacity: 1,
        y: 0,
        scale: 1,
        rotation: 0,
        duration: 1.4,
        delay,
        ease: "expo.out",
        overwrite: true,
      });
    };
    const onOut = (e: Event) => {
      const { to } = (e as CustomEvent<CueOutDetail>).detail;
      gsap.to(figure, {
        ...(to === "above" ? CABINET_ABOVE : CABINET_BELOW),
        duration: 0.4,
        ease: "power3.in",
        overwrite: true,
      });
    };
    figure.addEventListener(CUE_IN, onIn);
    figure.addEventListener(CUE_OUT, onOut);
    return () => {
      figure.removeEventListener(CUE_IN, onIn);
      figure.removeEventListener(CUE_OUT, onOut);
      gsap.killTweensOf(figure);
      gsap.set(figure, { clearProps: "all" });
    };
  }, []);

  return (
    <div
      id="guides"
      ref={ref}
      className="gd-page"
      style={{ background: "#fcfcfc", color: "#012d10" }}
    >
      <section className="gd-hero" aria-labelledby="guides-title">
        <div className="gd-intro">
          <h2 id="guides-title" data-words>
            <span className="gd-line">“I’m stuck on visuals how</span>{" "}
            <span className="gd-line">do I make it appealing”</span>
          </h2>
          <p data-words>
            <span className="gd-line">
              We got you, with guides on basically anything
            </span>{" "}
            <span className="gd-line">
              you need from image generation prompts and
            </span>{" "}
            <span className="gd-line">tricks to how to phrase your perks</span>
          </p>
        </div>
        <figure
          ref={figureRef}
          className="gd-cabinet"
          data-cue
          data-rank="2"
          data-after="0.4"
          aria-label="Steel drawers with colorful PROOVD guidebooks"
        >
          <div className="cabinet-stage">
            <div id="cabinet-art">
              <img
                className="poster"
                width={1560}
                height={1550}
                alt=""
                src="/guides/poster.webp"
              />
              <img
                className="seed"
                width={1560}
                height={1550}
                alt=""
                src="/guides/seed.webp"
              />
              {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas takes no focus; decorative paint surface, as in the original */}
              <canvas
                id="cabinet-draw"
                width={1560}
                height={1550}
                aria-hidden="true"
              />
              {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas takes no focus; decorative paint surface, as in the original */}
              <canvas
                id="cabinet-lens"
                width={1560}
                height={1550}
                aria-hidden="true"
              />
            </div>
          </div>
        </figure>
      </section>
      <img hidden alt="" id="cabinet-textures" />
    </div>
  );
}
