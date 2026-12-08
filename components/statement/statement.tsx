"use client";

/**
 * The statement after the hero — "Get your first users without upfront
 * marketing spend." on deep green, from the owner's banner.
 *
 * Digital letter reveal, in greens only (owner: "only with green"): when
 * the section arrives, the words arrive one by one; every letter steps
 * through a short digital sequence — a solid mint block, a mid-green block
 * with the letter knocked out pale, a deep-green block with the letter in
 * mint — and lands as plain mint text, while its word drops into place.
 * It plays on its own clock (owner: nothing animates on scroll); the line
 * underneath then rises word by word (components/story, data-words). When
 * the next section arrives the reveal runs backwards, fast — the words
 * break back into blocks and go.
 *
 * Without JavaScript or with reduced motion the text simply shows.
 */

import gsap from "gsap";
import { Fragment, useEffect, useRef } from "react";
import { CHAPTER_IN, CHAPTER_OUT } from "@/components/story/story";
import styles from "./statement.module.css";

const HEAD = "Get your first users without upfront marketing spend.";
const SUB =
  "Proovd matches you with trusted creators across socials, podcasts, newsletters, blogs, and campuses. They earn commission only on preorders they bring.";

/* The reveal's clock, in word-beats. Owner: the first cut was "way too
   slow" — the headline now lands in under a second (a word every 0.1s),
   while each digital step still holds for ~2–3 frames so the blocks read. */
const WORD_GAP = 1; // a new word every beat
const LETTER_GAP = 0.25; // letters of a word start this far apart
const STEP = 0.4; // each digital step lasts this long
const STEPS = 3; // solid → knocked out → mint on deep → plain text
const DROP = 2.5; // the word's fall
/** Seconds per word-beat when it plays in, and for the whole exit. */
const BEAT = 0.1;
const EXIT = 0.35;

const words = HEAD.split(" ");

export function Statement() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const chapter = root.closest<HTMLElement>("[data-chapter]") ?? root;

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
    let tween: gsap.core.Tween | null = null;
    const play = (to: number, duration: number) => {
      tween?.kill();
      tween = gsap.to(state, {
        p: to,
        duration,
        ease: "none",
        onUpdate: () => render(state.p),
      });
    };
    const onIn = () => play(1, (1 - state.p) * total * BEAT);
    const onOut = () => play(0, EXIT * state.p);
    chapter.addEventListener(CHAPTER_IN, onIn);
    chapter.addEventListener(CHAPTER_OUT, onOut);

    return () => {
      tween?.kill();
      chapter.removeEventListener(CHAPTER_IN, onIn);
      chapter.removeEventListener(CHAPTER_OUT, onOut);
      root.removeAttribute("data-armed");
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
    >
      <div className={styles.inner}>
        <h2
          id="statement-title"
          className={styles.title}
          aria-label={HEAD}
          data-anchor
        >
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
        {/* rises as the headline lands — the eye drops to it next */}
        <p className={styles.sub} data-words data-delay="0.6">
          {SUB}
        </p>
      </div>
    </section>
  );
}
