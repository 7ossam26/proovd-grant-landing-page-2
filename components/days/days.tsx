import styles from "./days.module.css";

/**
 * "14 Days long" — a light band, from the owner's screenshot (2026-12-09)
 * of the old site's 14-days line: the calendar sticker (from the MVP's
 * creator-invite assets) on the left, the headline and its line on the
 * right, in one blue on a pale blue-grey. Phones keep the sticker beside
 * the words and let the line wrap (owner).
 *
 * Its motion is the page's (components/story): the headline's words rise,
 * then the line's, then the sticker comes up into place (a visual, after
 * the words).
 */
export function Days() {
  return (
    <section id="days" className={styles.band} aria-labelledby="days-title">
      <div className={styles.inner}>
        <img
          className={styles.icon}
          src="/assets/calendar.webp"
          alt=""
          width={541}
          height={541}
          data-rise="scale"
          data-rank="2"
          data-after="0.3"
        />
        <div className={styles.copy}>
          <h2 id="days-title" className={styles.title} data-words>
            14 Days long
          </h2>
          <p className={styles.sub} data-words>
            is all it takes for you to make money off of your idea and know
            people want it
          </p>
        </div>
      </div>
    </section>
  );
}
