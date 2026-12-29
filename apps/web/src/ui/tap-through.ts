/**
 * While a view transition plays, the browser gives every click to the root element, so the control
 * under the finger never hears it. This ends the transition early and passes the click on.
 */
export function letTapsThroughTransitions() {
  const root = document.documentElement;
  document.addEventListener("click", async (event) => {
    if (event.target !== root) return;
    const transition = document.activeViewTransition;
    transition?.skipTransition();
    await transition?.finished;
    const tapped = document.elementFromPoint(event.clientX, event.clientY);
    if (tapped && tapped !== root) tapped.dispatchEvent(new MouseEvent("click", event));
  });
}
