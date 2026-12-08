/**
 * lib/hero-photo.ts — the hero photo: one file per posture, the rule that
 * picks between them, and where the subject sits in each frame.
 *
 * Shared by components/loader.tsx (loads the photo with real byte progress)
 * and components/hero.tsx (keeps the type off his face at every size).
 */

export type Posture = "portrait" | "landscape";

/** Anything up to 5:4 gets the tall photo with the type ABOVE his head;
 *  anything wider gets the wide photo with the type to his LEFT. 5:4 rather
 *  than 1:1 because on a just-wider-than-square window the wide photo leaves
 *  almost no room left of him, while the tall one still shows his whole head.
 *  KEEP IN SYNC with the media queries in components/hero.module.css. */
export const PORTRAIT_QUERY = "(max-aspect-ratio: 5/4)";

export type PhotoProfile = {
  src: string;
  /** Intrinsic size of the file, px. */
  width: number;
  height: number;
  /** Exact file size — the loader's fallback when a response carries no
   *  Content-Length. Re-check if the file is re-exported. */
  bytes: number;
  /** Which corner the photo is pinned to, as fractions (0 = left/top,
   *  1 = right/bottom): `cover` may only crop away from it. */
  anchorX: number;
  anchorY: number;
  /** How far past `cover` the photo is scaled, about that same corner
   *  (owner: "zoom in a bit"). 1 = plain cover. */
  zoom: number;
  /** Then slid right by this fraction of the box width (owner: "move the
   *  pic right"); negative slides left. Never slide it far enough left to
   *  open a gap on the right, or right enough that the left edge shows. */
  shiftX: number;
  /** His LEFT edge down the frame, as [y, x] fractions of the frame, y
   *  ascending: at height y, everything right of x is him — hair mass, face,
   *  beard, shirt, hands. Stray hair wisps are ignored. Above the first
   *  sample and below the last he isn't in the row at all (x = 1 means "not
   *  in this row"). Measured off the exported files on a 1% grid; re-measure
   *  if the photo is re-cut. */
  edge: ReadonlyArray<readonly [number, number]>;
};

export const HERO_PHOTOS: Record<Posture, PhotoProfile> = {
  landscape: {
    // From the owner's herodesktop.png (5464×3296): 42px cropped off every
    // side to remove the export's transparent rounded corners, then scaled.
    src: "/assets/hero-desktop.webp",
    width: 2560,
    height: 1528,
    bytes: 150_080,
    anchorX: 1, // right: `cover` may only eat the empty room on the left
    anchorY: 0, // top: his hair touches the top edge; the desk is expendable
    zoom: 1.1,
    shiftX: 0.06,
    edge: [
      [0.0, 0.555],
      [0.04, 0.545],
      [0.06, 0.535],
      [0.08, 0.52],
      [0.1, 0.508],
      [0.12, 0.5],
      [0.16, 0.497],
      [0.24, 0.497],
      [0.26, 0.503],
      [0.28, 0.513],
      [0.3, 0.522],
      [0.32, 0.53],
      [0.42, 0.533],
      [0.44, 0.545],
      [0.48, 0.56],
      [0.5, 0.55],
      [0.52, 0.532],
      [0.54, 0.512],
      [0.56, 0.5],
      [0.6, 0.486],
      [0.64, 0.47],
      [0.66, 0.46],
      [0.7, 0.435],
      [0.72, 0.416],
      [0.75, 0.4],
      [0.78, 0.39],
      [0.82, 0.385],
      [0.83, 0.366],
      [0.86, 0.366],
      [0.89, 0.43],
      [0.9, 1],
    ],
  },
  portrait: {
    // The owner's "image 4245.png" (1472×2500), re-encoded only.
    src: "/assets/hero-phone.webp",
    width: 1472,
    height: 2500,
    bytes: 80_816,
    anchorX: 1, // his head touches the right edge
    anchorY: 1, // bottom: the empty wall above him is where the type lives
    zoom: 1.1,
    shiftX: 0.06,
    edge: [
      [0.515, 1],
      [0.525, 0.62],
      [0.545, 0.57],
      [0.56, 0.545],
      [0.58, 0.526],
      [0.6, 0.514],
      [0.62, 0.503],
      [0.64, 0.503],
      [0.66, 0.507],
      [0.68, 0.526],
      [0.7, 0.545],
      [0.74, 0.545],
      [0.765, 0.567],
      [0.78, 0.54],
      [0.8, 0.507],
      [0.82, 0.486],
      [0.84, 0.465],
      [0.86, 0.405],
      [0.88, 0.393],
      [0.9, 0.367],
      [0.92, 0.335],
      [0.935, 0.335],
      [0.95, 0.42],
      [0.96, 1],
    ],
  },
};

export function currentPosture(): Posture {
  return window.matchMedia(PORTRAIT_QUERY).matches ? "portrait" : "landscape";
}

/** Where the photo sits inside a box (box px): `cover`, pinned to the
 *  anchor corner, zoomed about it, then slid by shiftX. The single source of
 *  truth for the photo's geometry — components/hero.tsx lays the <img> out
 *  from this AND runs the face check through it, so the two can't drift. */
export function coverPlacement(p: PhotoProfile, boxW: number, boxH: number) {
  const scale = Math.max(boxW / p.width, boxH / p.height) * p.zoom;
  const w = p.width * scale;
  const h = p.height * scale;
  // The slide may never pull the left edge into view.
  const x = Math.min(0, (boxW - w) * p.anchorX + p.shiftX * boxW);
  return {
    x,
    y: (boxH - h) * p.anchorY,
    w,
    h,
  };
}

/** The edge's x at height y (fractions), linearly interpolated. */
function edgeAt(edge: PhotoProfile["edge"], y: number): number {
  for (let i = 1; i < edge.length; i++) {
    const [y1, x1] = edge[i];
    if (y <= y1) {
      const [y0, x0] = edge[i - 1];
      const t = y1 === y0 ? 0 : (y - y0) / (y1 - y0);
      return x0 + (x1 - x0) * t;
    }
  }
  return 1;
}

/** His leftmost x (fraction of the frame) anywhere between heights ya and
 *  yb (fractions). 1 when he isn't in that band at all. */
export function subjectLeft(
  edge: PhotoProfile["edge"],
  ya: number,
  yb: number,
): number {
  const first = edge[0][0];
  const last = edge[edge.length - 1][0];
  const a = Math.max(ya, first);
  const b = Math.min(yb, last);
  if (a > b) return 1;
  let min = Math.min(edgeAt(edge, a), edgeAt(edge, b));
  for (const [y, x] of edge) {
    if (y > a && y < b && x < min) min = x;
  }
  return min;
}
