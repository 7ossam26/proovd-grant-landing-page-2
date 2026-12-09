"use client";

/**
 * The invite-only page (owner, 2026-12-09): Start, Jump in and Start
 * Campaign lead to /founders, "Got an audience?" to /affiliates. One
 * question, one field: the email. Sending posts to /api/invite; the form
 * then becomes the confirmation in its own place (DNA §6.2: the element
 * you touched is the one that changes). People who already have an invite
 * can still sign in to the app from here.
 */

import { type FormEvent, useState } from "react";
import { siteConfig } from "@/lib/site-config";
import styles from "./invite.module.css";

export type Audience = "founders" | "affiliates";

const COPY: Record<
  Audience,
  {
    role: "founder" | "affiliate";
    other: { href: string; label: string };
    signIn: string;
  }
> = {
  founders: {
    role: "founder",
    other: {
      href: "/affiliates",
      label: "Got an audience? Affiliates, this way",
    },
    signIn: siteConfig.founderUrl,
  },
  affiliates: {
    role: "affiliate",
    other: {
      href: "/founders",
      label: "Building something? Founders, this way",
    },
    signIn: siteConfig.affiliateUrl,
  },
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type State = "idle" | "sending" | "done";

export function Invite({ audience }: { audience: Audience }) {
  const copy = COPY[audience];
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state === "sending") return;
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    if (!EMAIL.test(email)) {
      setError("That doesn’t look like an email yet.");
      return;
    }
    setError("");
    setState("sending");
    try {
      const res = await fetch("/api/invite", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          role: copy.role,
          website: String(data.get("website") ?? ""),
        }),
      });
      if (!res.ok) {
        const { error: code } = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(code ?? "failed");
      }
      setSentTo(email);
      setState("done");
    } catch (err) {
      setState("idle");
      setError(
        err instanceof Error && err.message === "invalid-email"
          ? "That doesn’t look like an email yet."
          : err instanceof Error && err.message === "slow-down"
            ? "That’s a lot of tries. Give it a minute."
            : "Couldn’t send that. Try again, or write to support@proovd.co.",
      );
    }
  };

  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <a className={styles.home} href="/" aria-label="Proovd home">
          <img
            src="/assets/proovd-logo.svg"
            alt=""
            width={497}
            height={103}
            decoding="async"
          />
        </a>
      </header>

      <section className={styles.body} aria-labelledby="invite-title">
        <h1 id="invite-title" className={styles.title}>
          Proovd is currently <span className={styles.mark}>invite only</span>{" "}
          for {audience}.
        </h1>
        <p className={styles.lede}>
          We’re not being pretentious, I promise. We just want to guarantee the
          best experience possible.
        </p>

        {state === "done" ? (
          <div className={styles.done} role="status">
            <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.tick}>
              <path d="M5 12.5l4.2 4.2L19 7" />
            </svg>
            <p>
              <strong>You’re on the list.</strong> We’ll email{" "}
              <span className={styles.addr}>{sentTo}</span> when your invite is
              ready.
            </p>
          </div>
        ) : (
          <form
            className={styles.form}
            onSubmit={onSubmit}
            noValidate
            data-state={state}
          >
            <label className={styles.hidden} htmlFor="invite-email">
              Your email
            </label>
            <input
              id="invite-email"
              className={styles.field}
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@email.com"
              required
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "invite-error" : undefined}
              onInput={() => error && setError("")}
            />
            {/* a honeypot: hidden from people, filled in by bots */}
            <input
              className={styles.trap}
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
            />
            <button
              className={styles.go}
              type="submit"
              disabled={state === "sending"}
            >
              {state === "sending" ? "Sending…" : "Request my invite"}
            </button>
            {error && (
              <p id="invite-error" className={styles.error} role="alert">
                {error}
              </p>
            )}
          </form>
        )}

        <nav className={styles.more} aria-label="Elsewhere">
          <a href={copy.other.href}>{copy.other.label}</a>
          <a href={copy.signIn}>Already invited? Sign in</a>
        </nav>
      </section>
    </main>
  );
}
