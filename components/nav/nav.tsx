"use client";

/**
 * The navbar — the owner's masthead from their Guides page (wordmark,
 * "Contact us", "Got an audience?", the mint "Jump in"), stuck to the top.
 *
 * It stays out of the way over the hero (owner: "shouldn't be active unless
 * you scroll past it"). Once the hero's wordmark scrolls up under the top
 * edge, the bar slides in and the wordmark flies from where it was into the
 * bar's slot — a timed move, not tied to the scroll. Scrolling back up past
 * that point sends it home and hides the bar again. The bar's surface
 * follows whatever is under it (<html data-nav-theme>, written by
 * components/story): deep green over the photo and dark sections, frosted
 * #FCFCFC over light ones.
 *
 * Phones: the links fold into a menu card under a two-line toggle, as in
 * the owner's design.
 */

import {
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { siteConfig } from "@/lib/site-config";
import styles from "./nav.module.css";

const CONTACT = "mailto:support@proovd.co";
const FLY = { duration: 620, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };

export function Nav() {
  const barRef = useRef<HTMLElement>(null);
  const homeRef = useRef<HTMLAnchorElement>(null);
  const markRef = useRef<HTMLImageElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(false);
  const menuId = useId();

  // Show the bar once the hero's wordmark has scrolled up under it.
  useEffect(() => {
    const bar = barRef.current;
    const home = homeRef.current;
    const mark = markRef.current;
    if (!bar || !home || !mark) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let raf = 0;
    let shown: boolean | null = null;
    let flight: Animation | null = null;

    const hero = () => document.querySelector<HTMLElement>("[data-hero-logo]");
    const fly = (from: DOMRect, to: DOMRect, home: boolean) => {
      flight?.cancel();
      if (reduced || !from.width || !to.width) return null;
      const t = (r: DOMRect) =>
        `translate(${r.left - to.left}px, ${r.top - to.top}px) scale(${r.width / to.width})`;
      // the mark rests in its slot (`to`); it plays from the hero's spot
      const frames = home
        ? [{ transform: "none" }, { transform: t(from) }]
        : [{ transform: t(from) }, { transform: "none" }];
      flight = mark.animate(frames, {
        ...FLY,
        fill: home ? "forwards" : "none",
      });
      return flight;
    };

    const update = () => {
      raf = 0;
      const logo = hero();
      const navH = bar.offsetHeight;
      // past it: the hero's wordmark has gone up under the bar's middle
      const past = logo ? logo.getBoundingClientRect().top < navH * 0.5 : true;
      if (past === shown) return;
      const first = shown === null;
      shown = past;
      setActive(past);
      if (past) {
        mark.style.visibility = "visible";
        home.tabIndex = 0;
        if (logo && !first) {
          fly(
            logo.getBoundingClientRect(),
            home.getBoundingClientRect(),
            false,
          );
        }
        if (logo) logo.style.visibility = "hidden";
      } else {
        home.tabIndex = -1;
        const land = () => {
          if (shown) return;
          flight?.cancel();
          mark.style.visibility = "hidden";
          logo?.style.removeProperty("visibility");
        };
        // fly home: from the slot to wherever the hero's wordmark is now
        const back =
          logo && !first
            ? fly(
                logo.getBoundingClientRect(),
                home.getBoundingClientRect(),
                true,
              )
            : null;
        if (back) back.finished.then(land, land);
        else land();
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
      flight?.cancel();
      hero()?.style.removeProperty("visibility");
    };
  }, []);

  // Phone menu: closes on Escape, on a tap outside, and when a link is used.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || toggleRef.current?.contains(t))
        return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const toTop = (e: ReactMouseEvent) => {
    e.preventDefault();
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <header
      ref={barRef}
      className={styles.bar}
      data-nav
      data-active={active ? "" : undefined}
    >
      <div className={styles.surface} aria-hidden="true" />
      <a
        ref={homeRef}
        className={styles.home}
        href="/"
        aria-label="Proovd home"
        onClick={toTop}
        tabIndex={-1}
      >
        <img
          ref={markRef}
          className={styles.mark}
          src="/assets/proovd-logo.svg"
          alt=""
          width={497}
          height={103}
          data-nav-logo
        />
      </a>
      <nav className={styles.links} aria-label="Main">
        <a className={styles.link} href={CONTACT}>
          Contact us
        </a>
        <a className={styles.link} href={siteConfig.affiliateInvite}>
          Got an audience?
        </a>
        <a className={styles.join} href={siteConfig.founderInvite}>
          Jump in
        </a>
      </nav>
      <button
        ref={toggleRef}
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={open ? "Close menu" : "Menu"}
        onClick={() => setOpen((o) => !o)}
      />
      <div
        ref={menuRef}
        id={menuId}
        className={styles.menu}
        data-open={open || undefined}
        hidden={!open}
      >
        <a
          className={styles.menuLink}
          href={CONTACT}
          onClick={() => setOpen(false)}
        >
          Contact us
        </a>
        <a
          className={styles.menuLink}
          href={siteConfig.affiliateInvite}
          onClick={() => setOpen(false)}
        >
          Got an audience?
        </a>
        <a
          className={styles.menuJoin}
          href={siteConfig.founderInvite}
          onClick={() => setOpen(false)}
        >
          Jump in
        </a>
      </div>
    </header>
  );
}
