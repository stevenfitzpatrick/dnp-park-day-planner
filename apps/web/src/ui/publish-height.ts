import type { RefCallback } from "react";

/** Lets styles elsewhere on the page follow the height of something that is pinned in place. */
export const publishHeight =
  (property: `--${string}`): RefCallback<HTMLElement> =>
  (element) => {
    if (!element) return;
    const page = document.documentElement.style;
    const observer = new ResizeObserver(() =>
      page.setProperty(property, `${element.offsetHeight}px`),
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      page.removeProperty(property);
    };
  };
