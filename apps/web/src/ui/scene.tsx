import type { CSSProperties } from "react";

type Star = { x: number; y: number; size: number; every: number; delay: number };

const castleStars: Star[] = [
  { x: 32.6, y: 21.9, size: 20, every: 7, delay: -1 },
  { x: 39, y: 34.5, size: 14, every: 9, delay: -6.5 },
  { x: 58.7, y: 15.2, size: 16, every: 8, delay: -3 },
  { x: 64, y: 29.5, size: 14, every: 6, delay: -0.5 },
  { x: 73.8, y: 21.9, size: 22, every: 9, delay: -4.5 },
  { x: 79.1, y: 38.7, size: 16, every: 7, delay: -5 },
  { x: 19.8, y: 43.8, size: 18, every: 8, delay: -7 },
  { x: 88.4, y: 26.9, size: 14, every: 10, delay: -2 },
  { x: 91.3, y: 52.2, size: 18, every: 7, delay: -3 },
];

const skyStars: Star[] = [
  { x: 47, y: 14, size: 11, every: 8, delay: -2 },
  { x: 66, y: 18, size: 13, every: 9, delay: -7.5 },
  { x: 88, y: 16, size: 12, every: 7, delay: -4 },
];

const wideSkyStars: Star[] = [
  { x: 2, y: 22, size: 12, every: 9, delay: -5.5 },
  { x: 1.5, y: 68, size: 10, every: 7, delay: -1.5 },
  { x: 52, y: 78, size: 12, every: 8, delay: -6 },
  { x: 55, y: 36, size: 9, every: 10, delay: -3.5 },
  { x: 95, y: 30, size: 12, every: 8, delay: -0.5 },
  { x: 97, y: 74, size: 10, every: 9, delay: -8 },
];

function Sparkles({ stars, className = "" }: { stars: Star[]; className?: string }) {
  return stars.map(({ x, y, size, every, delay }) => {
    const style: CSSProperties & Record<`--${string}`, string | number> = {
      left: `${x}%`,
      top: `${y}%`,
      "--size": size,
      "--every": `${every}s`,
      "--delay": `${delay}s`,
    };
    return <span key={`${x} ${y}`} className={`sparkle ${className}`} style={style} />;
  });
}

export function Scene() {
  return (
    <div aria-hidden="true" className="scene absolute inset-0 -z-10">
      <div className="absolute inset-x-0 top-0 bottom-(--horizon)">
        <Sparkles stars={skyStars} />
        <Sparkles stars={wideSkyStars} className="hidden desk:block" />
      </div>
      <div className="scene-castle">
        <Sparkles stars={castleStars} />
      </div>
      <div className="scene-hills" />
    </div>
  );
}
