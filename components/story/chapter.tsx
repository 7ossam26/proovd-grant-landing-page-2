import type { CSSProperties, ReactNode } from "react";
import styles from "./story.module.css";

/**
 * One chapter of the page: a section in plain document flow, with room
 * around it (owner: "clean cut, more space"). components/story/story.tsx
 * plays its entrance when it arrives and its exit when the next one does.
 *
 * - `theme` — what the navbar sits on while this chapter is under it.
 * - `hold` — only for How it works: extra scroll, in lvh, during which the
 *   section stays pinned (CSS sticky) while the page's scroll moves its
 *   cards sideways. Nothing else is tied to the scroll.
 */
export function Chapter({
  theme,
  hold = 0,
  children,
}: {
  theme: "photo" | "dark" | "light";
  hold?: number;
  children: ReactNode;
}) {
  if (!hold) {
    return (
      <div className={styles.chapter} data-chapter data-nav-theme={theme}>
        {children}
      </div>
    );
  }
  return (
    <div
      className={styles.chapter}
      data-chapter
      data-nav-theme={theme}
      style={{ "--hold": `${hold}lvh` } as CSSProperties}
    >
      <div className={styles.pin} data-sheet>
        {children}
      </div>
      <div className={styles.run} aria-hidden="true" />
    </div>
  );
}
