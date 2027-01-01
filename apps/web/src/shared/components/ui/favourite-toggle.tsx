import { Toggle, ToggleIcon } from "@ui-sdk/react/toggle";
import { Star } from "lucide-react";

const burst = Array.from({ length: 11 }, (_, i) => {
  const angle = (2 * Math.PI * i) / 11;
  const distance = 24 + ((i * 7) % 16);
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    size: 0.3 + (i % 3) * 0.12,
  };
});
const STAR = "M0-10 2.6-3.3 9.7-3.1 4.2 1.4 6.1 8.3 0 4.3-6.1 8.3-4.2 1.4-9.7-3.1-2.6-3.3Z";

export function FavouriteToggle({
  name,
  pressed,
  celebrating,
  onCelebrated,
  onChange,
}: {
  name: string;
  pressed: boolean;
  /** Only while a ride has just been starred, so the others load quietly. */
  celebrating: boolean;
  onCelebrated: () => void;
  onChange: (pressed: boolean) => void;
}) {
  return (
    <Toggle
      aria-label={`Favourite ${name}`}
      pressed={pressed}
      onPressedChange={(next) => onChange(next)}
      onAnimationEnd={({ animationName }) => {
        if (animationName === "favourite-burst") onCelebrated();
      }}
      data-celebrating={celebrating}
      className="favourite-star relative grid size-[44px] shrink-0 place-items-center rounded-full text-field hover:bg-paper data-pressed:text-star"
    >
      <ToggleIcon className="grid">
        <Star size={26} strokeWidth={1.9} className="star fill-none" />
      </ToggleIcon>
      <span aria-hidden="true" className="shooting" />
      <svg aria-hidden="true" viewBox="-44 -44 88 88" className="burst">
        {burst.map(({ x, y, size }) => (
          <path key={x} d={STAR} transform={`translate(${x} ${y}) scale(${size})`} />
        ))}
      </svg>
    </Toggle>
  );
}
