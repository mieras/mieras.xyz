/**
 * Umami click tracking for the whole site.
 *
 * Why not Umami's own `data-umami-event` on links: Umami then cancels the
 * click and sets `location.href` itself after tracking, which is a full page
 * load and skips the ClientRouter transition. Here we only call
 * `umami.track()` (sent with keepalive) and let the click go on as normal.
 *
 * Events (no personal data, only paths and link labels):
 * - `data-track="name"` on a link: that event, with `data-track-*` as data
 *   (e.g. spotify: { song, artist, from })
 * - `data-track-*` without `data-track`: extra data on the events below
 *   (e.g. position: "contact" on the homepage contact links, "statement"
 *   and "what-you-get" on the links in those texts, "menu" on the menu)
 * - nav:      internal link to another page { to, from, label }
 * - outbound: link to another site { url, from }
 * - email:    mailto link { from }
 * - copy:     company detail copied { field, position, from }, sent by
 *   Main.astro after a successful copy; never the copied value itself
 * - work:     project opened in the homepage carousel { project, from }, sent
 *   by WorkCarousel.astro
 *
 * Page views and the route people take come from Umami itself: it follows
 * the History API, so ClientRouter navigations are counted as page views.
 */

type Umami = { track: (name: string, data?: object) => void };

export function track(name: string, data: Record<string, string>) {
    (window as unknown as { umami?: Umami }).umami?.track(name, data);
}

const label = (el: HTMLElement) =>
    (el.getAttribute("aria-label") || el.textContent || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 60);

function onClick(event: MouseEvent) {
    if (event.defaultPrevented || event.button > 1) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const link = target.closest<HTMLAnchorElement>("a[href]");
    if (!link) return;

    const from = location.pathname;

    const data: Record<string, string> = { from };
    for (const [key, value] of Object.entries(link.dataset)) {
        if (key.startsWith("track") && key !== "track" && value) {
            const name = key.slice(5);
            data[name.charAt(0).toLowerCase() + name.slice(1)] = value;
        }
    }

    const custom = link.dataset.track;
    if (custom) {
        track(custom, data);
        return;
    }

    const href = link.getAttribute("href") ?? "";
    if (href.startsWith("mailto:")) {
        track("email", data);
        return;
    }

    let url: URL;
    try {
        url = new URL(link.href);
    } catch {
        return;
    }
    if (!url.protocol.startsWith("http")) return;

    if (url.origin !== location.origin) {
        track("outbound", { ...data, url: url.hostname + url.pathname });
        return;
    }

    // Same page (#hash, copy buttons with href="#"): not a navigation
    if (url.pathname === from) return;
    track("nav", { ...data, to: url.pathname, label: label(link) });
}

// Bubble phase on <html>: after GSAP Draggable, which stops the click that ends
// a marquee drag, and before ClientRouter, which cancels clicks on `document`.
// <html> itself survives page transitions, so one listener is enough.
document.documentElement.addEventListener("click", onClick);
