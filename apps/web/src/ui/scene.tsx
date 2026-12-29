import type { CSSProperties } from "react";
import greenFigure from "../assets/scene/duellist-green.svg";
import greenArm from "../assets/scene/duellist-green-arm.svg";
import redFigure from "../assets/scene/duellist-red.svg";
import redArm from "../assets/scene/duellist-red-arm.svg";

type SceneStyle = CSSProperties & Record<`--${string}`, string | number>;
type Star = { x: number; y: number; size: number; delay: number };

const castleStars: Star[] = [
  { x: 32.6, y: 21.9, size: 20, delay: 3 },
  { x: 58.7, y: 15.2, size: 16, delay: 19 },
  { x: 19.8, y: 43.8, size: 18, delay: 35 },
];

const skyStars: Star[] = [
  { x: 66, y: 18, size: 13, delay: 27 },
  { x: 88, y: 16, size: 12, delay: 11 },
];

const shootingStars: SceneStyle[] = [
  { left: "30%", top: "6%", rotate: "14deg", "--delay": "7s" },
  { left: "82%", top: "4%", rotate: "163deg", "--delay": "37s" },
];

function Sparkles({ stars }: { stars: Star[] }) {
  return stars.map(({ x, y, size, delay }) => {
    const style: SceneStyle = {
      left: `${x}%`,
      top: `${y}%`,
      "--size": size,
      "--delay": `${delay}s`,
    };
    return <span key={delay} className="sparkle" style={style} />;
  });
}

const greenStyle: SceneStyle = {
  "--figure": `url("${greenFigure}")`,
  "--arm": `url("${greenArm}")`,
  "--steps": "duel-green-steps",
  "--swings": "duel-green-swings",
  "--blade": "#3fdc6a",
};
const redStyle: SceneStyle = {
  "--figure": `url("${redFigure}")`,
  "--arm": `url("${redArm}")`,
  "--steps": "duel-red-steps",
  "--swings": "duel-red-swings",
  "--blade": "#ff4040",
};

function Duel() {
  return (
    <div className="duel">
      <div className="duellist" style={greenStyle}>
        <span className="duel-arm" />
      </div>
      <div className="-scale-x-100 absolute inset-0">
        <div className="duellist" style={redStyle}>
          <span className="duel-arm" />
        </div>
      </div>
      <span className="duel-spark" />
    </div>
  );
}

export function Scene({ duel }: { duel: boolean }) {
  return (
    <div aria-hidden="true" className="scene absolute inset-0 -z-10">
      <div className="@container absolute inset-x-0 top-0 bottom-(--horizon)">
        <Sparkles stars={skyStars} />
        {shootingStars.map((style) => (
          <span key={style.left} className="shooting-star" style={style} />
        ))}
      </div>
      <div className="scene-castle">
        <Sparkles stars={castleStars} />
      </div>
      {duel && <Duel />}
      <div className="scene-hills" />
    </div>
  );
}
