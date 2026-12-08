import { siteConfig } from "@/lib/site-config";
import styles from "./footer.module.css";

/**
 * The page's ending: deep green, the masthead's links, and the wordmark at
 * full width. components/story treats it as the last chapter: the FAQ
 * plays its exit as it arrives, its words rise and the wordmark comes up.
 */
export function Footer() {
  return (
    <footer className={styles.footer} data-footer>
      <div className={styles.top}>
        <p className={styles.line} data-words>
          {siteConfig.tagline}
        </p>
        <nav className={styles.links} aria-label="Footer" data-rise>
          <a className={styles.link} href="mailto:support@proovd.co">
            Contact us
          </a>
          <a className={styles.link} href={siteConfig.affiliateUrl}>
            Got an audience?
          </a>
          <a className={styles.join} href={siteConfig.founderUrl}>
            Jump in
          </a>
        </nav>
      </div>
      <img
        className={styles.mark}
        src="/assets/proovd-logo.svg"
        alt="Proovd"
        width={497}
        height={103}
        loading="lazy"
        decoding="async"
        data-rise
        data-delay="0.35"
      />
      <p className={styles.legal} data-rise data-delay="0.5">
        © {new Date().getFullYear()} Proovd
      </p>
    </footer>
  );
}
