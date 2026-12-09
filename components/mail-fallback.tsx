"use client";

import { useEffect } from "react";

/**
 * Email links that always draft an email (owner: the FAQ's
 * "support@proovd.co" card "doesn't do anything"). A `mailto:` link hands
 * off to the visitor's email app — and where none is set up (common with
 * webmail on a desktop, e.g. Chrome on Windows), nothing happens at all.
 * So every mailto link on the page tries the app first, and if the page
 * hasn't lost focus shortly after (an app or a handler tab would take it),
 * opens the same draft in Gmail's web composer in a new tab.
 *
 * Renders nothing. One listener on the document.
 */
const WAIT_MS = 900;

function gmailDraft(href: string) {
  const [to, query = ""] = href.slice("mailto:".length).split("?");
  const q = new URLSearchParams(query);
  const url = new URL("https://mail.google.com/mail/");
  url.searchParams.set("view", "cm");
  url.searchParams.set("fs", "1");
  url.searchParams.set("to", decodeURIComponent(to));
  const subject = q.get("subject");
  const body = q.get("body");
  if (subject) url.searchParams.set("su", subject);
  if (body) url.searchParams.set("body", body);
  return url.toString();
}

export function MailFallback() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      )
        return;
      const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>(
        'a[href^="mailto:"]',
      );
      if (!link) return;
      const href = link.getAttribute("href") ?? "";
      let left = false;
      const gone = () => {
        left = true;
      };
      window.addEventListener("blur", gone);
      document.addEventListener("visibilitychange", gone);
      window.setTimeout(() => {
        window.removeEventListener("blur", gone);
        document.removeEventListener("visibilitychange", gone);
        if (left || document.hidden || !document.hasFocus()) return;
        window.open(gmailDraft(href), "_blank", "noopener");
      }, WAIT_MS);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
