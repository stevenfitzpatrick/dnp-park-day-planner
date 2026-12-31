import { type CSSProperties, useSyncExternalStore } from "react";
import greenFigure from "../assets/scene/duellist-green.svg";
import greenArm from "../assets/scene/duellist-green-arm.svg";
import redFigure from "../assets/scene/duellist-red.svg";
import redArm from "../assets/scene/duellist-red-arm.svg";
import blueBurst from "../assets/scene/firework-blue.svg";
import goldBurst from "../assets/scene/firework-gold.svg";
import pinkBurst from "../assets/scene/firework-pink.svg";
import type { ClosedMood } from "../state/park-hours.ts";
import { useSeason } from "../state/season.ts";
import { resortWeather, type Weather } from "../state/weather.ts";
import { Landmark } from "./landmark.tsx";
import { WeatherBehind, WeatherInFront } from "./scene-weather.tsx";

type SceneStyle = CSSProperties & Record<`--${string}`, string | number>;
type Star = { x: number; y: number; size: number; delay: number };

const castleStars: Star[] = [
  { x: 32.6, y: 21.9, size: 20, delay: 3 },
  { x: 58.7, y: 15.2, size: 16, delay: 19 },
  { x: 19.8, y: 43.8, size: 18, delay: 35 },
];

const skyStars: Star[] = [
  { x: 66, y: 18, size: 13, delay: 27 },
  { x: 76, y: 30, size: 12, delay: 11 },
];

const shootingStars: SceneStyle[] = [
  { left: "30%", top: "6%", rotate: "14deg", "--delay": "7s" },
  { left: "82%", top: "4%", rotate: "163deg", "--delay": "37s" },
];

const bursts = {
  gold: { "--burst": `url("${goldBurst}")`, "--spark": "#ffd36e" },
  pink: { "--burst": `url("${pinkBurst}")`, "--spark": "#ff9fce" },
  blue: { "--burst": `url("${blueBurst}")`, "--spark": "#8fe3ff" },
};
type Firework = { x: number; y: number; size: number; delay: number; colour: keyof typeof bursts };

const nightFireworks: Firework[] = [
  { x: 25.3, y: 37, size: 176, delay: 44, colour: "gold" },
  { x: 71, y: 30.5, size: 198, delay: 44.9, colour: "pink" },
  { x: 86.3, y: 59.6, size: 118, delay: 45.7, colour: "blue" },
];
const encoreFireworks: Firework[] = [
  { x: 5, y: 30, size: 150, delay: 46.7, colour: "blue" },
  { x: 49, y: 24, size: 190, delay: 47.6, colour: "gold" },
  { x: 13, y: 50, size: 140, delay: 48.6, colour: "pink" },
  { x: 80, y: 27, size: 190, delay: 49.3, colour: "gold" },
  { x: 33, y: 27, size: 170, delay: 49.9, colour: "pink" },
  { x: 62, y: 36, size: 160, delay: 50.3, colour: "blue" },
];

function Fireworks({ shells, className = "" }: { shells: Firework[]; className?: string }) {
  return shells.map(({ x, y, size, delay, colour }) => {
    const style: SceneStyle = {
      ...bursts[colour],
      left: `${x}%`,
      top: `${y}%`,
      "--size": size,
      "--delay": `${delay}s`,
    };
    return <span key={delay} className={`firework ${className}`} style={style} />;
  });
}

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

const carpetDust: SceneStyle[] = [
  { left: "0%", top: "62%", "--size": 14, "--delay": "0s" },
  { left: "8%", top: "84%", "--size": 10, "--delay": "0.5s" },
  { left: "-4%", top: "74%", "--size": 11, "--delay": "1s" },
];

function FlyingCarpet() {
  return (
    <div className="@container absolute inset-0">
      <div className="carpet">
        <div className="carpet-swoop">
          {carpetDust.map((style) => (
            <span key={style.left} className="carpet-dust" style={style} />
          ))}
          <span className="carpet-rug" />
          <div className="carpet-boy">
            <span className="carpet-arm" />
          </div>
        </div>
      </div>
    </div>
  );
}

const snores: SceneStyle[] = [
  { left: "57%", top: "31%", "--size": 54, "--delay": "0s" },
  { left: "62.5%", top: "19%", "--size": 74, "--delay": "0.7s" },
  { left: "70%", top: "5%", "--size": 96, "--delay": "1.4s" },
];

function Snores() {
  return snores.map((style) => (
    <span key={style.left} className="snore" style={style}>
      z
    </span>
  ));
}

const nightWindows = [
  { x: 23.8, y: 260.3, width: 5.7 },
  { x: -109.7, y: 87.8, width: 7.8 },
  { x: 105.9, y: 115.1, width: 8.3 },
  { x: -59.7, y: 134.6, width: 7.8 },
  { x: 50.3, y: 77.5, width: 7.8 },
  { x: -28.5, y: 225.6, width: 8.9 },
  { x: 179.5, y: 65.7, width: 8.9 },
  { x: -109.7, y: 132.8, width: 7.8 },
  { x: 50.3, y: 127.9, width: 7.8 },
  { x: -182.8, y: 71.5, width: 9.3 },
  { x: -0.9, y: 159, width: 6.7 },
];

function CastleAtNight() {
  return (
    <>
      {nightWindows.map(({ x, y, width }, order) => {
        const style: SceneStyle = {
          "--x": x,
          "--y": y,
          "--width": width,
          "--delay": `${order * 8 - 80}s`,
        };
        return <span key={`${x} ${y}`} className="castle-window" style={style} />;
      })}
      <span className="drawbridge" />
    </>
  );
}

type SceneProps = { home: boolean; mood?: ClosedMood | undefined };

export function LiveScene({ home, mood }: SceneProps) {
  const weather = useSyncExternalStore(resortWeather.subscribe, resortWeather.current);
  return <Scene home={home} mood={mood} weather={weather} />;
}

function restWhenOffScreen(scene: HTMLElement | null) {
  if (!scene) return;
  const observer = new IntersectionObserver((entries) => {
    scene.toggleAttribute("data-off-screen", entries.at(-1)?.isIntersecting === false);
  });
  observer.observe(scene);
  return () => observer.disconnect();
}

export function Scene({ home, mood, weather }: SceneProps & { weather?: Weather }) {
  const visitors = home && mood !== "sleeping";
  const season = useSeason();
  const known = weather?.status === "known" ? weather : null;
  return (
    <div
      ref={restWhenOffScreen}
      aria-hidden="true"
      data-mood={mood}
      data-windy={known?.windy ?? false}
      className="scene absolute inset-0 -z-10"
    >
      <div className="castle-frame">
        <Sparkles stars={castleStars} />
      </div>
      {mood === "opening-soon" && <span className="scene-dawn" />}
      <div className="@container absolute inset-x-0 top-0 bottom-(--horizon)">
        <Sparkles stars={skyStars} />
        <span className="moon" />
        {shootingStars.map((style) => (
          <span key={style.left} className="shooting-star" style={style} />
        ))}
        {known && <WeatherBehind {...known} />}
      </div>
      {mood !== "sleeping" && (
        <div className="castle-frame">
          <Fireworks shells={nightFireworks} />
          <Fireworks shells={encoreFireworks} className="firework-encore" />
        </div>
      )}
      {home && <Landmark visitors={visitors} />}
      <div className="castle-frame scene-castle">
        <CastleAtNight />
        {season && <span className="castle-decorations" data-season={season.theme} />}
        {mood === "sleeping" && <Snores />}
      </div>
      {visitors && (
        <>
          <Duel />
          <FlyingCarpet />
        </>
      )}
      <div className="scene-hills" />
      {known && <WeatherInFront {...known} />}
    </div>
  );
}
