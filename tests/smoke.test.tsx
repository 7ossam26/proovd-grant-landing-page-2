import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AffiliatesInvite from "@/app/affiliates/page";
import FoundersInvite from "@/app/founders/page";
import Home from "@/app/page";
import { coverPlacement, HERO_PHOTOS, subjectLeft } from "@/lib/hero-photo";
import { siteConfig } from "@/lib/site-config";

describe("landing page smoke test", () => {
  it("renders the hero inside <main> with a single h1", () => {
    const { container } = render(<Home />);

    const main = container.querySelector("main");
    expect(main).toBeInTheDocument();

    const h1s = container.querySelectorAll("h1");
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent("Don’t grow old finding your first user");
    expect(main).toHaveTextContent("...our affiliates market while you build");

    const start = container.querySelector("[data-hero] a");
    expect(start).toHaveTextContent("Start");
    // invite only for now (owner): the calls to action lead to the
    // invite pages, not the app
    expect(start).toHaveAttribute("href", siteConfig.founderInvite);
    expect(container.querySelector("[data-hero-logo]")).toHaveAttribute(
      "alt",
      "Proovd",
    );
  });

  it("renders the sections under the hero, in order, one per chapter", () => {
    const { container } = render(<Home />);
    const chapters = [...container.querySelectorAll("main > [data-chapter]")];
    expect(container.querySelectorAll("main > *")).toHaveLength(
      chapters.length,
    );
    const ids = chapters.map((c) => {
      const el = c.firstElementChild;
      return el?.id || el?.getAttribute("aria-label");
    });
    expect(ids).toEqual([
      "Proovd",
      "statement",
      "how-it-works",
      "guides",
      "payments",
      "ci",
      "days",
      "pricing",
      "faq",
    ]);
    expect(chapters.map((c) => c.getAttribute("data-nav-theme"))).toEqual([
      "photo",
      "dark",
      "light",
      "light",
      "dark",
      "light",
      "light",
      "light",
      "light",
    ]);
    // the hero keeps the page's only h1; section titles are h2
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(container.querySelector("#statement h2")).toHaveAccessibleName(
      "Get your first users without upfront marketing spend.",
    );
    // the letters are separate spans, but the words read as plain text
    expect(container.querySelector("#statement h2")).toHaveTextContent(
      "Get your first users without upfront marketing spend.",
    );
    expect(container.querySelector("#ci")).toBeInTheDocument();
    expect(container.querySelector("#how-it-works h2")).toHaveTextContent(
      "How it works",
    );
    expect(container.querySelector("#guides h2")).toHaveTextContent(
      "I’m stuck on visuals",
    );
    expect(container.querySelectorAll("#how-it-works .hiw-card")).toHaveLength(
      4,
    );
  });

  it("has the sticky navbar and the footer, linking where the owner's masthead does", () => {
    const { container } = render(<Home />);
    const nav = container.querySelector("[data-nav]");
    expect(nav).toBeInTheDocument();
    const links = [...(nav?.querySelectorAll("nav a") ?? [])].map((a) => [
      a.textContent,
      a.getAttribute("href"),
    ]);
    expect(links).toEqual([
      ["Contact us", "mailto:support@proovd.co"],
      ["Got an audience?", siteConfig.affiliateInvite],
      ["Jump in", siteConfig.founderInvite],
    ]);
    // the wordmark that flies into the bar
    expect(nav?.querySelector("[data-nav-logo]")).toBeInTheDocument();
    const footer = container.querySelector("[data-footer]");
    expect(footer).toBeInTheDocument();
    // the owner's footer links (2026-12-09)
    const footerLinks = [...(footer?.querySelectorAll("nav a") ?? [])].map(
      (a) => [a.textContent, a.getAttribute("href")],
    );
    expect(footerLinks).toEqual([
      ["Sign up / Sign in", siteConfig.founderUrl],
      ["Acceptable Use Policy", "https://app.proovd.co/aup"],
      ["Fulfillment Policy", "https://app.proovd.co/fulfillment"],
      ["For Payment Processors", "https://app.proovd.co/safety"],
      ["For Content Creators", siteConfig.affiliateUrl],
      ["Terms of Service", "https://app.proovd.co/terms"],
      ["Refund Policy", "https://app.proovd.co/refunds"],
      ["Get in touch", "mailto:support@proovd.co"],
    ]);
  });

  it("covers the page with the loader, which starts at 0%", () => {
    const { container } = render(<Home />);
    expect(container.querySelector("[data-loader]")).toBeInTheDocument();
    expect(container.querySelector("[data-loader-count]")).toHaveTextContent(
      "0%",
    );
  });

  it("emits valid JSON-LD with Organization and WebSite nodes", () => {
    const { container } = render(<Home />);
    const script = container.querySelector(
      'script[type="application/ld+json"]',
    );
    expect(script).toBeInTheDocument();

    const graph = JSON.parse(script?.textContent ?? "{}");
    const types = (graph["@graph"] ?? []).map(
      (node: { "@type": string }) => node["@type"],
    );
    expect(types).toEqual(expect.arrayContaining(["Organization", "WebSite"]));
  });
});

describe("hero photo geometry", () => {
  it("covers the box, pinned right-top, zoomed and slid right", () => {
    // 1952×1202 is narrower than the 2560×1528 frame: height-bound cover,
    // then the owner's zoom about the top-right corner and slide right.
    const p = HERO_PHOTOS.landscape;
    const at = coverPlacement(p, 1952, 1202);
    expect(at.h).toBeCloseTo(1202 * p.zoom);
    expect(at.y).toBeCloseTo(0);
    expect(at.x).toBeCloseTo(1952 - at.w + p.shiftX * 1952);
    // still covers: no gap on either side
    expect(at.x).toBeLessThanOrEqual(0);
    expect(at.x + at.w).toBeGreaterThanOrEqual(1952);
  });

  it("finds his leftmost point inside a band, and nothing outside him", () => {
    const { edge } = HERO_PHOTOS.portrait;
    expect(subjectLeft(edge, 0, 0.4)).toBe(1); // the wall above his head
    expect(subjectLeft(edge, 0.6, 0.65)).toBeCloseTo(0.503);
    expect(subjectLeft(edge, 0.9, 0.93)).toBeCloseTo(0.335);
  });
});

describe("the invite pages", () => {
  it.each([
    ["founders", FoundersInvite, "/affiliates", siteConfig.founderUrl],
    ["affiliates", AffiliatesInvite, "/founders", siteConfig.affiliateUrl],
  ] as const)("/%s asks for an email", (who, Page, other, signIn) => {
    const { container, getByRole, getByLabelText } = render(<Page />);
    expect(getByRole("heading", { level: 1 })).toHaveTextContent(
      `Proovd is currently invite only for ${who}.`,
    );
    expect(container).toHaveTextContent("We’re not being pretentious");
    expect(getByLabelText("Your email")).toHaveAttribute("type", "email");
    expect(
      getByRole("button", { name: "Request my invite" }),
    ).toBeInTheDocument();
    expect(getByRole("link", { name: /this way/ })).toHaveAttribute(
      "href",
      other,
    );
    expect(
      getByRole("link", { name: "Already invited? Sign in" }),
    ).toHaveAttribute("href", signIn);
  });
});
