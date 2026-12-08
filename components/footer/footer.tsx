import { siteConfig } from "@/lib/site-config";
import styles from "./footer.module.css";

/**
 * The page's ending: deep green, the masthead's links, and the wordmark at
 * full width. Each piece is a cue (components/story) and comes in as it is
 * on screen: the tagline's words rise, the links, the wordmark grows up
 * into place, then the ©.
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
        data-rise="scale"
        data-after="0.2"
      />
      <p className={styles.legal} data-rise="fade">
        © {new Date().getFullYear()} Proovd
      </p>
    </footer>
  );
}
