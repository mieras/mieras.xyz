/*
 * Pixel Icon Library (HackerNoon, MIT) as CSS mask images.
 * Set iconVars as an inline style on a wrapper; use the variables with
 * `mask: var(--icon-check) center / contain no-repeat` on a pseudo-element
 * with `background: currentColor`, so the icon takes the text colour.
 */
import check from "@hackernoon/pixel-icon-library/icons/SVG/regular/check.svg?raw";
import chevronDown from "@hackernoon/pixel-icon-library/icons/SVG/regular/chevron-down.svg?raw";
import chevronUp from "@hackernoon/pixel-icon-library/icons/SVG/regular/chevron-up.svg?raw";
import times from "@hackernoon/pixel-icon-library/icons/SVG/regular/times.svg?raw";

const toUrl = (svg: string) =>
    `url("data:image/svg+xml,${encodeURIComponent(svg.trim())}")`;

export const iconVars = [
    `--icon-check: ${toUrl(check)}`,
    `--icon-chevron-down: ${toUrl(chevronDown)}`,
    `--icon-chevron-up: ${toUrl(chevronUp)}`,
    `--icon-close: ${toUrl(times)}`,
].join("; ");
