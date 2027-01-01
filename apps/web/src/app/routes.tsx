import { Navigate, Route, Routes } from "react-router";
import { NowScreen } from "@/routes/now/now-page.tsx";
import { RidesScreen } from "@/routes/rides/rides-page.tsx";
import { Later, later } from "./later.tsx";
import { Shell } from "./layout/app-shell.tsx";

const aboutScreen = later(
  "about",
  async () => (await import("@/routes/about/about-page.tsx")).AboutScreen,
);
const playgroundScreen = later(
  "playground",
  async () => (await import("@/routes/playground/playground-page.tsx")).PlaygroundScreen,
);
const signInScreen = later(
  "sign-in",
  async () => (await import("@/routes/sign-in/sign-in-page.tsx")).SignInScreen,
);
const todayScreen = later(
  "today",
  async () => (await import("@/routes/today/today-page.tsx")).TodayScreen,
);
const tripScreen = later(
  "trip",
  async () => (await import("@/routes/trip/trip-page.tsx")).TripScreen,
);
const welcomeScreen = later(
  "welcome",
  async () => (await import("@/routes/welcome/welcome-page.tsx")).WelcomeScreen,
);

const laterScreens = [
  todayScreen,
  tripScreen,
  welcomeScreen,
  signInScreen,
  aboutScreen,
  playgroundScreen,
];

export const screenReady = async (pathname: string) =>
  laterScreens.find(({ name }) => name === pathname.split("/")[1])?.isReady();

export const everyScreenReady = () => Promise.all(laterScreens.map(({ isReady }) => isReady()));

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route path="/app" element={<NowScreen />} />
        <Route path="/today" element={<Later screen={todayScreen} given={{}} />} />
        <Route path="/rides" element={<RidesScreen />} />
        <Route path="/trip" element={<Later screen={tripScreen} given={{}} />} />
        <Route path="/playground" element={<Later screen={playgroundScreen} given={{}} />} />
        <Route
          path="/welcome"
          element={<Later screen={welcomeScreen} given={{ step: "visit" }} />}
        />
        <Route
          path="/welcome/people"
          element={<Later screen={welcomeScreen} given={{ step: "people" }} />}
        />
        <Route
          path="/welcome/stay"
          element={<Later screen={welcomeScreen} given={{ step: "stay" }} />}
        />
        <Route
          path="/welcome/bookings"
          element={<Later screen={welcomeScreen} given={{ step: "bookings" }} />}
        />
        <Route path="/sign-in" element={<Later screen={signInScreen} given={{}} />} />
        <Route path="/about" element={<Later screen={aboutScreen} given={{}} />} />
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Route>
    </Routes>
  );
}
