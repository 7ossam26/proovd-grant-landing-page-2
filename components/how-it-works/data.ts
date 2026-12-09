/**
 * How it works — the four steps, their clips and overlays. Ported 1:1 from
 * the owner's proovd-how-it-works.html build. The clips live in
 * public/videos/: each as AV1, HEVC and an H.264 fallback, plus an AVIF
 * poster. (The original listed the H.264 source but never shipped the file;
 * the fallbacks here were encoded from the HEVC masters.)
 */

export type Platform = "youtube" | "spotify" | "medium" | "campus";

export type Creator = {
  platform: Platform;
  label: string;
  stat: string;
  handle: string;
  /** The like counter's run: from → to over the clip. */
  likes?: readonly [number, number];
};

export type ClipSource = { codec: string; src: string; type: string };

export type Clip = {
  sources: ClipSource[];
  poster: string;
  /** The same footage as an animated AVIF, for phones that refuse to play
   *  any video without a tap (clip-stack.tsx). */
  anim: string;
  /** The clip's length in seconds (the animated image keeps this clock). */
  secs: number;
  creator?: Creator;
};

export type Voice = {
  /** Loudness per video frame, 0–1. */
  levels: number[];
  fps: number;
  appearAt: number;
  sendAt: number;
  replyAt: number;
  message: string[];
};

export type Step = {
  id: string;
  pill: string;
  title: string;
  body: string[];
  clips: Clip[];
  voice?: Voice;
  /** Seconds to hold on the step after its clips finish. */
  holdAfter?: number;
};

const clip = (name: string, extra: Partial<Clip> = {}): Clip => ({
  sources: [
    {
      codec: "av1",
      src: `/videos/${name}.av1.mp4`,
      type: 'video/mp4; codecs="av01.0.04M.08"',
    },
    {
      codec: "hevc",
      src: `/videos/${name}.hevc.mp4`,
      type: 'video/mp4; codecs="hvc1.1.6.L90.90"',
    },
    {
      codec: "h264",
      src: `/videos/${name}.h264.mp4`,
      type: 'video/mp4; codecs="avc1.640028"',
    },
  ],
  poster: `/videos/${name}.avif`,
  anim: `/videos/${name}.anim.avif`,
  secs: 4.03,
  ...extra,
});

/** The voice note's loudness envelope (30fps), from the original. */
const LEVELS = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.13, 0.81, 0.87, 0.74,
  0.77, 0.84, 0.78, 0.78, 0.59, 0.74, 0.72, 0.69, 0.44, 0, 0, 0, 0.76, 0.66,
  0.54, 0, 0, 0, 0, 0, 0.58, 0.68, 0.56, 0.77, 0.75, 0.69, 0.67, 0.45, 0.19,
  0.49, 0.58, 0.65, 0.66, 0.28, 0.55, 0.43, 0, 0, 0, 0.57, 0.59, 0.55, 0, 0,
  0.42, 0, 0, 0.54, 0.51, 0.48, 0.48, 0.42, 0.31, 0.53, 0.48, 0.35, 0.18, 0, 0,
  0, 0, 0, 0.17, 0.01, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0,
];

export const STEPS: Step[] = [
  {
    id: "startup",
    pill: "Home",
    title: "You’re building a startup",
    body: [
      "you think it’s good but It’s still early. No clue if",
      "anyone would pay.",
    ],
    clips: [clip("hiw-1", { secs: 5.03 })],
  },
  {
    id: "campaign",
    pill: "Campaign",
    title: "You tell us about it",
    body: ["We turn it into a campaign page, ready for", "pre-orders."],
    clips: [clip("hiw-2", { secs: 5.03 })],
    voice: {
      levels: LEVELS,
      fps: 30,
      appearAt: 0.3,
      sendAt: 2.85,
      replyAt: 3.95,
      message: ["We understood your product"],
    },
    holdAfter: 1.8,
  },
  {
    id: "creators",
    pill: "Creators",
    title: "Creators bring in your users",
    body: [
      "Creators are matched for your product, from 12+ platforms",
      "across socials, podcasts, newsletters, blogs, and campuses.",
    ],
    clips: [
      clip("hiw-3b", {
        creator: {
          platform: "spotify",
          label: "Podcast",
          stat: "12k listeners",
          handle: "@jakeonmic",
          likes: [412, 468],
        },
      }),
      clip("hiw-3c", {
        creator: {
          platform: "medium",
          label: "Blog",
          stat: "9.2k readers",
          handle: "@leowrites",
          likes: [1546, 1689],
        },
      }),
      // owner (2026-12-09): the YouTuber plays third
      clip("hiw-3a", {
        creator: {
          platform: "youtube",
          label: "Youtuber",
          stat: "84k subs",
          handle: "@sofiadoesla",
          likes: [2318, 2407],
        },
      }),
      clip("hiw-3d", {
        creator: {
          platform: "campus",
          label: "Uni club",
          stat: "1.4k students",
          handle: "@startupclub",
          likes: [187, 241],
        },
      }),
    ],
  },
  {
    id: "launch",
    pill: "Launch",
    title: "You launch & users get perks",
    body: [
      "You deliver on your pre-order promises and make money from",
      "your first users, while you just focus on building.",
    ],
    clips: [clip("hiw-4")],
  },
];
