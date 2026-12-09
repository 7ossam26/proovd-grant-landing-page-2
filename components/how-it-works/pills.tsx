"use client";

/**
 * How it works — the step pills under the carousel and the play/pause
 * button. The pills are laid out by hand (measure → render) so the active
 * one can grow into its label continuously as the carousel is dragged:
 * `render(pos)` takes a fractional step position. Ported 1:1.
 */

import { type Ref, useImperativeHandle, useRef } from "react";
import type { Step } from "./data";

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const smoothRange = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export type PillsHandle = {
  measure(): void;
  render(pos: number): void;
  rerender(): void;
};

export function Pills({
  steps,
  active,
  playing,
  onSelect,
  onTogglePlay,
  title,
  ref,
}: {
  steps: Step[];
  active: number;
  playing: boolean;
  onSelect: (index: number) => void;
  onTogglePlay: () => void;
  title?: string;
  ref?: Ref<PillsHandle>;
}) {
  const count = steps.length;
  const track = useRef<HTMLDivElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);
  const pills = useRef<(HTMLButtonElement | null)[]>([]);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const dots = useRef<(HTMLSpanElement | null)[]>([]);
  const probes = useRef<{
    slot?: HTMLSpanElement | null;
    pad?: HTMLSpanElement | null;
    inset?: HTMLSpanElement | null;
  }>({});
  const lead = useRef<HTMLSpanElement>(null);
  const geo = useRef({
    slot: 31,
    pad: 13,
    inset: 4.5,
    lead: 0,
    labelW: steps.map(() => 28),
    pos: 0,
  });

  const measure = () => {
    const w = (el?: Element | null) =>
      (el && Number.parseFloat(getComputedStyle(el).width)) || 0;
    const g = geo.current;
    g.slot = w(probes.current.slot);
    g.pad = w(probes.current.pad);
    g.inset = w(probes.current.inset);
    g.lead = w(lead.current);
    g.labelW = labels.current.map(w);
  };

  const render = (pos: number) => {
    const g = geo.current;
    g.pos = pos;
    const at = clamp(pos, 0, count - 1);
    const xs: number[] = Array(count);
    const ws: number[] = Array(count);
    let x = g.lead > 0 ? g.lead : g.inset;
    for (let k = 0; k < count; k++) {
      const open = clamp(1 - Math.abs(at - k), 0, 1);
      const full = g.labelW[k] + g.pad * 2;
      const w = g.slot + (full - g.slot) * open;
      xs[k] = x;
      ws[k] = w;
      const pill = pills.current[k];
      if (pill) {
        pill.style.transform = `translate3d(${x}px,0,0)`;
        pill.style.width = `${w}px`;
      }
      const label = labels.current[k];
      if (label) label.style.opacity = String(smoothRange(0.35, 1, open));
      const dot = dots.current[k];
      if (dot) {
        const hide = smoothRange(0, 0.75, open);
        dot.style.opacity = String(1 - hide);
        dot.style.transform = `scale(${1 - 0.5 * hide})`;
      }
      x += w;
    }
    const box = track.current;
    if (box) {
      box.style.width = `${x + g.inset}px`;
      if (!box.dataset.ready) box.dataset.ready = "true";
    }
    const lo = Math.min(count - 1, Math.floor(at));
    const hi = Math.min(count - 1, lo + 1);
    const f = at - lo;
    const ind = indicator.current;
    if (ind) {
      ind.style.transform = `translate3d(${xs[lo] + (xs[hi] - xs[lo]) * f}px,0,0)`;
      ind.style.width = `${ws[lo] + (ws[hi] - ws[lo]) * f}px`;
    }
  };

  useImperativeHandle(ref, () => ({
    measure,
    render,
    rerender: () => render(geo.current.pos),
  }));

  return (
    // owner: the pill comes in but doesn't animate out on scroll. It sits
    // at the foot of a full-screen section, below the usual 88% arrive
    // line, so it arrives as soon as it is on screen at all.
    <div
      className="hiw__controls"
      data-rise
      data-keep
      data-line="1"
      data-rank="3"
      data-after="0.3"
    >
      {title && (
        <span className="hiw__caption" aria-hidden="true">
          {title}
        </span>
      )}
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset's UA box fights the hand-laid pill track */}
      <div
        className="hiw-pills"
        ref={track}
        role="group"
        aria-label={title ? `${title}: steps` : "Steps"}
      >
        {title && (
          <span className="hiw-pills__title" ref={lead} aria-hidden="true">
            {title}
            <span className="hiw-pills__divider" />
          </span>
        )}
        <span
          className="hiw-pills__indicator"
          ref={indicator}
          aria-hidden="true"
        />
        {steps.map((s, k) => (
          <button
            type="button"
            className="hiw-pill"
            key={s.id}
            ref={(el) => {
              pills.current[k] = el;
            }}
            onClick={() => onSelect(k)}
            aria-label={`Step ${k + 1} of ${count}: ${s.pill}`}
            aria-current={active === k ? "step" : undefined}
          >
            <span className="hiw-pill__clip" aria-hidden="true">
              <span
                className="hiw-pill__label"
                ref={(el) => {
                  labels.current[k] = el;
                }}
              >
                {s.pill}
              </span>
            </span>
            <span
              className="hiw-pill__dot"
              ref={(el) => {
                dots.current[k] = el;
              }}
              aria-hidden="true"
            />
          </button>
        ))}
        <span
          className="hiw-pills__probe hiw-pills__probe--slot"
          ref={(el) => {
            probes.current.slot = el;
          }}
        />
        <span
          className="hiw-pills__probe hiw-pills__probe--pad"
          ref={(el) => {
            probes.current.pad = el;
          }}
        />
        <span
          className="hiw-pills__probe hiw-pills__probe--inset"
          ref={(el) => {
            probes.current.inset = el;
          }}
        />
      </div>
      <button
        type="button"
        className="hiw-play"
        data-playing={playing ? "true" : "false"}
        onClick={onTogglePlay}
        aria-label={playing ? "Pause" : "Play"}
      >
        <svg
          className="hiw-play__icon hiw-play__icon--pause"
          viewBox="0 0 8.2 10.4"
          aria-hidden="true"
        >
          <rect x="0" y="0" width="2.3" height="10.4" rx="0.35" />
          <rect x="5.9" y="0" width="2.3" height="10.4" rx="0.35" />
        </svg>
        <svg
          className="hiw-play__icon hiw-play__icon--play"
          viewBox="0 0 8.2 10.4"
          aria-hidden="true"
        >
          <path d="M1 .62v9.16c0 .48.53.77.93.5l6.62-4.58a.6.6 0 0 0 0-.99L1.93.12A.6.6 0 0 0 1 .62Z" />
        </svg>
      </button>
    </div>
  );
}
