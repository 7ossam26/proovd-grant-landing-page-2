import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// jsdom doesn't implement the browser APIs client components commonly touch on
// mount (matchMedia, ResizeObserver/IntersectionObserver, document.fonts).
// Stub them so the full page renders in unit tests. matchMedia reports
// prefers-reduced-motion = true so every motion effect takes its short-circuit
// path — the loader lands straight on 100%, no motion runs.
vi.stubGlobal("matchMedia", (query: string) => ({
  matches: query.includes("prefers-reduced-motion"),
  media: query,
  onchange: null,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  dispatchEvent: () => false,
}));

class ObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
vi.stubGlobal("ResizeObserver", ObserverStub);
vi.stubGlobal("IntersectionObserver", ObserverStub);

if (!window.scrollTo) {
  vi.stubGlobal("scrollTo", () => {});
}

// FontFaceSet isn't in jsdom; the reveal effects race document.fonts.ready.
if (!("fonts" in document)) {
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { ready: Promise.resolve(), check: () => true },
  });
}
