"use client";

/**
 * How it works — the owner's section, ported 1:1 from their
 * proovd-how-it-works.html build (React + GSAP Draggable/Inertia there too).
 * Owner, after a scroll-driven try: "make it draggable again and not on
 * scroll" — so it is the original carousel again.
 *
 * A horizontal carousel of four step cards. Each card plays its clip(s);
 * when a card finishes it auto-advances (looping back to the first). The
 * track is a Draggable with inertia and a velocity-aware snap; horizontal
 * wheel / shift-wheel and ←/→ also move it. Playback pauses off screen, in a
 * hidden tab, and via the play/pause button. The card in front scales its
 * panel up from 0.92 and fades its content in, continuously with the drag.
 *
 * Its arrival (components/story, "chapter:in"): the cards slide in from the
 * right one after another — the row comes to you — and the front card's
 * words rise; every card that takes the front afterwards raises its words
 * as it lands, so the eye always has the new line to read. Its exit: the
 * row slips away to the left.
 */

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { Fragment, useEffect, useRef, useState } from "react";
import { CHAPTER_IN, CHAPTER_OUT, riseWords } from "@/components/story/story";
import { ClipStack, type ClipStackHandle } from "./clip-stack";
import { STEPS, type Step } from "./data";
import { Pills, type PillsHandle } from "./pills";
import "./how-it-works.css";

gsap.registerPlugin(Draggable, InertiaPlugin, useGSAP);

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const smoothRange = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** A resting card's panel is scaled to this height; the front card's is 1. */
const REST_SCALE = 0.92;
/** px/s past which a release throws to the next card in that direction. */
const THROW_VELOCITY = 240;

const lines = (body: string | string[]) =>
  (Array.isArray(body) ? body : [body]).map((line, k) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: copy lines are static
    <Fragment key={k}>
      {k > 0 && (
        <>
          <br className="hiw-br" />{" "}
        </>
      )}
      {line}
    </Fragment>
  ));

type Api = {
  goTo?: (index: number) => void;
  setPlaying?: (playing: boolean) => void;
  onCardFinished?: (index: number) => void;
};

export function HowItWorks({
  steps = STEPS,
  title = "How it works",
  autoplay = true,
  videoFormat = "auto",
  id = "how-it-works",
  className = "",
}: {
  steps?: Step[];
  title?: string;
  autoplay?: boolean;
  videoFormat?: string;
  id?: string;
  className?: string;
}) {
  const count = steps.length;
  const sectionRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const bgs = useRef<(HTMLDivElement | null)[]>([]);
  const contents = useRef<(HTMLDivElement | null)[]>([]);
  const stacks = useRef<(ClipStackHandle | null)[]>([]);
  const pills = useRef<PillsHandle>(null);
  const api = useRef<Api>({});
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (!section || !viewport || !track) return;
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const chapter = section.closest<HTMLElement>("[data-chapter]");
      const cards = [...track.children] as HTMLElement[];
      let arrived = !chapter || reduced;
      const s = {
        index: 0,
        step: 1,
        gap: 0,
        min: 0,
        lastX: Number.NaN,
        dragging: false,
        motionTarget: null as number | null,
        throwTarget: null as number | null,
        pendingAdvance: false,
        playing: true,
        inView: true,
        autoAdvance: autoplay && !reduced,
        wheel: null as null | {
          raw: number;
          target: number;
          startIndex: number;
          timer: number;
        },
        hold: null as gsap.core.Tween | null,
      };
      const dpr = () => window.devicePixelRatio || 1;
      const xFor = (k: number) => -Math.round(k * s.step * dpr()) / dpr();
      const x = () => gsap.getProperty(track, "x") as number;
      const posOf = (px: number) => -px / s.step;
      const nearest = () => clamp(Math.round(posOf(x())), 0, count - 1);

      const measure = () => {
        const cardW =
          Number.parseFloat(getComputedStyle(track.children[0]).width) || 0;
        s.gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
        s.step = cardW + s.gap;
        s.min = xFor(count - 1);
        const left =
          Math.round(((viewport.clientWidth - cardW) / 2) * dpr()) / dpr();
        track.style.left = `${left}px`;
      };

      const paint = (force: boolean) => {
        const px = x();
        if (!force && px === s.lastX) return;
        s.lastX = px;
        const pos = posOf(px);
        for (let k = 0; k < count; k++) {
          const near = 1 - Math.min(1, Math.abs(pos - k));
          const bg = bgs.current[k];
          const content = contents.current[k];
          if (bg) {
            bg.style.transform = `scale3d(1,${REST_SCALE + (1 - REST_SCALE) * near},1)`;
          }
          if (content)
            content.style.opacity = String(smoothRange(0.35, 1, near));
        }
        pills.current?.render(pos);
      };
      const tick = () => paint(false);

      const canPlay = () => s.playing && s.inView && !document.hidden;
      const killHold = () => {
        s.hold?.kill();
        s.hold = null;
      };
      const syncPlayback = () => {
        stacks.current[s.index]?.setPlaying(canPlay());
        if (s.hold) {
          if (canPlay()) s.hold.resume();
          else s.hold.pause();
        }
      };
      const activateCard = (k: number) => {
        killHold();
        stacks.current.forEach((stack, n) => {
          if (!stack) return;
          if (n !== k) stack.deactivate();
          stack.setPreload(Math.abs(n - k) <= 1 ? "auto" : "metadata");
        });
        stacks.current[k]?.activate(canPlay());
      };
      // the card that just took the front raises its words as it lands
      const riseCard = (k: number) => {
        if (!arrived || reduced) return;
        const words = cards[k]?.querySelectorAll<HTMLElement>(".rwi");
        if (words?.length) riseWords(gsap.timeline(), [...words]);
      };
      const arrivedAt = (k: number) => {
        s.motionTarget = null;
        if (k === s.index) {
          if (s.pendingAdvance) {
            s.pendingAdvance = false;
            advance();
          } else syncPlayback();
        } else {
          s.index = k;
          s.pendingAdvance = false;
          setActive(k);
          activateCard(k);
          riseCard(k);
        }
      };
      const stopMotion = () => {
        gsap.killTweensOf(track, "x");
        s.motionTarget = null;
      };
      const goTo = (
        target: number,
        how: "click" | "auto" | "wheel" = "click",
      ) => {
        const k = clamp(target, 0, count - 1);
        killHold();
        if (s.wheel) endWheel(true);
        stopMotion();
        const dist = Math.abs(posOf(x()) - k);
        if (dist < 5e-4) {
          gsap.set(track, { x: xFor(k) });
          arrivedAt(k);
          return;
        }
        s.motionTarget = k;
        let duration: number;
        let ease: string;
        if (how === "auto") {
          duration = dist > 1.5 ? 1.5 : 1.15;
          ease = "power3.inOut";
        } else if (how === "wheel") {
          duration = clamp(0.3 + 0.4 * dist, 0.4, 0.75);
          ease = "power3.out";
        } else {
          duration = clamp(0.85 + 0.16 * (dist - 1), 0.6, 1.5);
          ease = "expo.out";
        }
        if (reduced) duration = 0.3;
        gsap.to(track, {
          x: xFor(k),
          duration,
          ease,
          overwrite: true,
          onComplete: () => arrivedAt(k),
        });
      };
      const advance = () => goTo((s.index + 1) % count, "auto");
      const cardFinished = (k: number) => {
        if (k !== s.index) return;
        const hold = steps[k]?.holdAfter ?? 0;
        if (hold > 0) {
          killHold();
          s.hold = gsap.delayedCall(hold, () => {
            s.hold = null;
            moveOn(k);
          });
          if (!canPlay()) s.hold.pause();
        } else moveOn(k);
      };
      const moveOn = (k: number) => {
        if (k !== s.index) return;
        if (s.autoAdvance) {
          if (s.dragging || s.motionTarget !== null || s.wheel) {
            s.pendingAdvance = true;
          } else advance();
        } else stacks.current[k]?.activate(canPlay());
      };

      measure();
      gsap.set(track, { x: xFor(0) });

      const drag = Draggable.create(track, {
        type: "x",
        trigger: viewport,
        inertia: true,
        bounds: { minX: s.min, maxX: 0 },
        edgeResistance: 0.8,
        overshootTolerance: 0,
        minDuration: 0.35,
        maxDuration: 0.95,
        minimumMovement: 5,
        allowContextMenu: true,
        zIndexBoost: false,
        cursor: "grab",
        activeCursor: "grabbing",
        snap: {
          x: () => {
            const v = InertiaPlugin.getVelocity(track, "x") || 0;
            const pos = posOf(drag.x);
            let k: number;
            if (v < -THROW_VELOCITY) k = Math.ceil(pos - 0.02);
            else if (v > THROW_VELOCITY) k = Math.floor(pos + 0.02);
            else k = Math.round(pos);
            k = clamp(k, 0, count - 1);
            s.throwTarget = k;
            s.motionTarget = k;
            return xFor(k);
          },
        },
        onPress() {
          if (s.wheel) endWheel(true);
          stopMotion();
          s.dragging = true;
        },
        onRelease() {
          s.dragging = false;
          requestAnimationFrame(() => {
            if (
              drag.isThrowing ||
              s.motionTarget !== null ||
              s.dragging ||
              s.wheel
            ) {
              return;
            }
            const k = nearest();
            if (Math.abs(x() - xFor(k)) > 0.5) goTo(k, "click");
            else arrivedAt(k);
          });
        },
        onThrowComplete() {
          const k = s.throwTarget ?? nearest();
          s.throwTarget = null;
          arrivedAt(k);
        },
        onClick(e: PointerEvent | TouchEvent) {
          const p = "changedTouches" in e ? e.changedTouches[0] : e;
          const r = track.getBoundingClientRect();
          const zoom = r.width / (track.offsetWidth || r.width) || 1;
          const k = Math.floor(
            ((p.clientX - r.left) / zoom + s.gap / 2) / s.step,
          );
          if (k >= 0 && k < count && k !== nearest()) goTo(k, "click");
        },
      })[0];

      // Rubber band past either end while wheeling.
      const rubber = (v: number) => {
        const give = s.step * 0.16;
        if (v > 0) return give * (1 - Math.exp(-v / give));
        if (v < s.min)
          return s.min - give * (1 - Math.exp(-(s.min - v) / give));
        return v;
      };
      function endWheel(cancel: boolean) {
        const w = s.wheel;
        if (!w) return;
        clearTimeout(w.timer);
        s.wheel = null;
        if (cancel) return;
        const pos = posOf(w.target);
        const moved = pos - w.startIndex;
        let k = w.startIndex;
        if (moved > 0.12) k = Math.max(w.startIndex + 1, Math.round(pos));
        else if (moved < -0.12) k = Math.min(w.startIndex - 1, Math.round(pos));
        goTo(clamp(k, 0, count - 1), "wheel");
      }
      const onWheel = (e: WheelEvent) => {
        const ax = Math.abs(e.deltaX);
        const ay = Math.abs(e.deltaY);
        let d: number;
        if (ax > ay * 1.1 && ax > 0.5) d = e.deltaX;
        else if (e.shiftKey && ay > 0) d = e.deltaY;
        else return; // vertical scrolling belongs to the page
        e.preventDefault();
        if (s.dragging) return;
        if (e.deltaMode === 1) d *= 16;
        else if (e.deltaMode === 2) d *= viewport.clientWidth;
        if (!s.wheel) {
          stopMotion();
          const px = x();
          s.wheel = {
            raw: px,
            target: px,
            startIndex: clamp(Math.round(posOf(px)), 0, count - 1),
            timer: 0,
          };
        }
        const w = s.wheel;
        w.raw = clamp(w.raw - d, s.min - s.step, s.step);
        w.target = rubber(w.raw);
        gsap.to(track, {
          x: w.target,
          duration: 0.5,
          ease: "power3.out",
          overwrite: true,
        });
        clearTimeout(w.timer);
        w.timer = window.setTimeout(() => endWheel(false), 150);
      };
      viewport.addEventListener("wheel", onWheel, { passive: false });

      const onKey = (e: KeyboardEvent) => {
        if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
        const from = s.motionTarget ?? s.index;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          goTo(from + 1, "click");
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          goTo(from - 1, "click");
        }
      };
      section.addEventListener("keydown", onKey);

      const ro = new ResizeObserver(() => {
        const k = s.motionTarget ?? s.index;
        measure();
        drag.applyBounds({ minX: s.min, maxX: 0 });
        if (!s.dragging) {
          if (s.wheel) endWheel(true);
          stopMotion();
          gsap.set(track, { x: xFor(k) });
          if (k !== s.index) arrivedAt(k);
        }
        pills.current?.measure();
        paint(true);
      });
      ro.observe(viewport);

      const onFonts = () => {
        pills.current?.measure();
        paint(true);
      };
      document.fonts?.ready.then(onFonts);
      document.fonts?.addEventListener?.("loadingdone", onFonts);

      const io = new IntersectionObserver(
        ([entry]) => {
          s.inView = entry.isIntersecting;
          syncPlayback();
        },
        { threshold: 0.15 },
      );
      io.observe(section);
      const onVisibility = () => syncPlayback();
      document.addEventListener("visibilitychange", onVisibility);

      // Arrival and exit (components/story). The row comes in from the
      // right, card after card, fast enough to read as one gesture; it
      // leaves to the left, faster still — the eye has already moved on.
      if (!arrived) gsap.set(cards, { x: 140, opacity: 0 });
      const onIn = () => {
        arrived = true;
        gsap.fromTo(
          cards,
          { x: 140, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.95,
            ease: "expo.out",
            stagger: 0.07,
            overwrite: true,
          },
        );
      };
      const onOut = () => {
        arrived = false;
        gsap.to(cards, {
          x: -90,
          opacity: 0,
          duration: 0.38,
          ease: "power3.in",
          stagger: 0.03,
          overwrite: true,
        });
      };
      chapter?.addEventListener(CHAPTER_IN, onIn);
      chapter?.addEventListener(CHAPTER_OUT, onOut);

      api.current = {
        goTo: (k) => goTo(k, "click"),
        setPlaying: (p) => {
          s.playing = p;
          syncPlayback();
        },
        onCardFinished: cardFinished,
      };
      gsap.ticker.add(tick);
      pills.current?.measure();
      paint(true);
      activateCard(0);

      return () => {
        chapter?.removeEventListener(CHAPTER_IN, onIn);
        chapter?.removeEventListener(CHAPTER_OUT, onOut);
        gsap.ticker.remove(tick);
        viewport.removeEventListener("wheel", onWheel);
        section.removeEventListener("keydown", onKey);
        document.removeEventListener("visibilitychange", onVisibility);
        document.fonts?.removeEventListener?.("loadingdone", onFonts);
        ro.disconnect();
        io.disconnect();
        if (s.wheel) clearTimeout(s.wheel.timer);
        killHold();
        drag.kill();
        for (const stack of stacks.current) stack?.deactivate();
        api.current = {};
      };
    },
    { scope: sectionRef, dependencies: [count, autoplay] },
  );

  useEffect(() => {
    api.current.setPlaying?.(playing);
  }, [playing]);

  return (
    <section
      ref={sectionRef}
      id={id}
      className={`hiw ${className}`.trim()}
      aria-roledescription="carousel"
      aria-label={title}
    >
      <h2 className="hiw__title">{title}</h2>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset's UA box fights the absolutely positioned track */}
      <div
        ref={viewportRef}
        className="hiw__viewport"
        data-anchor
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the carousel viewport takes ←/→ — it must be focusable
        tabIndex={0}
        role="group"
        aria-label={`${title}: drag, swipe or use the arrow keys`}
      >
        <div ref={trackRef} className="hiw__track">
          {steps.map((step, k) => (
            <article
              className="hiw-card"
              key={step.id}
              aria-roledescription="slide"
              aria-label={`${k + 1} of ${count}`}
              aria-hidden={k !== active || undefined}
            >
              <div
                className="hiw-card__bg"
                ref={(el) => {
                  bgs.current[k] = el;
                }}
              />
              <div
                className="hiw-card__content"
                ref={(el) => {
                  contents.current[k] = el;
                }}
              >
                <div className="hiw-card__space hiw-card__space--top" />
                <ClipStack
                  ref={(h) => {
                    stacks.current[k] = h;
                  }}
                  clips={step.clips}
                  initialPreload={k <= 1 ? "auto" : "metadata"}
                  videoFormat={videoFormat}
                  voice={step.voice}
                  onFinished={() => api.current.onCardFinished?.(k)}
                />
                <div className="hiw-card__text">
                  <h3 className="hiw-card__heading" data-words>
                    {step.title}
                  </h3>
                  <p className="hiw-card__body" data-words data-delay="0.2">
                    {lines(step.body)}
                  </p>
                </div>
                <div className="hiw-card__space hiw-card__space--bottom" />
              </div>
            </article>
          ))}
        </div>
      </div>
      <Pills
        ref={pills}
        steps={steps}
        active={active}
        playing={playing}
        onSelect={(k) => api.current.goTo?.(k)}
        onTogglePlay={() => setPlaying((p) => !p)}
        title={title}
      />
    </section>
  );
}
