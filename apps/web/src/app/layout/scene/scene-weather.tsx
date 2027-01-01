import type { CSSProperties } from "react";
import type { Sky, Weather } from "@/features/weather/state/weather.ts";

type WeatherStyle = CSSProperties & Record<`--${string}`, string | number>;
type Falling = "drizzle" | "rain-far" | "rain-near" | "snow";
type Look = { clouds: number; gloom: number; falling: Falling[] };
type Known = Extract<Weather, { status: "known" }>;

const looks: Record<Sky, Look> = {
  clear: { clouds: 0, gloom: 0, falling: [] },
  "partly-cloudy": { clouds: 3, gloom: 0, falling: [] },
  cloudy: { clouds: 8, gloom: 0.4, falling: [] },
  fog: { clouds: 2, gloom: 0.3, falling: [] },
  drizzle: { clouds: 6, gloom: 0.35, falling: ["drizzle"] },
  rain: { clouds: 8, gloom: 0.55, falling: ["rain-far", "rain-near"] },
  "icy-rain": { clouds: 8, gloom: 0.5, falling: ["drizzle", "snow"] },
  snow: { clouds: 6, gloom: 0.3, falling: ["snow"] },
  thunder: { clouds: 8, gloom: 0.7, falling: ["rain-far", "rain-near"] },
};

const clouds: WeatherStyle[] = [
  { left: "80%", top: "26%", "--span": 1, "--pace": "38s" },
  { left: "52%", top: "8%", "--span": 0.8, "--pace": "46s" },
  { left: "32%", top: "44%", "--span": 0.7, "--pace": "52s" },
  { left: "66%", top: "-6%", "--span": 1.3, "--pace": "58s" },
  { left: "-6%", top: "-8%", "--span": 1.2, "--pace": "50s" },
  { left: "24%", top: "-10%", "--span": 1.1, "--pace": "44s" },
  { left: "90%", top: "-4%", "--span": 1.2, "--pace": "54s" },
  { left: "8%", top: "52%", "--span": 0.8, "--pace": "48s" },
];

const fallingClass: Record<Falling, string> = {
  drizzle: "falling falling-drizzle",
  "rain-far": "falling falling-rain-far",
  "rain-near": "falling falling-rain-near",
  snow: "falling falling-snow",
};

const leaves: WeatherStyle[] = [
  { top: "30%", "--delay": "0s", "--pace": "7s" },
  { top: "52%", "--delay": "2.6s", "--pace": "6s" },
  { top: "66%", "--delay": "4.1s", "--pace": "8s" },
  { top: "44%", "--delay": "5.3s", "--pace": "6.5s" },
];

const gusts: WeatherStyle[] = [
  { left: "48%", top: "30%", "--delay": "0s" },
  { left: "10%", top: "58%", "--delay": "2.4s" },
  { left: "70%", top: "62%", "--delay": "4.2s" },
];

export function WeatherBehind({ sky, isDay }: Known) {
  const look = looks[sky];
  const gloom: WeatherStyle = { opacity: look.gloom };
  return (
    <>
      <span className="scene-gloom" style={gloom} />
      {isDay && (sky === "clear" || sky === "partly-cloudy") && <span className="scene-sun" />}
      {sky === "thunder" && <span className="lightning" />}
      <div className="cloud-layer">
        {clouds.slice(0, look.clouds).map((style) => (
          <span key={style.left} className="scene-cloud" style={style} />
        ))}
      </div>
    </>
  );
}

export function WeatherInFront({ sky, windy }: Known) {
  return (
    <>
      {sky === "snow" && <span className="snowy-trees" />}
      {looks[sky].falling.map((kind) => (
        <span key={kind} className={fallingClass[kind]} />
      ))}
      {sky === "fog" && <span className="scene-fog" />}
      {windy && (
        <div className="@container absolute inset-0">
          {gusts.map((style) => (
            <span key={style.left} className="gust" style={style} />
          ))}
          {leaves.map((style) => (
            <span key={style.top} className="leaf" style={style} />
          ))}
        </div>
      )}
    </>
  );
}
