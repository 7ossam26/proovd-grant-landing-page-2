"use client";

/**
 * The statement after the hero — "Get your first users without upfront
 * marketing spend." on deep green, from the owner's banner.
 *
 * Its entrance, in the order the owner described it: as the hero scrolls
 * up, the green band drops down from behind it (the hero's chapter sits
 * above this one, so the band waits tucked under the hero's bottom edge);
 * as it lands, the headline plays its digital letter reveal, in greens
 * only (owner: "only with green") — the words arrive one by one, every
 * letter stepping through a solid mint block, a mid-green block with the
 * letter knocked out pale, a deep-green block with the letter in mint, and
 * landing as plain mint text while its word drops into place; then the line
 * underneath rises word by word. All on its own clock (owner: nothing
 * animates *with* the scroll).
 *
 * As it scrolls away the reveal runs backwards, fast, and the line drops
 * out; back toward the hero, the band slides back up under it, ready to
 * drop again. It is a cue (components/story): the section is the slot the
 * band drops into, and is what gets watched.
 *
 * Without JavaScript or with reduced motion the band and text simply show.
 */

import gsap from "gsap";
import { Fragment, useEffect, useRef } from "react";
import {
  CUE_IN,
  CUE_OUT,
  type CueInDetail,
  type CueOutDetail,
  riseWords,
  sinkWords,
  splitWords,
} from "@/components/story/story";
import styles from "./statement.module.css";

const HEAD = "Get your first users without upfront marketing spend.";
const SUB =
  "Proovd matches you with trusted creators across socials, podcasts, newsletters, blogs, and campuses. They earn commission only on preorders they bring.";

/* The reveal's clock, in word-beats. Owner: quick — the headline lands in
   ~0.65s (a word every 65ms), while each digital step still holds for ~2
   frames so the blocks read. */
const WORD_GAP = 1; // a new word every beat
const LETTER_GAP = 0.28; // letters of a word start this far apart
const STEP = 0.55; // each digital step lasts this long
const STEPS = 3; // solid → knocked out → mint on deep → plain text
const DROP = 3; // the word's fall
/** Seconds per word-beat when it plays in, and for the whole exit. */
const BEAT = 0.065;
const EXIT = 0.3;
/** The band's drop from behind the hero; the reveal starts as it lands. */
const DROP_S = 0.8;
const REVEAL_AT = 0.32;
/** Phones play it all faster (owner, 2026-12-09: "animate in faster on
 *  phone") — the drop, the reveal and the line under it. */
const PHONE_PACE = 0.6;

const words = HEAD.split(" ");

export function Statement() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const band = root.querySelector<HTMLElement>("[data-band]");
    const sub = root.querySelector<HTMLElement>("[data-sub]");
    if (!band || !sub) return;
    const subWords = splitWords(sub);

    const wordEls = [...root.querySelectorAll<HTMLElement>("[data-word]")];
    const letters = wordEls.map((w) => [
      ...w.querySelectorAll<HTMLElement>("[data-ch]"),
    ]);
    const starts = wordEls.map((_, i) => i * WORD_GAP);
    const total =
      starts[starts.length - 1] +
      (letters[letters.length - 1].length - 1) * LETTER_GAP +
      STEP * STEPS;

    // Cache what was last written so a frame only touches what changed.
    const shown = letters.map((ls) => ls.map(() => -1));
    const drops = wordEls.map(() => -1);

    const render = (p: number) => {
      const t = p * total;
      wordEls.forEach((word, w) => {
        const u = Math.min(1, Math.max(0, (t - starts[w]) / DROP));
        const d = Math.round(u * 1000);
        if (d !== drops[w]) {
          drops[w] = d;
          const fall = (1 - u) ** 3;
          word.style.transform =
            u >= 1 ? "" : `translate3d(0, ${(-0.42 * fall).toFixed(4)}em, 0)`;
          word.style.opacity = u > 0 ? "1" : "0";
        }
        letters[w].forEach((ch, j) => {
          const local = t - starts[w] - j * LETTER_GAP;
          const s =
            local < 0
              ? 0
              : Math.min(STEPS + 1, Math.floor(local / STEP + 1e-6) + 1);
          if (s !== shown[w][j]) {
            shown[w][j] = s;
            ch.dataset.s = String(s);
          }
        });
      });
    };

    root.setAttribute("data-armed", "");
    const state = { p: 0 };
    render(0);
    // waiting: tucked up under the hero, text not there yet
    gsap.set(band, { yPercent: -100 });
    gsap.set(subWords, { yPercent: 115 });

    const phone = window.matchMedia("(max-width: 760px)");
    let tl: gsap.core.Timeline | null = null;
    const onIn = (e: Event) => {
      const { from, delay } = (e as CustomEvent<CueInDetail>).detail;
      tl?.kill();
      const pace = phone.matches ? PHONE_PACE : 1;
      tl = gsap.timeline({ delay });
      let at = 0;
      if ((gsap.getProperty(band, "yPercent") as number) < -0.5) {
        tl.fromTo(
          band,
          { yPercent: gsap.getProperty(band, "yPercent") as number },
          { yPercent: 0, duration: DROP_S * pace, ease: "expo.out" },
          0,
        );
        at = REVEAL_AT * pace;
      }
      const reveal = (1 - state.p) * total * BEAT * pace;
      tl.to(
        state,
        {
          p: 1,
          duration: reveal,
          ease: "none",
          onUpdate: () => render(state.p),
        },
        at,
      );
      // the line under it rises as the headline lands
      riseWords(tl, subWords, at + reveal * 0.6, from === "above" ? -115 : 115);
    };
    const onOut = (e: Event) => {
      const { to } = (e as CustomEvent<CueOutDetail>).detail;
      tl?.kill();
      tl = gsap.timeline();
      tl.to(
        state,
        {
          p: 0,
          duration: EXIT * state.p,
          ease: "none",
          onUpdate: () => render(state.p),
        },
        0,
      );
      tl.add(sinkWords(subWords, to === "above" ? -115 : 115), 0);
      // back toward the hero: the band slides up under it again
      if (to === "below") {
        tl.to(
          band,
          { yPercent: -100, duration: 0.5, ease: "power3.inOut" },
          0.05,
        );
      }
    };
    root.addEventListener(CUE_IN, onIn);
    root.addEventListener(CUE_OUT, onOut);

    return () => {
      tl?.kill();
      root.removeEventListener(CUE_IN, onIn);
      root.removeEventListener(CUE_OUT, onOut);
      root.removeAttribute("data-armed");
      gsap.set([band, ...subWords], { clearProps: "transform" });
      for (const w of wordEls) {
        w.style.removeProperty("transform");
        w.style.removeProperty("opacity");
      }
      for (const ls of letters) for (const ch of ls) delete ch.dataset.s;
    };
  }, []);

  return (
    <section
      ref={rootRef}
      id="statement"
      className={styles.statement}
      aria-labelledby="statement-title"
      data-cue
      data-line="0.97"
    >
      <div className={styles.band} data-band>
        <div className={styles.inner}>
          <h2 id="statement-title" className={styles.title} aria-label={HEAD}>
            {words.map((word, w) => (
              <Fragment key={word}>
                {w > 0 && " "}
                <span className={styles.word} data-word aria-hidden="true">
                  {[...word].map((ch, j) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: letters of a fixed word
                    <span key={j} className={styles.ch} data-ch>
                      {ch}
                    </span>
                  ))}
                </span>
              </Fragment>
            ))}
          </h2>
          <p className={styles.sub} data-sub>
            {SUB}
          </p>
        </div>
      </div>
    </section>
  );
}
