"use client";

/**
 * How it works — one card's media: the clip stack (one or more videos played
 * in turn), the voice-note overlay on step 2, the creator header + like
 * counter on step 3. Ported 1:1 from the owner's build; the per-frame
 * choreography runs on gsap.ticker and writes styles directly, as the
 * original did.
 */

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import {
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { Clip, Creator, Platform, Voice } from "./data";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// ── Voice note (step 2) ────────────────────────────────────────────────────

const BARS = 22; // bars kept on screen (23 rendered, the newest growing in)
const STEP_S = 0.08; // one bar per 80ms of audio
const PILL_W = 52; // % of the card's media width
const PILL_H = 8.6; // %
const BAR_MIN = 1.25; // cqw
const BAR_PITCH = 1.98; // cqw
const backOut15 = gsap.parseEase("back.out(1.5)");
const power3Out = gsap.parseEase("power3.out");
const power2InOut = gsap.parseEase("power2.inOut");
const power2In = gsap.parseEase("power2.in");
const smoothstep = (t: number) => t * t * (3 - 2 * t);

/** Per-frame loudness → one smoothed value per bar step. */
function resample(levels: number[], fps: number): number[] {
  const n = Math.ceil(levels.length / fps / STEP_S) + 1;
  const raw = Array.from({ length: n }, (_, r) => {
    const from = Math.floor(r * STEP_S * fps);
    const to = Math.max(from + 1, Math.floor((r + 1) * STEP_S * fps));
    let sum = 0;
    for (let k = from; k < to; k++) sum += levels[k] ?? 0;
    return sum / (to - from);
  });
  return raw.map(
    (v, k) => 0.2 * (raw[k - 1] ?? 0) + 0.6 * v + 0.2 * (raw[k + 1] ?? 0),
  );
}

function VoiceOver({
  levels = [],
  fps = 30,
  appearAt = 0.3,
  sendAt = 2.85,
  replyAt = 3.95,
  message = [],
  getTime,
}: Voice & { getTime: () => number }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = ref.current;
      const parent = root?.parentElement;
      if (!root || !parent) return;
      const strip = root.querySelector<HTMLElement>(".hiw-vo__strip");
      const bars = [...root.querySelectorAll<HTMLElement>(".hiw-vo__bar")];
      const barsBox = root.querySelector<HTMLElement>(".hiw-vo__bars");
      const msg = root.querySelector<HTMLElement>(".hiw-vo__msg");
      const msgIn = root.querySelector<HTMLElement>(".hiw-vo__msgin");
      const check = root.querySelector<SVGElement>(".hiw-vo__check");
      const tick = root.querySelector<SVGPathElement>(".hiw-vo__tick");
      if (!strip || !barsBox || !msg || !msgIn || !check || !tick) return;
      const env = resample(levels, fps);
      const at = (k: number) => (k >= 0 && k < env.length ? env[k] : 0);
      let lastT = -1;
      let lastW = -1;

      const frame = () => {
        const t = getTime?.() ?? 0;
        const w = parent.clientWidth;
        if (t === lastT && w === lastW) return;
        lastT = t;
        lastW = w;
        if (t <= appearAt) {
          root.style.visibility = "hidden";
          root.style.opacity = "0";
          return;
        }
        root.style.visibility = "visible";
        const pop = clamp01((t - appearAt) / 0.55);
        const sx = 0.16 + 0.84 * backOut15(pop);
        const sy = 0.4 + 0.6 * power3Out(pop);
        root.style.opacity = String(clamp01((t - appearAt) / 0.2));
        const grow = power2InOut(clamp01((t - replyAt) / 0.45));
        const w0 = (PILL_W / 100) * w;
        const h0 = (PILL_H / 100) * w;
        const padX = 0.032 * w;
        const padY = 0.024 * w;
        const w1 = Math.max(w0, msgIn.offsetWidth + 2 * padX);
        const h1 = Math.max(h0, msgIn.offsetHeight + 2 * padY);
        root.style.width = `${w0 + (w1 - w0) * grow}px`;
        root.style.height = `${h0 + (h1 - h0) * grow}px`;
        root.style.transform = `translate(-50%, -50%) translateY(${(1 - power3Out(pop)) * 7}cqw) scale(${sx}, ${sy})`;

        const pos = Math.min(t, sendAt) / STEP_S;
        const head = Math.floor(pos);
        const frac = pos - head;
        const sent = power2In(clamp01((t - sendAt) / 0.3));
        strip.style.transform = `translateX(${-frac * BAR_PITCH}cqw)`;
        const waiting = t > sendAt + 0.2;
        const sweep = waiting
          ? (((t - sendAt - 0.2) / 1.05) % 1) * 1.4 - 0.2
          : 0;
        for (let b = 0; b <= BARS; b++) {
          const k = head - BARS + b;
          let level = at(k) * (b === BARS ? smoothstep(frac) : 1) * (1 - sent);
          let alpha = 1;
          if (waiting) {
            const d = (b / BARS - sweep) * 4.2;
            const glow = Math.exp(-d * d);
            level = Math.max(level, glow * 0.38);
            alpha = 0.5 + 0.5 * glow;
          }
          const bar = bars[b];
          bar.style.height = `${BAR_MIN + 4.35 * level}cqw`;
          bar.style.opacity = String(alpha);
        }
        barsBox.style.opacity = String(1 - clamp01((t - replyAt) / 0.25));
        const show = clamp01((t - replyAt - 0.15) / 0.35);
        msg.style.opacity = String(show);
        msg.style.transform = `translateY(${1 - power3Out(show)}cqw)`;
        check.style.transform = `scale(${0.5 + 0.5 * backOut15(show)})`;
        tick.style.strokeDashoffset = String(
          1 - power3Out(clamp01((t - replyAt - 0.35) / 0.35)),
        );
      };
      gsap.ticker.add(frame);
      return () => gsap.ticker.remove(frame);
    },
    { scope: ref, dependencies: [levels, fps, appearAt, sendAt, replyAt] },
  );

  return (
    <div className="hiw-vo" ref={ref} aria-hidden="true">
      <div className="hiw-vo__pill" />
      <div className="hiw-vo__bars">
        <div className="hiw-vo__strip">
          {Array.from({ length: BARS + 1 }, (_, k) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a fixed row of identical bars
            <span className="hiw-vo__bar" key={k} />
          ))}
        </div>
      </div>
      <div className="hiw-vo__msg">
        <div className="hiw-vo__msgin">
          <svg className="hiw-vo__check" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="9" fill="#41ed98" />
            <path
              className="hiw-vo__tick"
              d="M6.1 10.4l2.6 2.6 5.3-5.6"
              fill="none"
              stroke="#fff"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset="1"
            />
          </svg>
          <span className="hiw-vo__text">
            {message.map((line) => (
              <span className="hiw-vo__line" key={line}>
                {line}
              </span>
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Creator header + like counter (step 3) ─────────────────────────────────

const YoutubeLogo = () => (
  <svg className="hiw-cr__logo" viewBox="0 0 28 20" aria-hidden="true">
    <rect width="28" height="20" rx="5.5" fill="#ff0033" />
    <path d="M11.3 6.1v7.8l6.8-3.9-6.8-3.9Z" fill="#fff" />
  </svg>
);

const SpotifyLogo = () => (
  <svg
    className="hiw-cr__logo hiw-cr__logo--round"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="12" fill="#1ed760" />
    <g fill="none" stroke="#000" strokeLinecap="round">
      <path d="M6.3 9.4c3.9-1.2 8.3-.9 11.5 1.1" strokeWidth="2" />
      <path d="M6.9 12.8c3.2-.9 6.8-.7 9.6 1" strokeWidth="1.7" />
      <path d="M7.5 15.9c2.6-.7 5.3-.5 7.5.8" strokeWidth="1.4" />
    </g>
  </svg>
);

const MediumLogo = () => (
  <svg
    className="hiw-cr__logo hiw-cr__logo--wide"
    viewBox="0 0 36 20"
    aria-hidden="true"
  >
    <ellipse cx="10" cy="10" rx="10" ry="10" fill="#000" />
    <ellipse cx="25.6" cy="10" rx="5" ry="9.4" fill="#000" />
    <ellipse cx="33.4" cy="10" rx="1.8" ry="8.5" fill="#000" />
  </svg>
);

const UniBadge = ({
  bg,
  fg,
  text,
  size = 9,
}: {
  bg: string;
  fg: string;
  text: string;
  size?: number;
}) => (
  <svg className="hiw-cr__uni" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="12" fill={bg} />
    <text
      x="12"
      y="12.4"
      textAnchor="middle"
      dominantBaseline="middle"
      fontFamily="Satoshi, system-ui, sans-serif"
      fontWeight="900"
      fontSize={size}
      fill={fg}
    >
      {text}
    </text>
  </svg>
);

const CampusLogos = () => (
  <span className="hiw-cr__unis" aria-hidden="true">
    <UniBadge bg="#57068c" fg="#fff" text="NYU" size={7.6} />
    <UniBadge bg="#011f5b" fg="#fff" text="P" size={12} />
    <UniBadge bg="#ffcb05" fg="#00274c" text="M" size={12} />
  </span>
);

const PLATFORM_LOGO: Record<Platform, () => React.JSX.Element> = {
  youtube: YoutubeLogo,
  spotify: SpotifyLogo,
  medium: MediumLogo,
  campus: CampusLogos,
};

function CreatorHeader({
  platform,
  label,
  stat,
  handle,
  ref,
}: Creator & { ref?: Ref<HTMLDivElement> }) {
  const Logo = PLATFORM_LOGO[platform];
  return (
    <div className="hiw-cr" ref={ref}>
      <div className="hiw-cr__row">
        <span className="hiw-cr__who">
          {Logo && <Logo />}
          <span>{label}</span>
        </span>
        <span className="hiw-cr__stat">{stat}</span>
        <span className="hiw-cr__handle">{handle}</span>
      </div>
    </div>
  );
}

const THUMB_PATH =
  "M2 21h3.6V9.4H2V21Zm19.4-10.2c0-1.06-.86-1.92-1.92-1.92h-6.06l.9-4.36.04-.31c0-.39-.16-.76-.42-1.02L12.9 2.2 6.6 8.5c-.35.35-.56.83-.56 1.36v9.32c0 1.06.86 1.92 1.92 1.92h8.64c.8 0 1.48-.48 1.77-1.17l2.9-6.77c.08-.22.13-.45.13-.7v-1.66Z";
const HEART_PATH =
  "M12 20.9 10.6 19.6C5.6 15.1 2.3 12.1 2.3 8.4 2.3 5.4 4.7 3 7.7 3c1.7 0 3.3.8 4.3 2 1-1.2 2.6-2 4.3-2 3 0 5.4 2.4 5.4 5.4 0 3.7-3.3 6.7-8.3 11.2L12 20.9Z";

function LikeIcon({
  platform,
  className,
}: {
  platform: Platform;
  className: string;
}) {
  if (platform === "medium") {
    // Medium's clap
    return (
      <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
        <g
          fill="none"
          stroke="#111"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M8.6 21 4.9 15.9a1.4 1.4 0 0 1 2.2-1.7l1.5 1.9V8.6a1.4 1.4 0 0 1 2.8 0v4.6" />
          <path d="M11.4 12.8V7.4a1.4 1.4 0 0 1 2.8 0v5.8" />
          <path d="M14.2 12.6V9a1.4 1.4 0 0 1 2.8 0v6.6c0 3-2.3 5.4-5.3 5.4h-.8" />
          <path d="M12.8 2.4v1.7M9.6 3.4l.9 1.3M16 3.4l-.9 1.3" />
        </g>
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={platform === "youtube" ? THUMB_PATH : HEART_PATH}
        fill={
          platform === "youtube"
            ? "#0f0f0f"
            : platform === "spotify"
              ? "#1ed760"
              : "#ff3b5c"
        }
      />
    </svg>
  );
}

function Likes({
  platform,
  likes,
  ref,
}: {
  platform: Platform;
  likes: readonly [number, number];
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <div className="hiw-lk" ref={ref} data-platform={platform}>
      {Array.from({ length: 5 }, (_, k) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: five identical floaters
        <span className="hiw-lk__fx" key={k}>
          <LikeIcon platform={platform} className="hiw-lk__fxicon" />
        </span>
      ))}
      <div className="hiw-lk__pill">
        <LikeIcon platform={platform} className="hiw-lk__icon" />
        <span className="hiw-lk__count">
          {(likes?.[0] ?? 0).toLocaleString("en-US")}
        </span>
      </div>
    </div>
  );
}

// ── The clip stack ─────────────────────────────────────────────────────────

/** Seconds a clip that can't play holds the card before moving on. */
const FALLBACK_HOLD = { single: 4, multi: 2.2 };
const HEADER_IN_AT = 0.4;
const HEADER_IN = 0.7;
const HEADER_OUT = 0.32;
const LIKES_AT = 1;
const FX_STAGGER = 0.38;
const FX_LIFE = 1.5;
const power3OutB = gsap.parseEase("power3.out");
const power2InB = gsap.parseEase("power2.in");
const backOut17 = gsap.parseEase("back.out(1.7)");

const fileName = (src = "") => src.split("/").pop();

/* Phones can refuse to start even a muted inline video without a tap —
   iPhones in Low Power Mode refuse every one, by design, and no script can
   lift that for a <video> (owner: "I just want what exists to autoplay even
   if my phone is in low power mode"). What Low Power Mode still plays is an
   image — and Safari plays an MP4 inside an <img> as one (muted, looping,
   like a GIF). So on the first refusal every stack shows each clip's own
   file — the very bytes the loader already downloaded (the <video>'s blob),
   nothing new — in an <img> over the video, on a clock of the clip's length.
   If an <img> won't show it (not Safari, or a codec its image decoder won't
   take), the H.264 file is tried; failing that the clip holds its still, and
   the visitor's next tap anywhere plays every clip as video — one tap
   unlocks them all for the rest of the visit. */
let refused = false;
let unlocked = false;
const onRefused = new Set<() => void>();
const onTap = new Set<() => void>();
const TAPS = ["touchend", "click", "keydown"] as const;
function armTap() {
  const fire = () => {
    for (const ev of TAPS) document.removeEventListener(ev, fire, true);
    unlocked = true;
    for (const f of [...onTap]) f();
  };
  for (const ev of TAPS) document.addEventListener(ev, fire, true);
}
function markRefused() {
  if (refused) return;
  refused = true;
  armTap();
  for (const f of [...onRefused]) f();
}
/** Images, not video, until a tap has unlocked the videos. */
const asImages = () => refused && !unlocked;
const fileBlobs = new Map<string, Promise<Blob | null>>();
/** A clip file's bytes (a blob: URL is read from memory, an http one from
 *  the cache), typed as MP4 so an <img> takes it as one. */
function fileBlob(src: string) {
  let p = fileBlobs.get(src);
  if (!p) {
    p = fetch(src)
      .then((r) => (r.ok ? r.blob() : null))
      .then((b) => (b ? new Blob([b], { type: "video/mp4" }) : null))
      .catch(() => null);
    fileBlobs.set(src, p);
  }
  return p;
}
/** A clip's stand-in clock: runs 0 → secs (the header, likes and voice
 *  note read its time()), then calls done. A delayedCall would not do — its
 *  time() stays 0 through the whole delay. */
const clock = (secs: number, done: () => void) =>
  gsap.to({}, { duration: secs, ease: "none", onComplete: done });
/** How often a clip that should be playing but sits paused is restarted. */
const WATCHDOG_MS = 800;

function pickSources(clip: Clip, format: string) {
  let list = clip.sources;
  if (format && format !== "auto") {
    const only = list.filter((s) => s.codec === format);
    if (only.length) list = only;
  }
  return list;
}

export type ClipStackHandle = {
  activate(playing: boolean): void;
  deactivate(): void;
  setPlaying(playing: boolean): void;
  setPreload(preload: "auto" | "metadata"): void;
};

type Runner = {
  clip: number;
  active: boolean;
  playing: boolean;
  timer: gsap.core.Tween | null;
};

type WithCache = HTMLElement & {
  __items?: NodeListOf<HTMLElement>;
  __count?: HTMLElement | null;
  __fx?: NodeListOf<HTMLElement>;
  __v?: number;
};

export function ClipStack({
  clips,
  onFinished,
  initialPreload = "metadata",
  videoFormat = "auto",
  voice,
  ref,
}: {
  clips: Clip[];
  onFinished?: () => void;
  initialPreload?: "auto" | "metadata" | "none";
  videoFormat?: string;
  voice?: Voice;
  ref?: Ref<ClipStackHandle>;
}) {
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const headers = useRef<(HTMLDivElement | null)[]>([]);
  const likeEls = useRef<(HTMLDivElement | null)[]>([]);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const imgUrl = useRef<string | null>(null);
  const imgToken = useRef(0);
  /** The clip shows only its still: no <img> could play it (see `refused`). */
  const stuck = useRef(false);
  const run = useRef<Runner>({
    clip: 0,
    active: false,
    playing: false,
    timer: null,
  });
  const [failed, setFailed] = useState<boolean[]>(() => clips.map(() => false));
  const failedRef = useRef(failed);
  failedRef.current = failed;
  const finishedRef = useRef(onFinished);
  finishedRef.current = onFinished;

  const show = (k: number) => {
    layers.current.forEach((el, n) => {
      if (!el) return;
      el.style.opacity = n === k ? "1" : "0";
      el.style.zIndex = n === k ? "1" : "0";
    });
  };
  /** Playback time of clip one — the voice note is keyed to it. */
  const firstClipTime = () => {
    const r = run.current;
    if (r.clip !== 0) return Number.POSITIVE_INFINITY;
    if (r.timer) return r.timer.time();
    const v = videos.current[0];
    return v ? v.currentTime : 0;
  };
  const killTimer = () => {
    run.current.timer?.kill();
    run.current.timer = null;
  };
  const ended = (k: number) => {
    const r = run.current;
    if (!r.active || r.clip !== k) return;
    if (k + 1 < clips.length) start(k + 1);
    else finishedRef.current?.();
  };
  const holdInstead = (k: number) => {
    killTimer();
    const secs = clips.length > 1 ? FALLBACK_HOLD.multi : FALLBACK_HOLD.single;
    const timer = clock(secs, () => ended(k));
    if (!run.current.playing) timer.pause();
    run.current.timer = timer;
  };
  const clearImg = () => {
    imgToken.current++;
    stuck.current = false;
    imgs.current.forEach((img, n) => {
      if (!img) return;
      img.onload = img.onerror = null;
      if (img.getAttribute("src")) img.removeAttribute("src");
      layers.current[n]?.removeAttribute("data-img");
    });
    if (imgUrl.current) URL.revokeObjectURL(imgUrl.current);
    imgUrl.current = null;
  };
  /** The clip's own file in an <img>, on a clock of the clip's length (the
   *  header, likes and voice note follow it). Each start takes a fresh
   *  object URL of the same bytes, so it plays from the first frame — the
   *  same URL again would join the picture where it already was. */
  const playAsImage = (k: number) => {
    const r = run.current;
    killTimer();
    clearImg();
    const token = imgToken.current;
    const clip = clips[k];
    const timer = clock(clip.secs, () => ended(k));
    if (!r.playing) timer.pause();
    r.timer = timer;
    const v = videos.current[k];
    const own =
      v?.currentSrc ||
      v?.getAttribute("src") ||
      clip.sources.find((s) => v?.canPlayType(s.type))?.src ||
      "";
    const h264 = clip.sources.find((s) => s.codec === "h264")?.src ?? "";
    const tries = [...new Set([own, h264].filter(Boolean))];
    const attempt = (i: number) => {
      if (token !== imgToken.current) return;
      if (i >= tries.length) {
        // nothing would play it: its still, until the next tap
        stuck.current = true;
        return;
      }
      void fileBlob(tries[i]).then((blob) => {
        const img = imgs.current[k];
        const now = run.current;
        if (token !== imgToken.current || !now.active || now.clip !== k) {
          return;
        }
        if (!blob || !img) {
          attempt(i + 1);
          return;
        }
        if (imgUrl.current) URL.revokeObjectURL(imgUrl.current);
        const url = URL.createObjectURL(blob);
        imgUrl.current = url;
        img.onload = () => {
          if (token !== imgToken.current) return;
          layers.current[k]?.setAttribute("data-img", "");
          // the picture starts now: start the clock with it
          timer.restart();
          if (!run.current.playing) timer.pause();
        };
        img.onerror = () => attempt(i + 1);
        img.src = url;
      });
    };
    attempt(0);
  };
  const play = (k: number) => {
    if (asImages()) {
      playAsImage(k);
      return;
    }
    const v = videos.current[k];
    if (!v) {
      holdInstead(k);
      return;
    }
    const p = v.play();
    p?.catch?.((err: unknown) => {
      const name = (err as { name?: string } | null)?.name;
      // refused without a tap: every stack shows its clips as images
      if (name === "NotAllowedError") {
        if (!refused) markRefused();
        else playAsImage(k);
        return;
      }
      // interrupted (a pause, a new source): the watchdog starts it again
      if (name === "AbortError") return;
      const r = run.current;
      if (r.active && r.playing && r.clip === k && v.paused && !r.timer) {
        holdInstead(k);
      }
    });
  };
  function start(k: number) {
    const r = run.current;
    r.clip = k;
    killTimer();
    const v = videos.current[k];
    if (v && !failedRef.current[k]) {
      try {
        if (v.currentTime !== 0) v.currentTime = 0;
      } catch {
        /* not seekable yet */
      }
    }
    show(k);
    videos.current.forEach((other, n) => {
      if (other && n !== k && !other.paused) other.pause();
    });
    if (asImages()) {
      playAsImage(k);
      return;
    }
    clearImg();
    if (!v || failedRef.current[k]) {
      holdInstead(k);
      return;
    }
    if (r.playing) play(k);
  }
  const markFailed = (k: number) => {
    if (failedRef.current[k]) return;
    failedRef.current = failedRef.current.map((f, n) => n === k || f);
    setFailed(failedRef.current);
    const r = run.current;
    if (r.active && r.clip === k) holdInstead(k);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: the handle only reads refs; it must stay stable for the parent's imperative calls
  useImperativeHandle(
    ref,
    () => ({
      activate(playing) {
        const r = run.current;
        r.active = true;
        r.playing = !!playing;
        start(0);
      },
      deactivate() {
        const r = run.current;
        r.active = false;
        r.playing = false;
        killTimer();
        clearImg();
        for (const v of videos.current) {
          if (!v) continue;
          if (!v.paused) v.pause();
          try {
            if (v.currentTime !== 0) v.currentTime = 0;
          } catch {
            /* not seekable yet */
          }
        }
        r.clip = 0;
        show(0);
      },
      setPlaying(playing) {
        const r = run.current;
        r.playing = !!playing;
        if (!r.active) return;
        const k = r.clip;
        const v = videos.current[k];
        const playable = v && !failedRef.current[k];
        if (r.timer) {
          if (playing && playable) {
            killTimer();
            play(k);
          } else if (playing) r.timer.resume();
          else r.timer.pause();
        } else if (playable) {
          if (playing) play(k);
          else if (!v.paused) v.pause();
        }
      },
      setPreload(preload) {
        for (const v of videos.current) {
          if (v && v.preload !== preload) v.preload = preload;
        }
      },
    }),
    [],
  );

  // Over to images the moment any clip is refused (see `refused`); on the
  // tap that unlocks video, every clip is played once inside that tap (which
  // is what unlocks each one) and paused again — but for the front clip if
  // nothing could show it. And a clip that should be playing but sits
  // paused — its start interrupted by a pause or a new source, or stalled —
  // is started again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reads refs only
  useEffect(() => {
    const toImages = () => {
      for (const v of videos.current) if (v && !v.paused) v.pause();
      const r = run.current;
      if (r.active) playAsImage(r.clip);
    };
    const tapped = () => {
      const r = run.current;
      const wake = r.active && stuck.current;
      videos.current.forEach((v, n) => {
        if (!v || failedRef.current[n] || (wake && n === r.clip)) return;
        const p = v.play();
        const back = () => {
          if (!(r.active && n === r.clip && !imgUrl.current && r.playing)) {
            v.pause();
          }
        };
        if (p?.then) p.then(back, () => {});
        else back();
      });
      if (wake) start(r.clip);
    };
    onRefused.add(toImages);
    onTap.add(tapped);
    const watchdog = window.setInterval(() => {
      const r = run.current;
      if (!r.active || !r.playing || asImages() || r.timer) return;
      const v = videos.current[r.clip];
      if (v && !failedRef.current[r.clip] && v.paused && !v.ended) {
        play(r.clip);
      }
    }, WATCHDOG_MS);
    return () => {
      onRefused.delete(toImages);
      onTap.delete(tapped);
      window.clearInterval(watchdog);
      clearImg();
    };
  }, []);

  const hasHeaders = clips.some((c) => c.creator);
  const hasLikes = clips.some((c) => c.creator?.likes);

  // Header + like counter choreography, keyed to the running clip's clock.
  useEffect(() => {
    if (!hasHeaders && !hasLikes) return;
    let lastKey = "";
    const frame = () => {
      const r = run.current;
      const k = r.clip;
      const v = videos.current[k];
      let t = 0;
      let dur = 4;
      if (r.timer) {
        t = r.timer.time();
        dur = r.timer.duration();
      } else if (v) {
        t = v.currentTime;
        if (Number.isFinite(v.duration) && v.duration > 0) dur = v.duration;
      }
      const key = `${k}:${t.toFixed(3)}`;
      if (key === lastKey) return;
      lastKey = key;
      const inP = clamp01((t - HEADER_IN_AT) / HEADER_IN);
      const outP = power2InB(
        clamp01((t - (dur - HEADER_OUT - 0.05)) / HEADER_OUT),
      );
      headers.current.forEach((el, n) => {
        if (!el) return;
        const p = n === k ? power3OutB(inP) * (1 - outP) : 0;
        el.style.opacity = String(clamp01(p * 1.6));
        el.style.transform = `translateY(calc(var(--cr-h) * ${(1 - p).toFixed(4)}))`;
        const host = el as WithCache;
        host.__items ||= el.querySelectorAll<HTMLElement>(".hiw-cr__row > *");
        host.__items.forEach((item, m) => {
          const a =
            n === k
              ? power3OutB(
                  clamp01((t - HEADER_IN_AT - 0.18 - m * 0.07) / 0.45),
                ) *
                (1 - outP)
              : 0;
          item.style.opacity = String(a);
          item.style.transform = `translateY(${((1 - a) * 1.2).toFixed(3)}cqw)`;
        });
      });
      likeEls.current.forEach((el, n) => {
        if (!el) return;
        const range = clips[n]?.creator?.likes;
        const on = n === k && range;
        const p = on ? clamp01((t - LIKES_AT) / 0.45) * (1 - outP) : 0;
        el.style.opacity = String(clamp01(p * 1.5));
        el.style.transform = `translateY(${((1 - power3OutB(p)) * 1.6).toFixed(3)}cqw) scale(${(0.82 + 0.18 * backOut17(p)).toFixed(4)})`;
        if (!on || !range) return;
        const run01 = clamp01(
          (t - LIKES_AT) / Math.max(0.5, dur - LIKES_AT - 0.35),
        );
        const value = Math.round(
          range[0] + (range[1] - range[0]) * (1 - (1 - run01) * (1 - run01)),
        );
        const host = el as WithCache;
        host.__count ||= el.querySelector<HTMLElement>(".hiw-lk__count");
        const counter = host.__count as WithCache | null;
        if (counter && counter.__v !== value) {
          counter.__v = value;
          counter.textContent = value.toLocaleString("en-US");
        }
        host.__fx ||= el.querySelectorAll<HTMLElement>(".hiw-lk__fx");
        const cycle = FX_STAGGER * 5;
        host.__fx.forEach((fx, m) => {
          const since = t - (1.25 + m * FX_STAGGER);
          const local = since < 0 ? -1 : since % cycle;
          if (local < 0 || local > FX_LIFE || t > dur - 0.5) {
            fx.style.opacity = "0";
            return;
          }
          const life = local / FX_LIFE;
          const sway = Math.sin(life * Math.PI * 1.6 + m * 1.9) * 1.3;
          fx.style.opacity = String(Math.sin(life * Math.PI) * 0.95);
          fx.style.transform = `translate(${sway.toFixed(3)}cqw, ${(-life * 13).toFixed(3)}cqw) scale(${(0.55 + 0.45 * Math.min(1, life * 3.5)).toFixed(3)})`;
        });
      });
    };
    gsap.ticker.add(frame);
    return () => gsap.ticker.remove(frame);
  }, [hasHeaders, hasLikes, clips]);

  // No flicker (owner: "the videos flicker before they play"): each clip's
  // still (its poster — the clip's own first frame) sits over the video and
  // lifts only once the video has actually painted a frame. Until then a
  // starting or reloading <video> shows nothing or black for a moment —
  // most of all on iPhones — and the stack swaps to the next clip before it
  // has a frame. The still comes back whenever the video loses its picture:
  // a new source, a reload, or a seek back to the start.
  useEffect(() => {
    const offs: (() => void)[] = [];
    videos.current.forEach((v, k) => {
      const layer = layers.current[k];
      if (!v || !layer) return;
      let token = 0;
      const live = (on: boolean) => {
        if (on) layer.setAttribute("data-live", "");
        else layer.removeAttribute("data-live");
      };
      const whenPainted = () => {
        const mine = ++token;
        const done = () => {
          if (mine === token && v.readyState >= 2) live(true);
        };
        const rvfc = (
          v as HTMLVideoElement & {
            requestVideoFrameCallback?: (cb: () => void) => number;
          }
        ).requestVideoFrameCallback;
        if (rvfc) rvfc.call(v, done);
        else window.setTimeout(done, 80);
      };
      const hide = () => {
        token++;
        live(false);
      };
      const events: [string, () => void][] = [
        ["playing", whenPainted],
        [
          "seeked",
          () => {
            if (!v.paused) whenPainted();
          },
        ],
        ["emptied", hide],
        ["loadstart", hide],
        ["seeking", hide],
      ];
      for (const [type, fn] of events) v.addEventListener(type, fn);
      offs.push(() => {
        for (const [type, fn] of events) v.removeEventListener(type, fn);
      });
      if (!v.paused && v.readyState >= 2) whenPainted();
    });
    return () => {
      for (const off of offs) off();
    };
  }, []);

  return (
    <div className="hiw-tv">
      {hasHeaders && (
        <div className="hiw-tv__headers" aria-hidden="true">
          {clips.map((c, k) =>
            c.creator ? (
              <CreatorHeader
                // biome-ignore lint/suspicious/noArrayIndexKey: clips are a fixed list
                key={k}
                ref={(el) => {
                  headers.current[k] = el;
                }}
                {...c.creator}
              />
            ) : null,
          )}
        </div>
      )}
      {clips.map((c, k) => {
        const sources = pickSources(c, videoFormat);
        return (
          <div
            className="hiw-tv__clip"
            // biome-ignore lint/suspicious/noArrayIndexKey: clips are a fixed list
            key={k}
            ref={(el) => {
              layers.current[k] = el;
            }}
          >
            <video
              ref={(el) => {
                videos.current[k] = el;
                if (el) {
                  el.muted = true;
                  el.defaultMuted = true;
                }
              }}
              className="hiw-tv__video"
              poster={c.poster}
              muted
              playsInline
              preload={initialPreload}
              disablePictureInPicture
              disableRemotePlayback
              draggable={false}
              tabIndex={-1}
              aria-hidden="true"
              onEnded={() => ended(k)}
              onError={() => markFailed(k)}
            >
              {sources.map((s, n) => (
                <source
                  key={s.src}
                  src={s.src}
                  type={s.type}
                  onError={
                    n === sources.length - 1 ? () => markFailed(k) : undefined
                  }
                />
              ))}
            </video>
            <img
              className="hiw-tv__still"
              src={c.poster}
              alt=""
              aria-hidden="true"
              draggable={false}
            />
            {/* the clip's own file as an image, only where video is
                refused (src set by playAsImage) */}
            <img
              className="hiw-tv__img"
              ref={(el) => {
                imgs.current[k] = el;
              }}
              alt=""
              aria-hidden="true"
              draggable={false}
            />
            {/* A clip that can't play leaves the original's neutral panel.
                (Its dev build also printed the file name and "add to
                /public/videos" here — not for visitors.) */}
            {failed[k] && (
              <div
                className="hiw-tv__placeholder"
                data-file={fileName(sources[0]?.src)}
              />
            )}
          </div>
        );
      })}
      {hasLikes && (
        <div className="hiw-tv__likes" aria-hidden="true">
          {clips.map((c, k) =>
            c.creator?.likes ? (
              <Likes
                // biome-ignore lint/suspicious/noArrayIndexKey: clips are a fixed list
                key={k}
                ref={(el) => {
                  likeEls.current[k] = el;
                }}
                platform={c.creator.platform}
                likes={c.creator.likes}
              />
            ) : null,
          )}
        </div>
      )}
      {voice && <VoiceOver {...voice} getTime={firstClipTime} />}
    </div>
  );
}
