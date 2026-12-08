/** Builds the Customer intelligence scene inside #ci-frame (a child of
 *  #ci). Call once per page. The story plays on its own clock once its
 *  middle is well on screen; onPlay / onPause / onDone report it (the site
 *  holds the page's scroll while it plays) and hurry() speeds it up (the
 *  visitor pushing on). With `scrub`, it never plays by itself:
 *  `seek(progress)` (0…1) moves it. */
export function mountCustomerIntelligence(options: {
  gsap: typeof import("gsap").gsap;
  photos: string[];
  scrub?: boolean;
  onPlay?: () => void;
  onPause?: () => void;
  onDone?: () => void;
}): { seek(progress: number): void; hurry(): void };
