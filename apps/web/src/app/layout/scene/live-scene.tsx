import { useSyncExternalStore } from "react";
import { useSeason } from "@/features/seasons/hooks/season.ts";
import { resortWeather } from "@/features/weather/state/weather.ts";
import { Scene, type SceneProps } from "./scene.tsx";

export function LiveScene(props: SceneProps) {
  const weather = useSyncExternalStore(resortWeather.subscribe, resortWeather.current);
  const season = useSeason();
  return <Scene {...props} weather={weather} season={season?.theme} />;
}

export function StaticScene(props: SceneProps) {
  const season = useSeason();
  return <Scene {...props} season={season?.theme} />;
}
