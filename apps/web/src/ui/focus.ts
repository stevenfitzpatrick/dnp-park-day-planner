/** Use as a `ref` on whatever should take focus when an action brings it on screen. */
export function focusOnMount(element: HTMLElement | null) {
  element?.focus();
}

/** After a failed submit, take people to the first thing to fix. Call once errors are on screen. */
export function focusFirstError(form: HTMLFormElement) {
  form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
}
