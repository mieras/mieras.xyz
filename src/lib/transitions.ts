/**
 * GSAP leave/enter hooks for Astro <ClientRouter /> (laag 3, TRANSITIONS.md).
 * Leave runs while the next page loads; enter runs after the swap.
 * Returning the tween lets the router wait until the animation finishes.
 */
import gsap from "gsap";
import { onLeave, onEnter } from "./page-transitions";
import type Lenis from "lenis";

onLeave(({ container }) => {
    const lenis = (window as unknown as { lenis?: Lenis }).lenis;
    lenis?.stop();
    if (!container) return;
    return gsap.to(container, {
        autoAlpha: 0,
        y: -24,
        duration: 0.35,
        ease: "power2.in",
    });
});

// Hide the new page right after the swap, before the browser paints it.
// Without this the fresh DOM shows at full opacity for a frame until
// astro:page-load runs the enter tween: that is the visible "tick".
const ENTER_FROM = { autoAlpha: 0, y: 24 };
const reducedMotion = () =>
    matchMedia("(prefers-reduced-motion: reduce)").matches;

document.addEventListener("astro:after-swap", () => {
    if (reducedMotion()) return;
    const page = document.querySelector<HTMLElement>("[data-page]");
    if (page) gsap.set(page, ENTER_FROM);
});

onEnter(({ container, type }) => {
    if (!container) return;
    // fromTo: after a navigation the page is already hidden by after-swap,
    // on the first load it starts hidden here.
    return gsap.fromTo(container, ENTER_FROM, {
        autoAlpha: 1,
        y: 0,
        duration: type === "initial" ? 0.6 : 0.45,
        ease: "power2.out",
        clearProps: "transform,opacity,visibility",
    });
});
