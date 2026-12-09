import { expect, test } from "@playwright/test";
import { siteConfig } from "../lib/site-config";

/** The loader lifts only once every asset is in; give a cold build room. */
async function waitForHero(page: import("@playwright/test").Page) {
  await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 20_000 });
  await expect(page.locator("[data-hero]")).toHaveAttribute("data-ready", "");
}

test("landing page loads: 200, lang=en, title, <main>, single h1", async ({
  page,
}) => {
  const response = await page.goto("/");

  expect(response?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveTitle(siteConfig.defaultTitle);
  await expect(page.locator("main")).toBeAttached();
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1")).toHaveText(
    "Don’t grow old finding your first user",
  );
});

test("the loader reaches 100%, lifts, and hands the photo to the hero", async ({
  page,
}) => {
  await page.goto("/");
  await waitForHero(page);
  await expect(page.locator("[data-loader-count]")).toHaveText("100%");
  // it waited for everything below the fold too: every section asset had
  // arrived by the time it lifted
  const missing = await page.evaluate(() => {
    const want = [
      "/ci/photo-1.webp",
      "/ci/photo-5.webp",
      "/guides/atlas.webp",
      "/guides/cabinet.js",
      "/pricing/sky.webp",
      "/videos/hiw-1.avif",
      "/videos/hiw-4.avif",
    ];
    const got = performance
      .getEntriesByType("resource")
      .filter((e) => (e as PerformanceResourceTiming).responseEnd > 0)
      .map((e) => new URL(e.name).pathname);
    return want.filter((w) => !got.includes(w));
  });
  expect(missing).toEqual([]);
  const photo = page.locator("[data-hero-photo]");
  await expect(photo).toHaveAttribute("src", /^blob:|\/assets\/hero-/);
  expect(
    await photo.evaluate((img: HTMLImageElement) => img.naturalWidth),
  ).toBeGreaterThan(0);
});

// "The text never goes onto his face, at any screen size": hero.tsx checks
// every word, the logo and the button against his measured silhouette and
// publishes the verdict as data-clear.
const SIZES = [
  [320, 568],
  [375, 553],
  [390, 844],
  [430, 932],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1000, 1000],
  [1250, 1000],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
  [2560, 1080],
  [1920, 600],
] as const;

for (const [width, height] of SIZES) {
  test(`type stays off his face at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await waitForHero(page);
    await expect(page.locator("[data-hero]")).toHaveAttribute(
      "data-clear",
      "true",
    );
  });
}

/** Scroll a section's chapter to the top of the screen. */
async function scrollToChapter(
  page: import("@playwright/test").Page,
  selector: string,
) {
  await page.evaluate((sel) => {
    const chapter = document
      .querySelector(sel)
      ?.closest<HTMLElement>("[data-chapter]");
    if (!chapter) throw new Error(`no chapter for ${sel}`);
    window.scrollTo(0, chapter.getBoundingClientRect().top + window.scrollY);
  }, selector);
}

test("the navbar stays away over the hero and arrives once you scroll past", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await waitForHero(page);
  const nav = page.locator("[data-nav]");
  await expect(nav).not.toHaveAttribute("data-active", /.*/);
  await expect(
    page.locator("[data-nav] nav").getByRole("link", { name: "Jump in" }),
  ).toBeHidden();
  await expect(page.locator("[data-hero-logo]")).toBeVisible();
  await expect(page.locator("[data-nav-logo]")).toBeHidden();

  await page.evaluate(() => window.scrollTo(0, window.innerHeight * 0.45));
  await expect(nav).toHaveAttribute("data-active", "");
  await expect(page.locator("[data-nav-logo]")).toBeVisible();
  await expect(
    page.locator("[data-nav] nav").getByRole("link", { name: "Jump in" }),
  ).toBeVisible();

  await scrollToChapter(page, "#statement");
  await expect(page.locator("html")).toHaveAttribute("data-nav-theme", "dark");
  await scrollToChapter(page, "#how-it-works");
  await expect(page.locator("html")).toHaveAttribute("data-nav-theme", "light");

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(nav).not.toHaveAttribute("data-active", /.*/);
});

test("each section plays its entrance when it arrives", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await waitForHero(page);

  // Statement: the reveal plays by itself; every letter lands as text, and
  // the line under it rises into place.
  await scrollToChapter(page, "#statement");
  await expect
    .poll(() =>
      page
        .locator("#statement [data-ch]")
        .evaluateAll((ls) => ls.every((l) => l.getAttribute("data-s") === "4")),
    )
    .toBe(true);
  await expect
    .poll(() =>
      page
        .locator("#statement p .rwi")
        .last()
        .evaluate((w) => getComputedStyle(w).transform),
    )
    .toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);

  // How it works: the cards slide in and the first one plays; it is a
  // carousel again — ←/→ (like a drag) move it to the last card.
  await scrollToChapter(page, "#how-it-works");
  await expect
    .poll(() =>
      page
        .locator("#how-it-works .hiw-card")
        .first()
        .locator("video")
        .first()
        .evaluate((v: HTMLVideoElement) => v.currentTime),
    )
    .toBeGreaterThan(0);
  await expect
    .poll(() =>
      page
        .locator("#how-it-works .hiw-card")
        .last()
        .evaluate((c) => getComputedStyle(c).opacity),
    )
    .toBe("1");
  await page.locator("#how-it-works .hiw__viewport").focus();
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(450);
  }
  await expect(
    page.locator("#how-it-works .hiw-card").nth(3),
  ).not.toHaveAttribute("aria-hidden", /.*/);

  // Customer intelligence: once its middle is on screen the story plays and
  // the page holds — scrolling down waits — until it has reached its
  // headline and charts; then the page scrolls again. No "Sample data".
  await page.evaluate(() => {
    const f = document.getElementById("ci-frame");
    if (f)
      window.scrollBy(
        0,
        f.getBoundingClientRect().top +
          f.offsetHeight / 2 -
          window.innerHeight / 2,
      );
  });
  await expect
    .poll(() =>
      page
        .locator("#ci .nc")
        .evaluateAll((cs) =>
          cs.some((c) => Number(getComputedStyle(c).opacity) > 0.5),
        ),
    )
    .toBe(true);
  await page.waitForTimeout(700); // let it ease the scene to the middle
  const held = await page.evaluate(() => window.scrollY);
  await page.mouse.move(700, 450);
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(400);
  expect(
    Math.abs((await page.evaluate(() => window.scrollY)) - held),
  ).toBeLessThan(4);
  await expect(page.locator("#ci-title")).toContainText(
    "Customer sentiment analysis built in,",
  );
  await expect(page.locator("#ci-title")).toContainText(
    "because a lot happens during your campaign",
  );
  await expect
    .poll(
      () =>
        page
          .locator("#ci-title .w")
          .last()
          .evaluate((w) => getComputedStyle(w).opacity),
      { timeout: 15_000 },
    )
    .toBe("1");
  await expect(page.locator("#ci")).not.toContainText("Sample data");
  await page.waitForTimeout(2500); // the charts finish; the hold lets go
  await page.mouse.wheel(0, 400);
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(held + 100);

  // Guides: the words, then the cabinet rises into place; every drawer is
  // on screen.
  await scrollToChapter(page, "#guides");
  await expect(page.locator("#cabinet-art")).toHaveAttribute("data-ready", "");
  await expect(page.locator("html")).not.toHaveAttribute(
    "data-cabinet-entry",
    /.*/,
  );
  await expect
    .poll(
      () =>
        page
          .locator(".gd-cabinet")
          .evaluate((f) => Number(getComputedStyle(f).opacity)),
      { timeout: 10_000 },
    )
    .toBeGreaterThan(0.99);
  await page.waitForTimeout(700);
  const offscreen = await page.locator(".drawer-target").evaluateAll(
    (bs) =>
      bs.filter((b) => {
        const r = b.getBoundingClientRect();
        return (
          r.left < 0 ||
          r.top < 0 ||
          r.right > window.innerWidth ||
          r.bottom > window.innerHeight
        );
      }).length,
  );
  expect(offscreen).toBe(0);

  // Pricing: the card grows in with the scroll, then fills: the CTA (to
  // the founder form) arrives, in line with the title.
  await scrollToChapter(page, "#pricing");
  await expect(page.locator("#pricing-title")).toBeVisible();
  const cta = page
    .locator("#pricing")
    .getByRole("link", { name: /Start Campaign/ });
  await expect(cta).toHaveAttribute("href", siteConfig.founderInvite);
  await expect
    .poll(() => cta.evaluate((a) => Number(getComputedStyle(a).opacity)), {
      timeout: 10_000,
    })
    .toBeGreaterThan(0.99);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const a = document.querySelector("#pricing [data-pm='cta']");
        const t = document.getElementById("pricing-title");
        if (!a || !t) return 99;
        return Math.abs(
          a.getBoundingClientRect().left - t.getBoundingClientRect().left,
        );
      }),
    )
    .toBeLessThan(2);

  // FAQ: the headline types out and the first thread plays.
  await scrollToChapter(page, "#faq");
  await expect(page.locator("#faq .ttl")).toHaveAttribute(
    "aria-label",
    "Quick questions",
  );
  await expect(
    page.locator("#faq .stage .thread.on .b.me").first(),
  ).toBeVisible();

  // The footer at the very end.
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  await expect(page.locator("[data-footer]")).toBeInViewport();
});

test.describe("on a phone", () => {
  test.use({
    viewport: { width: 390, height: 664 },
    isMobile: true,
    hasTouch: true,
  });

  test("scrolls natively, steps How it works one card per swipe", async ({
    page,
  }) => {
    await page.goto("/");
    await waitForHero(page);
    // the owner's order: How it works, the visuals (Guides), How payments
    // work, then Customer intelligence
    const order = await page.evaluate(() =>
      ["#how-it-works", "#guides", "#payments", "#ci"].map(
        (s) =>
          document.querySelector(s)?.getBoundingClientRect().top ?? Number.NaN,
      ),
    );
    expect(order[0]).toBeLessThan(order[1]);
    expect(order[1]).toBeLessThan(order[2]);
    expect(order[2]).toBeLessThan(order[3]);
    // nothing on the page makes a touch scroll wait for JavaScript
    const cdp = await page.context().newCDPSession(page);
    const blocking = async () => {
      const out: string[] = [];
      for (const expression of ["window", "document"]) {
        const o = await cdp.send("Runtime.evaluate", { expression });
        const l = await cdp.send("DOMDebugger.getEventListeners", {
          objectId: o.result.objectId as string,
        });
        for (const x of l.listeners) {
          if (/^(touchmove|wheel)$/.test(x.type) && !x.passive)
            out.push(x.type);
        }
      }
      return out;
    };
    expect(await blocking()).toEqual([]);

    // How it works: a sideways swipe moves exactly one card; an up/down
    // one leaves the row alone (the browser scrolls the page)
    await scrollToChapter(page, "#how-it-works");
    const swipe = (fromX: number, toX: number, dy = 0) =>
      page.evaluate(
        ([a, b, d]) => {
          const vp = document.querySelector(".hiw__viewport");
          const card = vp?.querySelector(".hiw-card");
          if (!vp || !card) throw new Error("no carousel");
          const y = vp.getBoundingClientRect().top + 200;
          const ev = (type: string, x: number, yy: number) =>
            card.dispatchEvent(
              new PointerEvent(type, {
                pointerId: 7,
                pointerType: "touch",
                isPrimary: true,
                clientX: x,
                clientY: yy,
                bubbles: true,
              }),
            );
          ev("pointerdown", a, y);
          for (let i = 1; i <= 6; i++) {
            ev("pointermove", a + ((b - a) * i) / 6, y + (d * i) / 6);
          }
          ev("pointerup", b, y + d);
        },
        [fromX, toX, dy],
      );
    const front = () =>
      page
        .locator("#how-it-works .hiw-card")
        .evaluateAll((cs) =>
          cs.findIndex((c) => !c.hasAttribute("aria-hidden")),
        );
    // the row has stopped moving (two reads of its transform 300ms apart
    // agree) — under load (headless, software WebGL, parallel workers) a
    // fixed wait can catch it mid-slide, and GSAP's lag smoothing stretches
    // a 0.55s slide over seconds
    const settled = async () => {
      const read = () =>
        page.evaluate(
          () =>
            getComputedStyle(document.querySelector(".hiw__track") as Element)
              .transform,
        );
      await expect
        .poll(
          async () => {
            const a = await read();
            await page.waitForTimeout(300);
            return a === (await read());
          },
          { timeout: 10_000 },
        )
        .toBe(true);
    };
    await expect.poll(front).toBe(0);
    // the Guides cabinet (next section) starts its WebGL engine while this
    // one is on screen; in headless Chrome that is software and blocks the
    // page for a moment — let it finish before timing swipes
    await expect(page.locator("#cabinet-art")).toHaveAttribute(
      "data-ready",
      "",
      { timeout: 20_000 },
    );
    await page.waitForTimeout(500);
    for (let k = 1; k <= 3; k++) {
      await swipe(320, 120);
      await expect.poll(front, { timeout: 10_000 }).toBe(k);
      await settled();
    }
    await swipe(320, 120); // past the last card: stays
    await settled();
    expect(await front()).toBe(3);
    await swipe(80, 300); // back one
    await expect.poll(front, { timeout: 10_000 }).toBe(2);
    await settled();
    await swipe(200, 210, -260); // mostly vertical: not a card swipe
    await settled();
    expect(await front()).toBe(2);
    expect(await blocking()).toEqual([]);
  });
});

test("proovd.co is the full page, indexable; /test is gone", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator('meta[name="robots"]')).not.toHaveAttribute(
    "content",
    /noindex/,
  );
  const gone = await page.goto("/test");
  expect(gone?.status()).toBe(404);
});

test("the invite pages take an email and confirm it", async ({ page }) => {
  await page.goto("/affiliates");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Proovd is currently invite only for affiliates.",
  );
  await page.goto("/founders");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Proovd is currently invite only for founders.",
  );
  const email = page.getByLabel("Your email");
  const send = page.getByRole("button", { name: "Request my invite" });
  await email.fill("not-an-email");
  await send.click();
  await expect(page.locator("#invite-error")).toContainText(
    "doesn’t look like",
  );
  await email.fill("e2e.founder@example.com");
  await send.click();
  await expect(page.getByRole("status")).toContainText(
    "You’re on the list. We’ll email e2e.founder@example.com",
  );
});

test("emits SEO metadata and structured data in the production HTML", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    siteConfig.description,
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);

  const ld = await page
    .locator('script[type="application/ld+json"]')
    .first()
    .textContent();
  const graph = JSON.parse(ld ?? "{}")["@graph"] ?? [];
  const types = graph.map((n: { "@type": string }) => n["@type"]);
  expect(types).toContain("Organization");
  expect(types).toContain("WebSite");
});
