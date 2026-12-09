import { siteConfig } from "@/lib/site-config";
import styles from "./footer.module.css";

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
 * Each piece is a cue (components/story): the links come up, then the
 * wordmark grows up into place, then the ©.
 */
const LINKS: { label: string; href: string }[] = [
  { label: "Sign up / Sign in", href: siteConfig.founderUrl },
  { label: "Acceptable Use Policy", href: `${APP}/aup` },
  { label: "Fulfillment Policy", href: `${APP}/fulfillment` },
  { label: "For Payment Processors", href: `${APP}/safety` },
  { label: "For Content Creators", href: siteConfig.affiliateUrl },
  { label: "Terms of Service", href: `${APP}/terms` },
  { label: "Refund Policy", href: `${APP}/refunds` },
  { label: "Get in touch", href: "mailto:support@proovd.co" },
];

export function Footer() {
  return (
    <footer className={styles.footer} data-footer>
      <nav className={styles.links} aria-label="Footer" data-rise>
        {LINKS.map((l) => (
          <a key={l.label} className={styles.link} href={l.href}>
            {l.label}
          </a>
        ))}
      </nav>
      <img
        className={styles.mark}
        src="/assets/proovd-logo.svg"
        alt="Proovd"
        width={497}
        height={103}
        loading="lazy"
        decoding="async"
        data-rise="scale"
        data-after="0.2"
      />
      <p className={styles.legal} data-rise="fade">
        © {new Date().getFullYear()} Proovd
      </p>
    </footer>
  );
}
