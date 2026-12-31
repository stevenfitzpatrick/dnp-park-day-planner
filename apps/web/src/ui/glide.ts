type Place = { x: number; y: number };

const LASTS = 600;

const moving = () => [...document.querySelectorAll<HTMLElement>("[data-glide]")];

const placesNow = () =>
  new Map(
    moving().map((element): [string | undefined, Place] => {
      const { left: x, top: y } = element.getBoundingClientRect();
      return [element.dataset.glide, { x, y }];
    }),
  );

const overtakers = (before: (string | undefined)[], after: (string | undefined)[]) =>
  after.filter((id, place) => {
    const wasAt = before.indexOf(id);
    return after.slice(place + 1).some((other) => {
      const otherWasAt = before.indexOf(other);
      return otherWasAt !== -1 && otherWasAt < wasAt;
    });
  });

const isNearScreen = (y: number) => y > -window.innerHeight / 2 && y < window.innerHeight * 1.5;

/**
 * Rearranges the page, then slides everything marked `data-glide` from its old place to its new one.
 * The browser would otherwise scroll to keep its own anchor still, part-way through the slide.
 */
export function glide(
  rearrange: () => void,
  { lead, delay = 0 }: { lead?: string; delay?: number } = {},
) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    rearrange();
    return;
  }
  document.documentElement.animate([{ overflowAnchor: "none" }, { overflowAnchor: "none" }], {
    duration: delay + LASTS,
  });
  const before = placesNow();
  rearrange();
  for (const element of moving())
    for (const animation of element.getAnimations())
      if (animation.id === "glide") animation.cancel();
  const after = placesNow();
  const leads = lead === undefined ? overtakers([...before.keys()], [...after.keys()]) : [lead];
  for (const element of moving()) {
    const id = element.dataset.glide;
    const [from, to] = [before.get(id), after.get(id)];
    if (!from || !to || (!isNearScreen(from.y) && !isNearScreen(to.y))) continue;
    const [x, y] = [from.x - to.x, from.y - to.y];
    if (x === 0 && y === 0) continue;
    const isLead = leads.includes(id);
    element.animate(
      [
        { transform: `translate(${x}px, ${y}px)` },
        ...(isLead ? [{ transform: `translate(${x / 2}px, ${y / 2}px) scale(1.03)` }] : []),
        { transform: "none" },
      ].map((frame) =>
        isLead ? { ...frame, zIndex: 1, backgroundColor: "var(--color-surface)" } : frame,
      ),
      { id: "glide", duration: LASTS, delay, easing: "ease-in-out", fill: "backwards" },
    );
  }
}
