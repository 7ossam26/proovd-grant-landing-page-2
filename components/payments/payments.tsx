"use client";

/**
 * How payments work — the owner's "How payments work - in motion.html"
 * (2026-12-09), ported 1:1: a night-green section with the header (the
 * headline left, its sentence right on laptops) and three beats, each beat's
 * words beside the real piece of Proovd it is about:
 *   1 · Set a goal — Money Raised's blue Progress card, its 62 bars lighting
 *       up to the goal, 100% and 300 buyers counting up;
 *   2 · Buyers reserve for $3 — the plans step's three cards (Pro alone on
 *       phones); the pick moves from Starter to Pro and its "$3 Preorder" is
 *       pressed;
 *   3 · Launch and get paid — the homepage's chart panel: what was made each
 *       of the first four days, bars rising one after another, $938 counting.
 * Laptops: point at a plan to pick it; point at a day (or tap it) to bring
 * it forward.
 *
 * Its motion is the original's, timed by this page's conductor
 * (components/story) instead of its own ScrollTriggers: the header and fine
 * print are [data-rise] cues; each beat's words and its piece are separate
 * cues (the piece a visual, rank 2), so the words come first and, on a phone
 * where the piece sits under them, the piece plays when it is itself on
 * screen. As each scrolls away it fades out, and plays again on return.
 * The original's own GSAP/ScrollTrigger copies and its inlined Satoshi are
 * not ported — the page has both.
 */

import gsap from "gsap";
import { useEffect, useRef } from "react";
import {
  CUE_IN,
  CUE_OUT,
  type CueInDetail,
  type CueOutDetail,
} from "@/components/story/story";
import "./payments.css";

const BARS = 62;
const GOAL_BARS = 62;
/** Where the goal card waits below its line. It is set ahead of time, so the
 * conductor measures the card where it starts: posed only at arrival, its
 * top would drop back over the line and flip it straight back out. */
const GOAL_BELOW = { autoAlpha: 0, y: 70, scale: 0.965 };
const PLANS = [
  { name: "Starter", price: 5, feats: ["30 videos a month", "Auto captions"] },
  {
    name: "Pro",
    price: 12,
    intro: "Everything in Starter, plus:",
    feats: ["Unlimited videos", "Your brand kit"],
  },
  {
    name: "Team",
    price: 29,
    intro: "Everything in Pro, plus:",
    feats: ["5 seats", "A shared library"],
  },
];
const DAYS = ["Launch", "Day 2", "Day 3", "Day 4"];
const MADE = [218, 192, 243, 285];
const TOP = 300;
const STEP = 50;

const money = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

/** Proovd's own check mark (components/CheckMark.tsx in the app). */
function Check() {
  return (
    <svg className="chk" viewBox="0 0 190 160" aria-hidden="true">
      <path
        className="edge"
        fillRule="evenodd"
        d="M155.493 0L189.528 34.035L64.034 159.69L0 93.8679L27.5931 68.4195L64.034 102.159L155.493 0ZM155.493 22.5825L64.034 114.203L29.999 80.5711L18.6271 91.5397L64.034 136.866L166.865 34.035L155.493 22.5825Z"
      />
      <path
        className="in"
        d="M155.493 22.5825L64.034 114.203L29.999 80.5711L18.6271 91.5397L64.034 136.866L166.865 34.035L155.493 22.5825Z"
      />
    </svg>
  );
}

const cp = (vars: Record<string, number>) =>
  Object.fromEntries(
    Object.entries(vars).map(([k, v]) => [`--${k}`, v]),
  ) as React.CSSProperties;

export function Payments() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const $ = <T extends Element = HTMLElement>(
      sel: string,
      el: ParentNode = root,
    ) => el.querySelector<T & HTMLElement>(sel) as (T & HTMLElement) | null;
    const $$ = (sel: string, el: ParentNode = root) => [
      ...el.querySelectorAll<HTMLElement>(sel),
    ];
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const finePointer = window.matchMedia(
      "(hover: hover) and (min-width: 900px)",
    );
    const offs: (() => void)[] = [];
    const on = <K extends keyof HTMLElementEventMap>(
      el: HTMLElement,
      type: K | string,
      fn: (e: Event) => void,
    ) => {
      el.addEventListener(type, fn);
      offs.push(() => el.removeEventListener(type, fn));
    };

    // ── 2 · Plans: point at one to pick it (laptops); a click picks and
    // presses its button.
    const plans = $$(".plan");
    const pick = (i: number) =>
      plans.forEach((p, k) => {
        p.classList.toggle("on", k === i);
      });
    const press = (plan: HTMLElement) => {
      if (reduced) return;
      gsap.fromTo(
        $(".buy", plan),
        { scale: 1 },
        {
          scale: 0.955,
          duration: 0.13,
          yoyo: true,
          repeat: 1,
          ease: "power1.inOut",
          overwrite: "auto",
        },
      );
      gsap.fromTo(
        $(".ripple", plan),
        { scale: 0, opacity: 0.7 },
        {
          scale: 6,
          opacity: 0,
          duration: 0.75,
          ease: "power2.out",
          overwrite: "auto",
        },
      );
    };
    plans.forEach((p, i) => {
      on(p, "pointerenter", (e) => {
        if ((e as PointerEvent).pointerType === "mouse" && finePointer.matches)
          pick(i);
      });
      on(p, "click", () => {
        pick(i);
        press(p);
      });
    });
    const plansBox = $(".plans");
    if (plansBox)
      on(plansBox, "pointerleave", (e) => {
        if ((e as PointerEvent).pointerType === "mouse") pick(1);
      });

    // ── 3 · The chart: four days, laid out from the plot's real size.
    const plot = $(".plot");
    const chart = { hot: -1, ready: true };
    let ro: ResizeObserver | null = null;
    if (plot) {
      const narrow = () => plot.clientWidth < 420;
      const left = () => (narrow() ? 0 : 46);
      const hot = (i: number) => {
        chart.hot = i;
        plot.classList.toggle("has-hot", i >= 0);
        for (const n of $$(".bar, .val", plot)) {
          n.classList.toggle("hot", Number(n.dataset.i) === i);
        }
      };
      const draw = () => {
        const W = plot.clientWidth;
        const H = plot.clientHeight;
        const L = left();
        const slot = (W - L - 4) / MADE.length;
        const bw = slot * 0.72;
        const q = bw / 90;
        const y = (v: number) => (v / TOP) * (H - 4);
        const mid = (i: number) => L + 4 + slot * (i + 0.5);
        const yaxis = $(".yaxis", plot);
        const base = $(".base", plot);
        if (yaxis)
          Object.assign(yaxis.style, {
            left: `${L}px`,
            display: narrow() ? "none" : "",
          });
        if (base) Object.assign(base.style, { left: `${L}px`, right: "0px" });
        const bars = $(".bars", plot);
        const labels = $(".labels", plot);
        if (bars) {
          bars.innerHTML = MADE.map(
            (v, i) =>
              `<span class="bar" data-i="${i}" style="left:${mid(i) - bw / 2}px;width:${bw}px;height:${y(v)}px;--h:${y(v)}px;--q:${q}"><i></i></span>`,
          ).join("");
        }
        if (labels) {
          labels.innerHTML =
            (narrow()
              ? []
              : Array.from({ length: TOP / STEP + 1 }, (_, k) => k)
            )
              .map(
                (k) =>
                  `<p class="tick" style="left:${L - 10}px;top:${H - y(k * STEP)}px">$${k * STEP}</p>`,
              )
              .join("") +
            MADE.map(
              (v, i) =>
                `<p class="val" data-i="${i}" style="left:${mid(i)}px;top:${H - y(v) - 8}px">${money(v)}</p>`,
            ).join("") +
            DAYS.map(
              (d, i) => `<p class="date" style="left:${mid(i)}px">${d}</p>`,
            ).join("");
        }
        hot(chart.hot);
      };
      const dayAt = (clientX: number) => {
        const r = plot.getBoundingClientRect();
        const L = left();
        const slot = (plot.clientWidth - L - 4) / MADE.length;
        return Math.max(
          0,
          Math.min(
            MADE.length - 1,
            Math.floor((clientX - r.left - L - 4) / slot),
          ),
        );
      };
      on(plot, "pointermove", (e) => {
        const p = e as PointerEvent;
        if (chart.ready && p.pointerType === "mouse") hot(dayAt(p.clientX));
      });
      on(plot, "pointerdown", (e) => {
        const p = e as PointerEvent;
        if (chart.ready && p.pointerType !== "mouse") {
          const i = dayAt(p.clientX);
          hot(chart.hot === i ? -1 : i);
        }
      });
      on(plot, "pointerleave", (e) => {
        if ((e as PointerEvent).pointerType === "mouse") hot(-1);
      });
      draw();
      ro = new ResizeObserver(draw);
      ro.observe(plot);
    }

    // ── Motion: each beat's words, and its piece, as cues.
    const anims = new Set<gsap.core.Animation>();
    const keep = <T extends gsap.core.Animation>(a: T) => {
      anims.add(a);
      return a;
    };
    const count = (
      node: HTMLElement | null,
      at: number,
      duration: number,
      ease: string,
      write: (v: number) => string,
    ) => {
      if (!node) return gsap.timeline();
      const to = Number(node.dataset.count);
      const state = { v: 0 };
      node.textContent = write(0);
      return gsap.to(state, {
        v: to,
        duration,
        ease,
        delay: at,
        onUpdate: () => {
          node.textContent = write(state.v);
        },
      });
    };

    // ── 1 · The goal card: the original's own reveal (owner: "I want the
    // og one, this one is lifeless"). The card rises, the panel pops, the
    // figures arrive, the bars spring up, then the light runs along them bar
    // by bar — each one lights and hops — and the last lands with a wobble.
    // The light is a second, lit row of bars over the first, each lit bar
    // fading in (opacity, composited) instead of recolouring 62 bars every
    // frame; each pair moves together. (A clip-path light worked in Chrome,
    // but iPhones left it off: "the dashes don't animate".)
    const pinWidth = (node: HTMLElement | null, final: string) => {
      if (!node) return;
      const shown = node.textContent;
      node.style.minWidth = "";
      node.textContent = final;
      node.style.minWidth = `${node.getBoundingClientRect().width}px`;
      node.textContent = shown;
    };
    const finish = (kind: string | undefined, piece: HTMLElement) => {
      if (kind === "goal") {
        const pct = $(".pct", piece);
        const amt = $(".amt", piece);
        if (pct) pct.textContent = "100%";
        if (amt) amt.textContent = "300";
        gsap.set($$(".prog-panel, .prog-panel .cp, .prog-in > .cp", piece), {
          clearProps: "opacity,visibility,transform",
        });
        gsap.set(piece, { y: 0, scale: 1 });
        gsap.set($$(".prog-bars i", piece), { scaleY: 1, y: 0 });
        gsap.set($$(".prog-lit i", piece), { opacity: 1 });
      } else if (kind === "money") {
        const total = $(".total", piece);
        if (total) total.textContent = money(938);
        gsap.set($$(".stat > *, .bar, .val", piece), {
          clearProps: "opacity,visibility,transform",
        });
        chart.ready = true;
      } else if (kind === "plans") {
        gsap.set(plans, { clearProps: "transform,zIndex" });
        pick(1);
      }
    };
    const playGoal = (tl: gsap.core.Timeline, piece: HTMLElement) => {
      const all = (sel: string) => $$(sel, piece);
      const base = all(".prog-base i");
      const lit = all(".prog-lit i");
      const rows = [base, lit];
      const FILL_AT = 0.72;
      const EACH = 0.016;
      const fillTime = lit.length * EACH + 0.16;
      tl.fromTo(
        piece,
        GOAL_BELOW,
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.8 },
        0,
      )
        .fromTo(
          all(".prog-panel"),
          { autoAlpha: 0, scale: 0.9 },
          {
            autoAlpha: 1,
            scale: 1,
            duration: 0.65,
            ease: "back.out(1.5)",
          },
          0.1,
        )
        .fromTo(
          all(".prog-panel .cp"),
          { autoAlpha: 0, y: 26 },
          { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.08 },
          0.18,
        )
        .fromTo(
          all(".prog-in > .cp:not(.end)"),
          { autoAlpha: 0, y: 22 },
          { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.06 },
          0.3,
        )
        .fromTo(
          all(".prog-in > .cp.end"),
          { autoAlpha: 0, x: 26 },
          { autoAlpha: 1, x: 0, duration: 0.6, stagger: 0.06 },
          0.34,
        )
        .fromTo(
          lit,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.16,
            ease: "power1.out",
            stagger: EACH,
          },
          FILL_AT,
        );
      for (const row of rows) {
        tl.fromTo(
          row,
          { scaleY: 0 },
          {
            scaleY: 1,
            duration: 0.45,
            ease: "back.out(2.4)",
            stagger: 0.006,
          },
          0.36,
        ).fromTo(
          row,
          { y: 0 },
          {
            y: -10,
            duration: 0.11,
            ease: "power2.out",
            yoyo: true,
            repeat: 1,
            stagger: EACH,
          },
          FILL_AT,
        );
      }
      const last = [base[lit.length - 1], lit[lit.length - 1]].filter(Boolean);
      if (last.length) {
        tl.fromTo(
          last,
          { scaleY: 1.16 },
          {
            scaleY: 1,
            duration: 0.7,
            ease: "elastic.out(1, 0.38)",
            immediateRender: false,
          },
          FILL_AT + fillTime - 0.04,
        );
      }
      tl.add(
        count(
          $(".pct", piece),
          0,
          fillTime,
          "power1.out",
          (v) => `${Math.round(v)}%`,
        ),
        FILL_AT,
      ).add(
        count($(".amt", piece), 0, 1, "power3.out", (v) =>
          String(Math.round(v)),
        ),
        0.4,
      );
    };

    // ── 2 · The plans. Laptops (owner: "morph split off the middle one"):
    // Pro comes up alone, and Starter and Team slide out from behind it to
    // either side; then Pro's button is pressed. Phones show Pro alone.
    const wide = window.matchMedia("(min-width: 900px)");
    const playPlans = (tl: gsap.core.Timeline) => {
      pick(1);
      const pro = plans[1];
      if (!pro) return;
      if (!wide.matches) {
        tl.fromTo(
          plans,
          { autoAlpha: 0, y: 32, scale: 0.97 },
          { autoAlpha: 1, y: 0, scale: 1, duration: 0.7 },
          0,
        ).call(() => press(pro), [], 0.75);
        return;
      }
      const mid = (el: HTMLElement) => {
        const r = el.getBoundingClientRect();
        return r.left + r.width / 2;
      };
      const at = mid(pro);
      const sides = [plans[0], plans[2]].filter(Boolean) as HTMLElement[];
      gsap.set(pro, { zIndex: 2, position: "relative" });
      gsap.set(sides, { zIndex: 1, position: "relative" });
      tl.fromTo(
        pro,
        { autoAlpha: 0, y: 30, scale: 0.96 },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.65 },
        0,
      );
      for (const side of sides) {
        tl.fromTo(
          side,
          { autoAlpha: 0, x: at - mid(side), scale: 0.92 },
          {
            autoAlpha: 1,
            x: 0,
            scale: 1,
            duration: 0.9,
            ease: "expo.inOut",
          },
          0.32,
        );
      }
      tl.call(() => press(pro), [], 1.15).call(
        () => gsap.set(plans, { clearProps: "zIndex,position" }),
        [],
        1.3,
      );
    };

    // ── 3 · The chart: the card rises, the days' bars rise one after the
    // other from the base, their figures fade in over them and the total
    // counts up — transforms and opacity only (a figure's own transform
    // places it, so it only fades).
    const playMoney = (tl: gsap.core.Timeline, piece: HTMLElement) => {
      chart.ready = false;
      tl.fromTo(
        piece,
        { autoAlpha: 0, y: 36, scale: 0.97 },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.7 },
        0,
      )
        .fromTo(
          $$(".stat > *", piece),
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.06 },
          0.12,
        )
        .fromTo(
          $$(".bar", piece),
          { scaleY: 0 },
          { scaleY: 1, duration: 0.7, stagger: 0.06 },
          0.24,
        )
        .fromTo(
          $$(".val", piece),
          { autoAlpha: 0 },
          {
            autoAlpha: 1,
            duration: 0.35,
            ease: "power2.out",
            stagger: 0.06,
            clearProps: "opacity,visibility",
          },
          0.5,
        )
        .add(count($(".total", piece), 0, 0.9, "power2.out", money), 0.24)
        .call(
          () => {
            chart.ready = true;
          },
          [],
          0.9,
        );
    };
    pinWidth($(".total"), money(938));
    pinWidth($(".pct"), "100%");

    if (!reduced) {
      for (const row of $$(".row")) {
        const wordsBox = $(".words", row);
        const piece = row.lastElementChild as HTMLElement | null;
        if (!wordsBox || !piece) continue;
        const kind = row.dataset.row;
        const words = [...wordsBox.children] as HTMLElement[];
        gsap.set(words, { autoAlpha: 0 });
        const shown = kind === "plans" ? plans : [piece];
        gsap.set(shown, kind === "goal" ? GOAL_BELOW : { autoAlpha: 0 });
        if (kind === "money") chart.ready = false;

        on(wordsBox, CUE_IN, (e) => {
          const { from, delay } = (e as CustomEvent<CueInDetail>).detail;
          keep(
            gsap.fromTo(
              words,
              { autoAlpha: 0, y: from === "above" ? -30 : 30 },
              {
                autoAlpha: 1,
                y: 0,
                duration: 0.9,
                stagger: 0.09,
                ease: "power3.out",
                delay,
                overwrite: true,
              },
            ),
          );
        });
        on(wordsBox, CUE_OUT, (e) => {
          const { to } = (e as CustomEvent<CueOutDetail>).detail;
          keep(
            gsap.to(words, {
              autoAlpha: 0,
              y: to === "above" ? -24 : 24,
              duration: 0.35,
              ease: "power3.in",
              overwrite: true,
            }),
          );
        });

        let tl: gsap.core.Timeline | null = null;
        on(piece, CUE_IN, (e) => {
          const { from, delay } = (e as CustomEvent<CueInDetail>).detail;
          tl?.kill();
          tl = keep(gsap.timeline({ delay, defaults: { ease: "expo.out" } }));
          // Coming back down to it: just bring it back, finished — replaying
          // the whole sequence on every pass made it flicker while scrolling.
          if (from === "above") {
            finish(kind, piece);
            tl.fromTo(
              shown,
              { autoAlpha: 0 },
              { autoAlpha: 1, duration: 0.45 },
            );
            return;
          }
          if (kind === "goal") playGoal(tl, piece);
          else if (kind === "plans") playPlans(tl);
          else if (kind === "money") playMoney(tl, piece);
        });
        on(piece, CUE_OUT, (e) => {
          const { to } = (e as CustomEvent<CueOutDetail>).detail;
          tl?.kill();
          if (kind === "money") chart.ready = false;
          // opacity only: nothing moves while the visitor is scrolling past
          tl = keep(
            gsap.timeline().to(shown, {
              autoAlpha: 0,
              duration: 0.3,
              ease: "power2.in",
              overwrite: true,
            }),
          );
          // gone back below: wait where the next entrance starts (further
          // down — never back over the line)
          if (kind === "goal" && to === "below") tl.set(piece, GOAL_BELOW);
        });
      }
    }

    return () => {
      for (const off of offs) off();
      for (const a of anims) a.kill();
      ro?.disconnect();
    };
  }, []);

  return (
    <section ref={rootRef} id="payments" aria-labelledby="pw-title">
      <div className="wrap">
        <header className="head">
          <h2 id="pw-title" data-words>
            We do paid waitlists, and they convert more…
          </h2>
          <p className="lede" data-words>
            {"Views won’t pay you. "}
            <strong>Users will.</strong>
            {
              " On average, people who pay to join are 50% more likely to buy at launch, and it’s just $3."
            }
          </p>
        </header>

        <div className="rows">
          <article className="row" data-row="goal">
            <div className="words" data-cue data-after="0.45">
              <h3>Set a goal</h3>
              <p>
                350K people see your idea and just one wants it? You wouldn’t
                build that, right?{" "}
                <strong>
                  So you set a goal: the fewest buyers you’d be excited to build
                  for.
                </strong>{" "}
                Miss it, and nobody pays.
              </p>
            </div>
            <div
              className="prog"
              aria-hidden="true"
              data-cue
              data-rank="2"
              data-after="0.3"
            >
              <div className="prog-in">
                <div className="prog-panel">
                  <p
                    className="cp mid"
                    style={cp({ b: 143.5, s: 84.3, w: 600 })}
                  >
                    You hit your goal!
                  </p>
                  <p
                    className="cp mid small"
                    style={cp({ b: 211.5, s: 35, w: 600 })}
                  >
                    300 of 300 buyers are on your waitlist
                  </p>
                </div>
                <p
                  className="cp small"
                  style={cp({ x: 57.5, b: 465.5, s: 45.3, w: 600 })}
                >
                  Goal
                </p>
                <p
                  className="cp pct"
                  style={cp({ x: 57, b: 603.8, s: 134, w: 700 })}
                  data-count="100"
                >
                  100%
                </p>
                <p
                  className="cp end small"
                  style={cp({ r: 77, b: 487.5, s: 37, w: 400 })}
                >
                  Buyers
                </p>
                <p
                  className="cp end amt"
                  style={cp({ r: 76, b: 614.5, s: 101.5, w: 500 })}
                  data-count="300"
                >
                  300
                </p>
                {/* the bars, and over them the same bars lit: the light runs
                    along as each lit bar fades in, not by recolouring 62
                    bars */}
                <div className="prog-bars prog-base">
                  {Array.from({ length: BARS }, (_, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: a fixed row of bars
                    <i key={i} style={cp({ i })} />
                  ))}
                </div>
                <div className="prog-bars prog-lit">
                  {Array.from({ length: GOAL_BARS }, (_, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: a fixed row of bars
                    <i key={i} className="lit" style={cp({ i })} />
                  ))}
                </div>
              </div>
            </div>
          </article>

          <article className="row" data-row="plans">
            <div className="words" data-cue data-after="0.45">
              <h3>Set your plans, buyers reserve for&nbsp;$3</h3>
              <p>
                Hit your goal, and everyone on your waitlist pays $3 to hold
                their spot. It pays Proovd and the creators who promoted you,{" "}
                <strong>so you never pay creators upfront.</strong>
              </p>
            </div>
            <div
              className="plans"
              aria-hidden="true"
              data-cue
              data-rank="2"
              data-after="0.3"
            >
              {PLANS.map((p, i) => (
                <article
                  key={p.name}
                  className={`plan${i === 1 ? " pro on" : ""}`}
                  data-i={i}
                >
                  <h4>{p.name}</h4>
                  <div className="price">
                    <strong>${p.price}</strong>
                    <span className="per">/mo</span>
                    <span className="pp">Preorder price</span>
                  </div>
                  <div className="feats">
                    {p.intro ? <p>{p.intro}</p> : null}
                    <ul>
                      {p.feats.map((f) => (
                        <li key={f}>
                          <Check />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="buy">
                    $3 Preorder
                    <span className="ripple" />
                  </div>
                  <p className="later">
                    Then ${p.price} a month when it’s ready
                  </p>
                </article>
              ))}
            </div>
          </article>

          <article className="row" data-row="money">
            <div className="words" data-cue data-after="0.45">
              <h3>Launch and get paid</h3>
              <p>
                At launch, everyone’s preordered plan is charged straight to
                your account. Proovd keeps 8% of that first payment. Creators
                get 35%, only for people they brought in.{" "}
                <strong>
                  The rest is yours, and so is every payment after.
                </strong>
              </p>
            </div>
            <div
              className="money"
              aria-hidden="true"
              data-cue
              data-rank="2"
              data-after="0.3"
            >
              <div className="stat">
                <p className="made">
                  <span className="total" data-count="938">
                    $938
                  </span>
                  <span>Made</span>
                </p>
                <span className="pill">
                  <svg viewBox="0 0 16 12" aria-hidden="true">
                    <path d="M2 3.5 8 9l6-5.5" />
                  </svg>
                  First 4 days
                </span>
              </div>
              <div className="plot">
                <span className="yaxis" />
                <span className="base" />
                <div className="bars" />
                <div className="labels" />
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
