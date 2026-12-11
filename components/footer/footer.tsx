import { siteConfig } from "@/lib/site-config";
import styles from "./footer.module.css";
import { FooterMotion } from "./footer-motion";

/** The Proovd app (app.proovd.co) owns the policy pages. */
const APP = "https://app.proovd.co";

/**
 * Owner's footer (2026-12-09, from their screenshot): deep green with
 * rounded top corners, four columns of underlined links, then the wordmark.
 * Read across the rows as in the screenshot; on phones, two columns.
 * Policy links go to the app's own pages; "For Payment Processors" has no
 * page of its own there, so it goes to the app's Safety page (which sets
 * out the Stripe-aligned rules).
 *
 * Its entrance (footer-motion.tsx; owner: "from down to up … with
 * personality … not glitchy on either device"): the panel slides up into
 * place, the links pop up one after another, the wordmark springs up from
 * its baseline, then the ©. It plays once and stays — no exit at the very
 * bottom of the page, where an iPhone's bounce would flip it in and out.
 */
/** P R O O V D: each letter's slice of the wordmark's width, in %. */
const LETTERS: [number, number][] = [
  [0, 15.3],
  [15.3, 30.2],
  [30.2, 48.3],
  [48.3, 65.6],
  [65.6, 82.8],
  [82.8, 100],
];

/**
 * `off`: shown, but not a link (owner, 2026-12-11: the policy pages are
 * being updated). It renders an `<a>` with no href — no navigation, not
 * focusable — so the layout and footer-motion's `nav a` pop are unchanged.
 * Delete the flag to turn a link back on; its href is kept here for that.
 */
const LINKS: { label: string; href: string; off?: boolean }[] = [
  { label: "Sign up / Sign in", href: siteConfig.founderUrl },
  { label: "Acceptable Use Policy", href: `${APP}/aup`, off: true },
  { label: "Fulfillment Policy", href: `${APP}/fulfillment`, off: true },
  { label: "For Payment Processors", href: `${APP}/safety`, off: true },
  { label: "For Content Creators", href: siteConfig.affiliateUrl },
  { label: "Terms of Service", href: `${APP}/terms`, off: true },
  { label: "Refund Policy", href: `${APP}/refunds`, off: true },
  { label: "Get in touch", href: "mailto:support@proovd.co" },
];

export function Footer() {
  return (
    // The slot clips the footer as it rises from below: a transformed box
    // extends the page, so while it was still lowered the page was ~90px
    // taller, and reaching the bottom mid-entrance made the page jump.
    <div className={styles.slot}>
      <footer className={styles.footer} data-footer data-cue data-keep>
        <nav className={styles.links} aria-label="Footer" data-cue data-keep>
          {LINKS.map((l) => (
            <a
              key={l.label}
              className={styles.link}
              href={l.off ? undefined : l.href}
              aria-disabled={l.off || undefined}
            >
              {l.label}
            </a>
          ))}
        </nav>
        {/* the line the letters spring up through (clips only their feet).
          The wordmark is one drawing whose outline joins the letters, so
          each letter is the same image clipped to its slice (measured off
          the rendered logo); assembled, they are the logo. */}
        <div className={styles.markLine} data-cue data-keep data-fm="line">
          <div className={styles.markBox}>
            <img
              className={styles.mark}
              src="/assets/proovd-logo.svg"
              alt="Proovd"
              width={497}
              height={103}
              decoding="async"
            />
            {LETTERS.map(([from, to], k) => (
              <img
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed letters
                key={k}
                className={styles.letter}
                src="/assets/proovd-logo.svg"
                alt=""
                aria-hidden="true"
                width={497}
                height={103}
                decoding="async"
                data-fm="letter"
                style={{
                  clipPath: `inset(-20% ${Math.max(0, 100 - to - 0.4)}% -20% ${Math.max(0, from - 0.4)}%)`,
                  transformOrigin: `${(from + to) / 2}% 100%`,
                }}
              />
            ))}
          </div>
        </div>
        <p className={styles.legal} data-fm="legal">
          © {new Date().getFullYear()} Proovd
        </p>
        <FooterMotion />
      </footer>
    </div>
  );
}
