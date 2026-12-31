import type { ReactNode } from "react";
import type { ClosedMood } from "../state/park-hours.ts";
import { LiveScene, Scene } from "./scene.tsx";

const sizes = {
  home: "min-h-[350px] phone:has-[[data-season-tag]]:min-h-[386px] pb-[216px] [--landmark:67px] [--castle-x:calc(100%_-_var(--castle-width)_+_64px)] [--castle:190px] [--hills:960px] [--horizon:150px] desk:min-h-[520px] desk:pb-[calc(var(--horizon)*0.54_+_var(--landmark)_+_6px)] desk:[--landmark:186px] desk:[--castle-x:min(50%_-_var(--castle-width)/2_+_18rem,100%_-_var(--castle-width)_+_120px)] desk:[--castle:405px] desk:[--hills:1440px] desk:[--horizon:240px]",
  page: "pb-(--horizon) mb-6 desk:mb-10 min-h-[176px] [--castle-x:calc(100%_-_var(--castle-width)_+_44px)] [--castle:128px] [--hills:760px] [--horizon:96px] desk:min-h-[256px] desk:[--castle-x:min(50%_-_var(--castle-width)/2_+_24rem,100%_-_var(--castle-width)_+_60px)] desk:[--castle:225px] desk:[--hills:1080px] desk:[--horizon:130px]",
};

export function Hero({
  size,
  liveWeather = true,
  mood,
  children,
}: {
  size: keyof typeof sizes;
  liveWeather?: boolean;
  mood?: ClosedMood | undefined;
  children: ReactNode;
}) {
  const home = size === "home";
  return (
    <div
      className={`gutter relative text-white [--castle-width:calc(var(--castle)*860/594)] ${sizes[size]}`}
    >
      {liveWeather ? <LiveScene home={home} mood={mood} /> : <Scene home={home} />}
      <div className="space-y-1 pt-3 desk:max-w-[36rem] desk:space-y-2 desk:pt-8">{children}</div>
    </div>
  );
}

export function PageTitle({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Hero size="page">
      <h1 tabIndex={-1} className="pr-24 font-bold text-3xl desk:text-5xl">
        {title}
      </h1>
      {children && <p className="pr-28 text-pretty desk:pr-0">{children}</p>}
      {action && <div className="pt-1">{action}</div>}
    </Hero>
  );
}

export function PageBody({ children }: { children: ReactNode }) {
  return <div className="gutter space-y-4 pb-8 desk:space-y-6 desk:pb-12">{children}</div>;
}
