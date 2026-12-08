import type { CSSProperties, ReactNode } from "react";
import styles from "./story.module.css";

/**
 * One chapter of the page: a section in plain document flow.
 * components/story/story.tsx plays its entrance when it arrives and its
 * exit when the next one does.
 *
 * - `theme` — what the navbar sits on while this chapter is under it.
 * - `order` / `phoneOrder` — its place in the page; phones may differ (the
 *   owner swapped Customer intelligence and How it works there).
 * - `phoneHold` — phones only: the section pins (CSS sticky) over this much
 *   extra scroll, in lvh. How it works uses it to step through its cards
 *   one swipe at a time; on wider screens nothing pins.
 */
export function Chapter({
  theme,
  order,
  phoneOrder,
  phoneHold = 0,
  children,
}: {
  theme: "photo" | "dark" | "light";
  order: number;
  phoneOrder?: number;
  phoneHold?: number;
  children: ReactNode;
}) {
  const style = {
    "--o": order,
    "--po": phoneOrder ?? order,
    ...(phoneHold ? { "--hold": `${phoneHold}lvh` } : {}),
  } as CSSProperties;
  if (!phoneHold) {
    return (
      <div
        className={styles.chapter}
        data-chapter
        data-nav-theme={theme}
        style={style}
      >
        {children}
      </div>
    );
  }
  return (
    <div
      className={styles.chapter}
      data-chapter
      data-nav-theme={theme}
      style={style}
    >
      <div className={styles.pin} data-sheet>
        {children}
      </div>
      <div className={styles.run} aria-hidden="true" />
    </div>
  );
}
