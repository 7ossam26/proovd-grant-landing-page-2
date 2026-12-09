"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { STEPS } from "@/components/how-it-works/data";
import {
  CRANK_SRC,
  CRANK_STILL_SRC,
  PAGE_LOADED,
  takeEarlyCrank,
  takeEarlyPhoto,
} from "@/lib/early";
import { currentPosture, HERO_PHOTOS } from "@/lib/hero-photo";
import styles from "./loader.module.css";

/**
 * The loading screen — a full-screen cover with the crank clip looping above
 * a 0→100% count. It stays up until EVERY asset the page shows has actually
 * arrived, then lifts off the hero. There is no minimum and no fixed run
 * time: on a warm cache it is gone in a blink, on a slow line it waits.
 *
 * The count is real progress, weighted by bytes:
 *   · the hero photo for this posture — fetched here with a streamed body,
 *     so its share moves byte by byte, then handed to the hero's <img> as a
 *     blob URL (downloaded once) and decoded before the count can finish;
 *   · the crank clip itself — streamed the same way, then played from a
 *     blob URL; on a phone that refuses to play video (iOS Low Power Mode)
 *     the same loop shows as an animated image instead of nothing;
 *   · Satoshi, and the logo — done/not done;
 *   · the window `load` event — a gate for everything else in the document;
 *   · and everything below the fold (owner: "the loader only finishes when
 *     everything is loaded"): How it works' clips — in the format this
 *     browser will pick — and posters, the backer photos, the Guides
 *     cabinet's script and textures, the pricing sky, and the section
 *     engines' code. Each is fetched with a streamed body (its share moves
 *     byte by byte) into the HTTP cache, where its section finds it.
 * The number on screen eases toward that figure, never passes it, and only
 * reads 100% once every item is in.
 *
 * What is on screen comes first: the crank and the hero photo start from an
 * inline script in <head> (lib/early.ts) as the HTML arrives, and the
 * below-the-fold downloads wait until those two are in (or 2.5s), so they
 * never crowd the crank out — they used to, and it never showed.
 *
 * Nothing can hold it forever: every item also completes on its own failure
 * path, and if progress stops moving for STALL_MS the cover lifts anyway (a
 * dead connection, an engine that never reports a buffer). That is a stall
 * rule, not a run time — it never fires while bytes are still arriving.
 */

/** Byte sizes of the files whose progress we can't stream. Re-check if a
 *  file is replaced (`ls -l public/assets styles/fonts`). */
// 672×672 H.264 re-encode of the owner's 960×960 clip (768 KB → 82 KB): the
// clip never shows wider than 336 CSS px, i.e. 672 device px at 2×.
const CRANK = { src: CRANK_SRC, bytes: 81_866 };
const FONT_BYTES = 42_588; // styles/fonts/Satoshi-Variable.woff2
const LOGO_BYTES = 17_683; // public/assets/proovd-logo.svg
const DOC_BYTES = 1_000; // the window `load` gate — a token share

const STALL_MS = 10_000; // no progress at all for this long → lift anyway
const EASE_MS = 140; // time constant of the count's chase
const HOLD_MS = 200; // beat at 100% before lifting
const EXIT_MS = 450; // the cover's fade — matches loader.module.css
const FIRST_MS = 2_500; // below-the-fold waits at most this for the crank/photo

type Phase = "loading" | "leaving" | "gone";
type Item = { weight: number; done: number };

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

/** Save-Data only (Chromium). Deliberately NOT `effectiveType`: Chrome
 *  reports "2g" while its estimate is cold, which denied the clip even on
 *  localhost. */
function wantsLessData() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean } })
    .connection;
  return c?.saveData === true;
}

function canPlayMp4() {
  try {
    const probe = document.createElement("video");
    if (typeof probe.canPlayType !== "function") return false;
    return (
      probe.canPlayType('video/mp4; codecs="avc1.42E01E"') !== "" ||
      probe.canPlayType("video/mp4") !== ""
    );
  } catch {
    return false;
  }
}

/**
 * `holdAt` (unused now; proovd.co once showed only this): the count
 * follows real progress up to that percentage and stops there; the cover
 * never lifts and the page behind doesn't scroll — the loader on its own.
 */
export function Loader({ holdAt }: { holdAt?: number } = {}) {
  const [phase, setPhase] = useState<Phase>("loading");
  const crankRef = useRef<HTMLVideoElement>(null);
  const stillRef = useRef<HTMLImageElement>(null);
  // Written straight to textContent by the rAF loop — 60 state updates a
  // second through React would be renders for nothing.
  const countRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const crank = crankRef.current;
    const still = stillRef.current;
    const count = countRef.current;
    const hero = document.querySelector<HTMLElement>("[data-hero]");
    const photo = document.querySelector<HTMLImageElement>("[data-hero-photo]");
    const logo = document.querySelector<HTMLImageElement>("[data-hero-logo]");
    const reduced = prefersReducedMotion();
    const hold =
      holdAt == null ? null : Math.max(0, Math.min(99, Math.round(holdAt)));
    const html = document.documentElement;
    if (hold != null) html.style.overflow = "hidden";

    let alive = true;
    let raf = 0;
    let tick = 0;
    let next = () => {};
    let onVisibility = () => {};
    const timers: number[] = [];
    const later = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(() => alive && fn(), ms));
    };
    const abort = new AbortController();
    const items: Item[] = [];
    /** How it works' clips, downloaded here, by their URL (see below). */
    const clipBlobs = new Map<string, string>();
    const item = (weight: number): Item => {
      const it = { weight, done: 0 };
      items.push(it);
      return it;
    };

    // Hide the hero's type until we lift (hero.module.css). Only the loader
    // arms it, so a page without a loader never hides anything.
    hero?.setAttribute("data-armed", "");

    const hideCrank = () => {
      if (crank) crank.style.display = "none";
    };

    // The lift: reveal the hero, fade the cover, then take it out of layout.
    let lifted = false;
    const lift = () => {
      if (lifted || !alive) return;
      lifted = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(tick);
      if (count) count.textContent = "100%";
      // How it works' clips play from what the loader already downloaded
      // (a src on the <video> takes precedence over its <source>s)
      for (const [src, url] of clipBlobs) {
        for (const source of document.querySelectorAll<HTMLSourceElement>(
          `video source[src="${src}"]`,
        )) {
          const video = source.parentElement as HTMLVideoElement | null;
          if (video && !video.getAttribute("src")) video.src = url;
        }
      }
      hero?.setAttribute("data-ready", "");
      (window as Window & { __proovdLoaded?: boolean }).__proovdLoaded = true;
      window.dispatchEvent(new Event(PAGE_LOADED));
      if (reduced) {
        setPhase("gone");
      } else {
        setPhase("leaving");
        later(EXIT_MS, () => setPhase("gone"));
      }
      try {
        crank?.pause();
      } catch {
        /* media element already torn down */
      }
    };

    try {
      // ── 1. The hero photo, streamed so its share moves byte by byte.
      const posture = currentPosture();
      const profile = HERO_PHOTOS[posture];
      const photoItem = item(profile.bytes);
      const show = async (src: string) => {
        if (!photo) return;
        photo.dataset.posture = posture;
        photo.src = src;
        // Decoded before the count may finish, so the hero never paints a
        // half-drawn photo on the frame the cover lifts.
        if (typeof photo.decode === "function") await photo.decode();
      };
      const photoIn = (async () => {
        try {
          let res = await (takeEarlyPhoto() ??
            fetch(profile.src, { signal: abort.signal }));
          // the head script guessed the posture from the same query; a
          // window that changed shape since gets the right file
          if (!res.url.endsWith(profile.src)) {
            res = await fetch(profile.src, { signal: abort.signal });
          }
          if (!res.ok || !res.body) throw new Error(`photo ${res.status}`);
          const total =
            Number(res.headers.get("content-length")) || profile.bytes;
          photoItem.weight = total;
          const reader = res.body.getReader();
          const chunks: Uint8Array[] = [];
          let got = 0;
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            got += value.byteLength;
            photoItem.done = Math.min(0.99, got / total);
          }
          const type = res.headers.get("content-type") || "image/webp";
          await show(
            URL.createObjectURL(new Blob(chunks as BlobPart[], { type })),
          );
        } catch {
          if (!alive) return;
          // Streaming unavailable or failed: let the element fetch it.
          await show(profile.src).catch(() => {});
        }
        photoItem.done = 1;
      })().catch(() => {
        photoItem.done = 1; // a broken photo leaves the wall-tone surface
      });

      // ── 2. The crank clip — the loader's own animation, still an asset.
      // Streamed like the photo (the head script started it), then played
      // from a blob URL — 82 KB, fully in hand before it plays, so it loops
      // without a stall. A phone that refuses to play video (iOS Low Power
      // Mode refuses all of it, muted or not) gets the same loop as an
      // animated image rather than an empty space.
      const crankItem = item(CRANK.bytes);
      let crankIn: Promise<unknown> = Promise.resolve();
      if (
        !reduced &&
        crank &&
        typeof crank.play === "function" &&
        !wantsLessData() &&
        canPlayMp4()
      ) {
        crank.defaultMuted = true;
        crank.muted = true;
        const showStill = () => {
          if (!alive) return;
          hideCrank();
          if (still && !still.getAttribute("src")) {
            still.fetchPriority = "high";
            still.src = CRANK_STILL_SRC;
            still.hidden = false;
          }
        };
        crank.addEventListener("error", showStill, { once: true });
        const start = (src: string) => {
          if (!alive) return;
          crank.src = src;
          crank.preload = "auto";
          crank.load();
          Promise.resolve(crank.play()).catch((e: unknown) => {
            // an AbortError is our own pause (unmount), not a refusal
            if ((e as Error | undefined)?.name !== "AbortError") showStill();
          });
        };
        const fromHead = takeEarlyCrank();
        crankIn = (async () => {
          // the head script (lib/early.ts) usually has it playing already
          if (fromHead && (await fromHead.catch(() => false))) {
            crankItem.done = 1;
            return;
          }
          try {
            const res = await fetch(CRANK.src, {
              signal: abort.signal,
              priority: "high",
            } as RequestInit);
            if (!res.ok || !res.body) throw new Error(`crank ${res.status}`);
            const total =
              Number(res.headers.get("content-length")) || CRANK.bytes;
            crankItem.weight = total;
            const reader = res.body.getReader();
            const chunks: Uint8Array[] = [];
            let got = 0;
            for (;;) {
              const { done, value } = await reader.read();
              if (done) break;
              chunks.push(value);
              got += value.byteLength;
              crankItem.done = Math.min(0.99, got / total);
            }
            start(
              URL.createObjectURL(
                new Blob(chunks as BlobPart[], { type: "video/mp4" }),
              ),
            );
          } catch {
            // streaming unavailable or failed: let the element fetch it
            start(CRANK.src);
          }
          crankItem.done = 1;
        })();
      } else {
        // Not shown at all — it isn't part of this page load.
        hideCrank();
        crankItem.weight = 0;
        crankItem.done = 1;
      }

      // ── 3. Satoshi, in every weight the hero sets.
      const fontItem = item(FONT_BYTES);
      const fonts = document.fonts;
      if (fonts && typeof fonts.load === "function") {
        Promise.all([
          fonts.load("500 1em Satoshi"),
          fonts.load("700 1em Satoshi"),
          fonts.load("900 1em Satoshi"),
        ])
          .then(() => fonts.ready)
          .catch(() => {})
          .then(() => {
            fontItem.done = 1;
          });
      } else {
        fontItem.done = 1;
      }

      // ── 4. The logo.
      const logoItem = item(LOGO_BYTES);
      if (!logo || logo.complete) {
        logoItem.done = 1;
      } else {
        const ok = () => {
          logoItem.done = 1;
        };
        logo.addEventListener("load", ok, { once: true });
        logo.addEventListener("error", ok, { once: true });
      }

      // ── 5. Everything else the document references.
      const docItem = item(DOC_BYTES);
      if (document.readyState === "complete") {
        docItem.done = 1;
      } else {
        window.addEventListener(
          "load",
          () => {
            docItem.done = 1;
          },
          { once: true },
        );
      }

      // ── 6. Everything below the fold.
      const video = document.createElement("video");
      const playable = (type: string) => {
        try {
          return video.canPlayType(type) !== "";
        } catch {
          return false;
        }
      };
      // Save-Data: the clips stream when their card plays, not up front
      const lessData = wantsLessData();
      const below: { src: string; bytes: number; clip?: boolean }[] = [];
      for (const step of STEPS) {
        for (const c of step.clips) {
          // the source the <video> itself will pick: the first it can play
          const s =
            c.sources.find((x) => playable(x.type)) ??
            c.sources[c.sources.length - 1];
          if (!lessData) below.push({ src: s.src, bytes: 170_000, clip: true });
          below.push({ src: c.poster, bytes: 13_000 });
        }
      }
      for (let n = 1; n <= 5; n++) {
        below.push({ src: `/ci/photo-${n}.webp`, bytes: 12_000 });
      }
      below.push(
        { src: "/guides/cabinet.js", bytes: 39_216 },
        { src: "/guides/atlas.webp", bytes: 97_904 },
        { src: "/guides/poster.webp", bytes: 30_724 },
        { src: "/guides/seed.webp", bytes: 22_598 },
        { src: "/pricing/sky.webp", bytes: 10_356 },
        { src: "/assets/calendar.webp", bytes: 41_274 },
        { src: "/assets/faq-help.webp", bytes: 8_840 },
        { src: "/assets/faq-all.webp", bytes: 9_278 },
      );
      // Registered now (so the count's total is right from the start), but
      // fetched only once what is on screen is in — or after FIRST_MS.
      const firstIn = Promise.race([
        Promise.all([crankIn, photoIn]),
        new Promise((r) => window.setTimeout(r, FIRST_MS)),
      ]);
      for (const a of below) {
        const it = item(a.bytes);
        (async () => {
          await firstIn;
          if (!alive) return;
          try {
            const res = await fetch(a.src, {
              signal: abort.signal,
              cache: "force-cache",
            });
            const total = Number(res.headers.get("content-length")) || a.bytes;
            it.weight = total;
            if (!res.ok || !res.body) {
              await res.arrayBuffer().catch(() => {});
              it.done = 1;
              return;
            }
            const reader = res.body.getReader();
            const chunks: Uint8Array[] = [];
            let got = 0;
            for (;;) {
              const { done, value } = await reader.read();
              if (done) break;
              if (a.clip) chunks.push(value);
              got += value.byteLength;
              it.done = Math.min(0.99, got / total);
            }
            // A clip is kept in memory and handed to its <video> as a blob
            // when the cover lifts: an iPhone plays video through its own
            // media stack, which doesn't reuse this download from the HTTP
            // cache — the clips started downloading again after the lift.
            if (a.clip && alive) {
              const type = res.headers.get("content-type") || "video/mp4";
              clipBlobs.set(
                a.src,
                URL.createObjectURL(new Blob(chunks as BlobPart[], { type })),
              );
            }
            it.done = 1;
          } catch {
            it.done = 1; // a failed file never holds the page
          }
        })();
      }
      // the section engines' own code (code-split chunks)
      for (const load of [
        () => import("@/components/customer-intelligence/engine.js"),
        () => import("@/components/faq/engine.js"),
      ]) {
        const it = item(30_000);
        const ok = () => {
          it.done = 1;
        };
        firstIn.then(load).then(ok, ok);
      }

      // ── The count.
      const progress = () => {
        let w = 0;
        let d = 0;
        for (const it of items) {
          w += it.weight;
          d += it.weight * Math.min(1, it.done);
        }
        return w > 0 ? d / w : 1;
      };
      const allIn = () => items.every((it) => it.done >= 1);

      let shown = 0;
      let last = performance.now();
      let best = -1;
      let movedAt = last;
      const step = (now: number) => {
        if (!alive || lifted) return;
        const p = progress();
        if (p > best + 1e-4) {
          best = p;
          movedAt = now;
        } else if (now - movedAt > STALL_MS) {
          for (const it of items) it.done = 1; // stalled — stop waiting
        }
        const target = Math.min(progress() * 100, hold ?? 100);
        shown = reduced
          ? target
          : shown + (target - shown) * (1 - Math.exp(-(now - last) / EASE_MS));
        last = now;
        if (hold != null && shown >= hold - 0.5) {
          if (count) count.textContent = `${hold}%`;
          return; // held: the cover stays up for good
        }
        if (allIn() && shown >= 99.5) {
          if (count) count.textContent = "100%";
          later(reduced ? 0 : HOLD_MS, lift);
          return;
        }
        // floor: it may only read 100% once everything is in
        if (count)
          count.textContent = `${Math.min(hold ?? 99, Math.floor(shown))}%`;
        next();
      };
      // A background tab runs no animation frames, so there the loop falls
      // back to a (throttled) timer: a page opened in a background tab is
      // ready by the time anyone looks at it, instead of starting then.
      next = () => {
        if (document.hidden) {
          tick = window.setTimeout(() => step(performance.now()), 250);
        } else {
          raf = requestAnimationFrame(step);
        }
      };
      // …and a frame already requested when the tab goes to the background
      // would never come back, so re-pick the clock on every switch.
      onVisibility = () => {
        if (lifted || !alive) return;
        cancelAnimationFrame(raf);
        window.clearTimeout(tick);
        next();
      };
      document.addEventListener("visibilitychange", onVisibility);
      next();
    } catch {
      // A broken loader must never leave the page covered.
      lift();
    }

    return () => {
      alive = false;
      abort.abort();
      cancelAnimationFrame(raf);
      window.clearTimeout(tick);
      document.removeEventListener("visibilitychange", onVisibility);
      for (const id of timers) window.clearTimeout(id);
      if (hold != null) html.style.removeProperty("overflow");
      try {
        crank?.pause();
      } catch {
        /* media element already torn down */
      }
      // StrictMode / Fast Refresh remount: the next run re-arms everything.
      if (!lifted) {
        hero?.removeAttribute("data-armed");
      }
    };
  }, [holdAt]);

  return (
    <div
      className={styles.screen}
      data-phase={phase}
      data-loader=""
      aria-hidden="true"
    >
      {/* JS off: the cover would never lift, so it must not exist. The
          stylesheet handles it with @media (scripting: none); this is the
          belt for engines that predate that feature. Raw HTML because a
          <noscript>'s children are parsed as TEXT when scripting is on. */}
      <noscript
        suppressHydrationWarning
        // biome-ignore lint/security/noDangerouslySetInnerHtml: a <noscript>'s content is raw text to the parser; this is the only hydration-safe way to render it. The payload is a hashed CSS-module class name.
        dangerouslySetInnerHTML={{
          __html: `<style>.${styles.screen}{display:none!important}</style>`,
        }}
      />
      <div className={styles.loader}>
        <video
          ref={crankRef}
          className={styles.crank}
          preload="none"
          muted
          playsInline
          loop
          disablePictureInPicture
          tabIndex={-1}
          // the head script (lib/early.ts) may have set its src already
          suppressHydrationWarning
        />
        {/* the same loop as an animated image, only if video is refused */}
        <img
          ref={stillRef}
          className={styles.crank}
          alt=""
          hidden
          suppressHydrationWarning
        />
        <span ref={countRef} className={styles.count} data-loader-count="">
          0%
        </span>
      </div>
    </div>
  );
}
