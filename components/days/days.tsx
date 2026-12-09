"use client";

/**
 * "14 Days" — a light band from the owner's design (2026-12-09, second
 * version): the calendar sticker (from the MVP's creator-invite assets),
 * "14 Days" large on one line, and the line beside it in two lines (under
 * it on phones), all one blue on #F2FDFF.
 *
 * Its entrance, smooth and in reading order (owner: "the days count up in
 * like a number counter"): "14" counts up from 0 while "Days" rises from
 * its baseline; the line beside it rises word by word (a conductor cue);
 * then the sticker comes up into place (a visual, after the words). As the
 * band scrolls away the count drops back; coming back plays it again.
 */

import gsap from "gsap";
import { useEffect, useRef } from "react";
import {
  CUE_IN,
  CUE_OUT,
  type CueInDetail,
  type CueOutDetail,
  riseWords,
  sinkWords,
  splitWords,
} from "@/components/story/story";
import styles from "./days.module.css";

const DAYS = 14;

export function Days() {
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const title = titleRef.current;
    if (!title) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const num = title.querySelector<HTMLElement>("[data-num]");
    const word = title.querySelector<HTMLElement>("[data-word]");
    if (!num || !word) return;
    const words = splitWords(word);
    // hold the number's box at the width of the final figure, so "Days"
    // doesn't move while it counts (re-measured on resize)
    const pinWidth = () => {
      const shown = num.textContent;
      num.style.width = "";
      num.textContent = String(DAYS);
      num.style.width = `${num.getBoundingClientRect().width}px`;
      num.textContent = shown;
    };
    pinWidth();
    const ro = new ResizeObserver(pinWidth);
    ro.observe(title);
    const count = { v: 0 };
    const write = () => {
      num.textContent = String(Math.round(count.v));
    };
    gsap.set(words, { yPercent: 115 });
    gsap.set(num, { opacity: 0, yPercent: 30 });
    count.v = 0;
    write();

    let tl: gsap.core.Timeline | null = null;
    const onIn = (e: Event) => {
      const { from, delay } = (e as CustomEvent<CueInDetail>).detail;
      tl?.kill();
      count.v = 0;
      write();
      tl = gsap
        .timeline({ delay })
        .fromTo(
          num,
          { opacity: 0, yPercent: from === "above" ? -30 : 30 },
          { opacity: 1, yPercent: 0, duration: 0.9, ease: "expo.out" },
          0,
        )
        .to(
          count,
          { v: DAYS, duration: 1.3, ease: "power3.out", onUpdate: write },
          0.05,
        );
      riseWords(tl, words, 0.18, from === "above" ? -115 : 115);
    };
    const onOut = (e: Event) => {
      const { to } = (e as CustomEvent<CueOutDetail>).detail;
      tl?.kill();
      tl = gsap
        .timeline()
        .to(num, {
          opacity: 0,
          yPercent: to === "above" ? -30 : 30,
          duration: 0.35,
          ease: "power3.in",
        })
        .add(sinkWords(words, to === "above" ? -115 : 115), 0)
        .call(() => {
          count.v = 0;
          write();
        });
    };
    title.addEventListener(CUE_IN, onIn);
    title.addEventListener(CUE_OUT, onOut);
    return () => {
      tl?.kill();
      ro.disconnect();
      title.removeEventListener(CUE_IN, onIn);
      title.removeEventListener(CUE_OUT, onOut);
      num.textContent = String(DAYS);
      num.style.width = "";
      gsap.set([num, ...words], { clearProps: "transform,opacity" });
    };
  }, []);

  return (
    <section id="days" className={styles.band} aria-labelledby="days-title">
      <div className={styles.inner}>
        <img
          className={styles.icon}
          src="/assets/calendar.webp"
          alt=""
          width={541}
          height={541}
          data-rise="scale"
          data-rank="2"
          data-after="0.35"
        />
        <h2
          id="days-title"
          ref={titleRef}
          className={styles.title}
          aria-label={`${DAYS} Days`}
          data-cue
        >
          <span className={styles.num} data-num aria-hidden="true">
            {DAYS}
          </span>{" "}
          <span data-word aria-hidden="true">
            Days
          </span>
        </h2>
        <p className={styles.sub} data-words>
          is all it takes for you to make money off of your idea and know people
          want it
        </p>
      </div>
    </section>
  );
}
