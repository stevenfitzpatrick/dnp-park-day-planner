import type { ReactNode } from "react";
import type { Sky } from "../state/weather.ts";

const rays = [0, 45, 90, 135, 180, 225, 270, 315];
const columns = [11, 16, 21];

function Sun() {
  return (
    <g className="fill-sun stroke-sun">
      <circle cx="16" cy="16" r="6" stroke="none" />
      <g className="weather-turn" strokeWidth="2.4" strokeLinecap="round">
        {rays.map((angle) => (
          <path key={angle} d="M16 6.5V3.5" transform={`rotate(${angle} 16 16)`} />
        ))}
      </g>
    </g>
  );
}

function Moon() {
  return (
    <path
      className="weather-rock fill-sun"
      d="M19.5 5.5a10.5 10.5 0 1 0 7.6 15.2A9 9 0 0 1 19.5 5.5Z"
    />
  );
}

function Cloud() {
  return (
    <path
      className="weather-drift fill-current"
      d="M10 21a5 5 0 0 1-.6-9.96A7 7 0 0 1 22.7 11.6 4.75 4.75 0 0 1 22.5 21Z"
    />
  );
}

function Falling({ children }: { children: (x: number) => ReactNode }) {
  return columns.map((x) => (
    <g key={x} className="weather-fall">
      {children(x)}
    </g>
  ));
}

const drop = (length: number) => (x: number) => (
  <path className="stroke-rain" strokeWidth="2.2" strokeLinecap="round" d={`M${x} 24v${length}`} />
);
const flake = (x: number) => <circle className="fill-current" cx={x} cy="26" r="1.7" />;

function drawing(sky: Sky, isDay: boolean): ReactNode {
  const light = isDay ? <Sun /> : <Moon />;
  switch (sky) {
    case "clear":
      return light;
    case "partly-cloudy":
      return (
        <>
          <g transform="translate(9 -1) scale(.72)">{light}</g>
          <g transform="translate(-1 6)">
            <Cloud />
          </g>
        </>
      );
    case "cloudy":
      return (
        <g transform="translate(-1.5 2) scale(1.1)">
          <Cloud />
        </g>
      );
    case "fog":
      return (
        <>
          <g transform="translate(0 -1)">
            <Cloud />
          </g>
          <g className="stroke-current" strokeWidth="2.2" strokeLinecap="round">
            <path className="weather-drift" d="M8 24h16" />
            <path className="weather-drift [animation-delay:-3s]" d="M11 28.5h11" />
          </g>
        </>
      );
    case "drizzle":
      return (
        <>
          <Falling>{drop(1.5)}</Falling>
          <Cloud />
        </>
      );
    case "rain":
      return (
        <>
          <Falling>{drop(4)}</Falling>
          <Cloud />
        </>
      );
    case "icy-rain":
      return (
        <>
          <Falling>{(x) => (x === 16 ? flake(x) : drop(4)(x))}</Falling>
          <Cloud />
        </>
      );
    case "snow":
      return (
        <>
          <Falling>{flake}</Falling>
          <Cloud />
        </>
      );
    case "thunder":
      return (
        <>
          <Cloud />
          <path className="weather-glow fill-sun" d="M17.5 17 12 24.5h3.5L14 31l6.5-8.5H17Z" />
        </>
      );
  }
}

export function WeatherIcon({ sky, isDay }: { sky: Sky; isDay: boolean }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="weather-icon size-[32px] shrink-0"
    >
      {drawing(sky, isDay)}
    </svg>
  );
}
