import type { CSSProperties, ReactNode } from "react";
import styles from "./story.module.css";

/**
 * One chapter of the page: a section in plain document flow.
 * components/story/story.tsx animates what is inside it, element by
 * element, and reads `theme` for the navbar.
 *
 * - `theme` — what the navbar sits on while this chapter is under it.
 * - `order` / `phoneOrder` — its place in the page; phones may differ
 *   (owner: How it works, then Guides, then Customer intelligence there).
 * - `layer` — stacking: the hero sits above the statement, which drops
 *   down from behind it.
 */
export function Chapter({
  theme,
  order,
  phoneOrder,
  layer,
  children,
}: {
  theme: "photo" | "dark" | "light";
  order: number;
  phoneOrder?: number;
  layer?: number;
  children: ReactNode;
}) {
  const style = {
    "--o": order,
    "--po": phoneOrder ?? order,
    ...(layer ? { zIndex: layer } : {}),
  } as CSSProperties;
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
