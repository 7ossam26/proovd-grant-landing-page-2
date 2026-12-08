import { siteConfig } from "@/lib/site-config";
import styles from "./pricing.module.css";
import { PricingMotion } from "./pricing-motion";

/**
 * Pricing — "Founder's Edition", from the owner's design (screenshot of the
 * live card + their Figma effects). One 16:9 sky card: title, price and the
 * Start Campaign link on the left; a glass "What's included" panel on the
 * right; a soft white glow in the top-right corner. Its entrance is
 * pricing-motion.tsx: the card opens out with the scroll, then everything
 * flows into it. Without it everything simply shows.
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
      <div className={styles.frame} data-anchor>
        <div className={styles.card} data-pm="card">
          {/* Figma: a white 314×267.93 ellipse, layer blur 276.23 */}
          <span className={styles.glow} aria-hidden="true" data-pm="glow" />
          <div className={styles.main}>
            <h2 id="pricing-title" className={styles.title} data-pm="title">
              <span className={styles.line}>Founder’s</span>{" "}
              <span className={styles.line}>Edition</span>
            </h2>
            <p className={styles.price}>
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
            >
              Start Campaign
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
            </a>
            <p className={styles.fine} data-pm="fine">
              All Proovd Acceptable Use and Privacy Policies Apply
            </p>
          </div>
          <div className={styles.panel} data-pm="panel">
            <h3 className={styles.panelTitle} data-pm="panel-title">
              What’s included
            </h3>
            <ul className={styles.list}>
              {INCLUDED.map((item) => (
                <li key={item} data-pm="item">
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
