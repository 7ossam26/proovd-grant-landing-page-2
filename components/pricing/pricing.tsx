import { siteConfig } from "@/lib/site-config";
import styles from "./pricing.module.css";
import { PricingMotion } from "./pricing-motion";

/**
 * Pricing — "Founder's Edition", from the owner's design (screenshot of the
 * live card + their Figma effects). One 16:9 sky card: title, price and the
 * Start Campaign link on the left; a glass "What's included" panel on the
 * right; a soft white glow in the top-right corner. Its entrance: the card
 * grows in with the scroll (pricing-motion.tsx), and every piece of it
 * comes in on its own as it is on screen (components/story cues), in the
 * order the eye reads a price — the title, the price (pricing-motion.tsx
 * plays that one), the panel, then each of its points one after another,
 * the Start Campaign link (its words slide in, then the arrow springs out
 * after them — pricing-motion.tsx), the fine print, then the glow blooms.
 * Without JS everything simply shows.
 */

const INCLUDED = [
  "3 - 10+ Vetted affiliates",
  "Pitch Refinement: voice note in, hosted campaign out",
  "Customer intelligence sentiment analysis",
  "Tracked affiliate links with fraud protection",
  "Reserve now, charge later checkout",
];

export function Pricing() {
  return (
    <section
      id="pricing"
      className={styles.section}
      aria-labelledby="pricing-title"
    >
      <div className={styles.frame}>
        <div className={styles.card} data-pm="card">
          {/* Figma: a white 314×267.93 ellipse, layer blur 276.23 */}
          <span
            className={styles.glow}
            aria-hidden="true"
            data-rise="bloom"
            data-rank="3"
            data-after="0.3"
          />
          <div className={styles.main}>
            <h2 id="pricing-title" className={styles.title} data-words>
              <span className={styles.line}>Founder’s</span>{" "}
              <span className={styles.line}>Edition</span>
            </h2>
            <p className={styles.price} data-pm="price" data-cue>
              <span className={styles.now} data-pm="now">
                $35
              </span>{" "}
              <s className={styles.was} data-pm="was">
                <span className={styles.sr}>was </span>$95
              </s>{" "}
              <span className={styles.per} data-pm="per">
                / Campaign
              </span>
            </p>
            <a
              className={styles.cta}
              href={siteConfig.founderUrl}
              data-pm="cta"
              data-cue
            >
              Start Campaign
              {/* the entrance moves this box; the hover nudge moves the
                  arrow inside it, so the two never fight */}
              <span className={styles.arrowBox} data-arrow>
                <svg
                  className={styles.arrow}
                  viewBox="0 0 64 48"
                  aria-hidden="true"
                >
                  <path
                    className={styles.arrowRim}
                    d="M6 24h44M32 6l18 18-18 18"
                  />
                  <path
                    className={styles.arrowCore}
                    d="M6 24h44M32 6l18 18-18 18"
                  />
                </svg>
              </span>
            </a>
            <p className={styles.fine} data-rise="fade">
              All Proovd Acceptable Use and Privacy Policies Apply
            </p>
          </div>
          <div
            className={styles.panel}
            data-rise="from-right"
            data-rise-phone="scale"
          >
            {/* a soft sheen that sweeps the glass once its points are in */}
            <span
              className={styles.sheen}
              aria-hidden="true"
              data-pm="sheen"
              data-cue
              data-rank="3"
              data-after="0.9"
            />
            <h3 className={styles.panelTitle} data-words>
              What’s included
            </h3>
            <ul className={styles.list}>
              {INCLUDED.map((item) => (
                <li key={item} data-rise="item" data-after="0.1">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <PricingMotion />
    </section>
  );
}
