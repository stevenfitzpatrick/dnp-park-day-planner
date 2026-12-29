import { Navigate, Route, Routes } from "react-router";
import { AboutScreen } from "./screens/about.tsx";
import { NowScreen } from "./screens/now.tsx";
import { PlaygroundScreen } from "./screens/playground.tsx";
import { Shell } from "./screens/shell.tsx";
import { TodayScreen } from "./screens/today.tsx";
import { TripScreen } from "./screens/trip.tsx";
import { TripProvider } from "./state/trip-context.tsx";

export function App() {
  return (
    <TripProvider>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/app" element={<NowScreen />} />
          <Route path="/today" element={<TodayScreen />} />
          <Route path="/trip" element={<TripScreen />} />
          <Route path="/playground" element={<PlaygroundScreen />} />
          <Route path="/about" element={<AboutScreen />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Route>
      </Routes>
    </TripProvider>
  );
}
