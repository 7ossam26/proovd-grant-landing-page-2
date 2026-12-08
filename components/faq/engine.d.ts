/** Renders the Founder FAQs into `root` (inside the `host` section) and
 *  wires its own listeners. Call once per page. */
export function mountFaq(options: {
  gsap: typeof import("gsap").gsap;
  host: HTMLElement;
  root: HTMLElement;
}): void;
