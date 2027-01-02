import { useId } from "react";

const sparkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;

export function AddedMark({ size, className }: { size: number; className?: string }) {
  const orb = useId();
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={`shrink-0 overflow-visible ${className ?? ""}`}
    >
      <radialGradient id={orb} cx="35%" cy="30%" r="80%">
        <stop offset="0" className="[stop-color:var(--color-orb-light)]" />
        <stop offset="1" className="[stop-color:var(--color-orb-deep)]" />
      </radialGradient>
      <circle cx="20" cy="20" r="16" fill={`url(#${orb})`} />
      <path
        d="M13 21l5 5 10-11"
        fill="none"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-sun"
      />
      <path d={sparkle(36, 6, 6)} className="fill-star" />
      <path d={sparkle(40, 18, 3)} className="fill-sunset-middle" />
      <path d={sparkle(28, -1, 2.5)} className="fill-sunset-start" />
      <circle cx="7" cy="33" r="1.8" className="fill-star" />
      <circle cx="12" cy="39" r="1.2" className="fill-sunset-middle" />
    </svg>
  );
}
