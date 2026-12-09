import { HERO_PHOTOS, PORTRAIT_QUERY } from "@/lib/hero-photo";

/**
 * What the loading screen shows first — the crank clip and the hero photo —
 * starts downloading from an inline script in <head> (app/layout.tsx), the
 * moment the HTML arrives, at high priority. Waiting for the loader's effect
 * meant waiting for hydration: on a slow line that was ~3s in, and by then
 * every below-the-fold download had been fired at once, so the crank (a
 * video, the lowest priority there is) sat behind ~1.5 MB and never showed.
 *
 * The crank doesn't wait for hydration at all: as soon as its 82 KB are in
 * and the DOM is parsed, the script puts it on the loader's <video> (from
 * a blob URL) and plays it — or, on a phone that refuses to play video (iOS
 * Low Power Mode), shows the same loop as an animated image. The loader
 * only waits on `takeEarlyCrank()` for its progress.
 *
 * It also makes a reload start at the hero (owner, 2026-12-09): the
 * browser would otherwise restore the old scroll position under the loader
 * (`history.scrollRestoration = "manual"`, then the top).
 *
 * Only the home page has a loader: elsewhere (the invite pages) it fetches
 * nothing.
 *
 * The script still respects what the loader respects: no crank under
 * prefers-reduced-motion or Save-Data, or where H.264 can't play. The
 * loader takes each piece once (`takeEarly*`) and does the work itself if
 * the script didn't.
 */

export const CRANK_SRC = "/assets/crank-load.mp4";
/** The same loop as an animated image, for phones that refuse to play any
 *  video (iOS Low Power Mode): 320×320, 16fps — fetched only then. */
export const CRANK_STILL_SRC = "/assets/crank-load.webp";

/** Fired on window as the loader lifts (also `window.__proovdLoaded`). */
export const PAGE_LOADED = "proovd:loaded";

const q = JSON.stringify;
export const EARLY_SCRIPT = `(function(){try{if("scrollRestoration"in history)history.scrollRestoration="manual";if(!location.hash){window.scrollTo(0,0);addEventListener("load",function(){window.scrollTo(0,0)},{once:true})}}catch(x){}})();(function(){try{if(location.pathname!=="/")return;var w=window,d=document,m=function(x){return!!(w.matchMedia&&w.matchMedia(x).matches)},g=function(u){var p=fetch(u,{priority:"high"});p.catch(function(){});return p},e=w.__proovdEarly={};e.photo=g(m(${q(PORTRAIT_QUERY)})?${q(HERO_PHOTOS.portrait.src)}:${q(HERO_PHOTOS.landscape.src)});var c=navigator.connection,t=d.createElement("video");if(m("(prefers-reduced-motion: reduce)")||(c&&c.saveData)||!t.canPlayType||!(t.canPlayType('video/mp4; codecs="avc1.42E01E"')||t.canPlayType("video/mp4")))return;e.crank=g(${q(CRANK_SRC)}).then(function(r){if(!r.ok)throw 0;return r.blob()}).then(function(b){return new Promise(function(res){var go=function(){var v=d.querySelector("[data-loader] video"),i=d.querySelector("[data-loader] img");if(!v){res(false);return}v.muted=true;v.defaultMuted=true;v.preload="auto";v.src=URL.createObjectURL(new Blob([b],{type:"video/mp4"}));var s=function(){v.style.display="none";if(!i){res(true);return}if(!i.getAttribute("src")){i.onload=i.onerror=function(){res(true)};i.fetchPriority="high";i.src=${q(CRANK_STILL_SRC)};i.hidden=false}};v.addEventListener("error",s);var p=v.play();if(p&&p.then)p.then(function(){res(true)},function(x){if(x&&x.name==="AbortError")res(true);else s()});else res(true)};d.readyState==="loading"?d.addEventListener("DOMContentLoaded",go):go()})});e.crank.catch(function(){})}catch(x){}})();`;

type Early = { photo?: Promise<Response>; crank?: Promise<boolean> };

const early = () =>
  (window as Window & { __proovdEarly?: Early }).__proovdEarly;

/** The hero photo response the head script started — handed out once. */
export function takeEarlyPhoto(): Promise<Response> | undefined {
  const e = early();
  const p = e?.photo;
  if (e) delete e.photo;
  return p;
}

/** The head script's crank: resolves true once it is on screen (playing,
 *  or the animated image loaded), false or rejected if the loader must do
 *  it. The loader's below-the-fold downloads wait on it.
 *  Not handed out once like the photo — it is only an outcome, and a
 *  remounted loader (StrictMode) must not start the clip over. */
export function takeEarlyCrank(): Promise<boolean> | undefined {
  return early()?.crank;
}

/** Whether the loader has lifted (or there is none to wait for). */
export function pageLoaded() {
  return (
    (window as Window & { __proovdLoaded?: boolean }).__proovdLoaded === true ||
    !document.querySelector("[data-loader]")
  );
}
