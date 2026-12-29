export function focusOnMount(element: HTMLElement | null) {
  element?.focus();
}

export function focusFirstError(form: HTMLFormElement) {
  form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
}
