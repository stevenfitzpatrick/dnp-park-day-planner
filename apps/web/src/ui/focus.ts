export function focusOnMount(element: HTMLElement | null) {
  element?.focus();
}

export function focusFirstError(form: HTMLFormElement) {
  form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
}

export function focusPageHeading() {
  document.querySelector<HTMLElement>("#main h1")?.focus({ preventScroll: true });
}

/** For a part of the page that a link leads to. The router does the scrolling. */
export const focusHeadingInside = (part: HTMLElement | null) =>
  part?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
