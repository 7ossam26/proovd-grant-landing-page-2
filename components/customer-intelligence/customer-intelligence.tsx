"use client";

/**
 * Customer intelligence — "Proovd comes with customer intelligence /
 * because a lot happens during your campaign". The owner's
 * customer-intelligence.html scene: notification cards flip past, the crowd
 * streams through as a canvas of faces, then the faces become dots that fly
 * into the Backers Feedback charts, which settle in an oval ring around the
 * words.
 *
 * The scene is the owner's engine (engine.js), mounted into #ci-frame once.
 * It plays on its own clock once the middle of the section is well on
 * screen. While it plays the page holds (owner: "make sure the user can't
 * scroll past while the animation is playing"): the scene is eased to the
 * middle of the screen, and scrolling down — wheel, touch, keys — waits
 * until the story ends (~4.5s). Scrolling up still works: the story pauses
 * when the section leaves the screen and the hold lets go; it resumes when
 * the scene is back in the middle. When the next section arrives the frame
 * fades away, and back on return (components/story, data-out).
 */

import gsap from "gsap";
import { useEffect } from "react";
import "./customer-intelligence.css";
import { CI_DONE } from "./events";

const PHOTOS = [1, 2, 3, 4, 5].map((n) => `/ci/photo-${n}.webp`);
/** Never hold the page longer than this, whatever the engine reports. */
const MAX_HOLD_MS = 9000;
const DOWN_KEYS = new Set(["ArrowDown", "PageDown", " ", "Spacebar", "End"]);

let mounted = false;

/** Holds downward scrolling while `engage()`d. */
function scrollHold(frame: HTMLElement) {
  let held = false;
  let safety = 0;
  let touchY = 0;
  const onWheel = (e: WheelEvent) => {
    if (held && e.deltaY > 0) e.preventDefault();
  };
  const onTouchStart = (e: TouchEvent) => {
    touchY = e.touches[0]?.clientY ?? 0;
  };
  const onTouchMove = (e: TouchEvent) => {
    const y = e.touches[0]?.clientY ?? touchY;
    // a finger moving up scrolls the page down
    if (held && y < touchY) e.preventDefault();
  };
  const onKey = (e: KeyboardEvent) => {
    if (!held || !DOWN_KEYS.has(e.key)) return;
    const t = e.target as HTMLElement | null;
    if (t?.closest("input, textarea, select, [contenteditable]")) return;
    e.preventDefault();
  };
  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  window.addEventListener("keydown", onKey);

  const release = () => {
    held = false;
    window.clearTimeout(safety);
  };
  const engage = () => {
    held = true;
    window.clearTimeout(safety);
    safety = window.setTimeout(release, MAX_HOLD_MS);
    // ease the whole scene into the middle of the space under the navbar
    const navH =
      document.querySelector<HTMLElement>("[data-nav]")?.offsetHeight ?? 0;
    const r = frame.getBoundingClientRect();
    const room = window.innerHeight - navH;
    const want = r.height <= room ? navH + (room - r.height) / 2 : navH;
    const delta = r.top - want;
    if (Math.abs(delta) > 8) {
      window.scrollTo({ top: window.scrollY + delta, behavior: "smooth" });
    }
  };
  const dispose = () => {
    release();
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("keydown", onKey);
  };
  return { engage, release, dispose };
}

export function CustomerIntelligence() {
  useEffect(() => {
    // The engine owns its observers for the life of the page and has no
    // teardown, so it mounts exactly once (StrictMode remounts the effect).
    if (mounted) return;
    const frame = document.getElementById("ci-frame");
    if (!frame) return;
    mounted = true;
    let cancelled = false;
    const hold = scrollHold(frame);
    import("./engine.js")
      .then(({ mountCustomerIntelligence }) => {
        if (cancelled) return;
        mountCustomerIntelligence({
          gsap,
          photos: PHOTOS,
          onPlay: hold.engage,
          onPause: hold.release,
          onDone: () => {
            hold.release();
            window.dispatchEvent(new Event(CI_DONE));
          },
        });
      })
      // A failed scene leaves an empty section, never a broken page.
      .catch(() => hold.release());
    return () => {
      cancelled = true;
      mounted = false;
      hold.dispose();
    };
  }, []);

  return (
    <section className="ci" id="ci" aria-labelledby="ci-title">
      <div className="ci__frame" id="ci-frame" data-anchor data-out />
    </section>
  );
}
