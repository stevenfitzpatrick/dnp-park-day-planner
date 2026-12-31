import { Navigate, Route, Routes } from "react-router";
import { Later, later } from "./screens/later.tsx";
import { NowScreen } from "./screens/now.tsx";
import { RidesScreen } from "./screens/rides.tsx";
import { Shell } from "./screens/shell.tsx";
import { BookingDraftProvider } from "./screens/trip/booking-draft.tsx";
import { TripProvider } from "./state/trip-context.tsx";

const aboutScreen = later("about", async () => (await import("./screens/about.tsx")).AboutScreen);
const playgroundScreen = later(
  "playground",
  async () => (await import("./screens/playground.tsx")).PlaygroundScreen,
);
const signInScreen = later(
  "sign-in",
  async () => (await import("./screens/sign-in.tsx")).SignInScreen,
);
const todayScreen = later("today", async () => (await import("./screens/today.tsx")).TodayScreen);
const tripScreen = later("trip", async () => (await import("./screens/trip.tsx")).TripScreen);
const welcomeScreen = later(
  "welcome",
  async () => (await import("./screens/welcome.tsx")).WelcomeScreen,
);

const testVisitorsScreen = import.meta.env.DEV
  ? later(
      "test-visitors",
      async () => (await import("./screens/test-visitors.tsx")).TestVisitorsScreen,
    )
  : null;

const laterScreens = [
  todayScreen,
  tripScreen,
  welcomeScreen,
  signInScreen,
  aboutScreen,
  playgroundScreen,
  ...(testVisitorsScreen ? [testVisitorsScreen] : []),
];

export const screenReady = async (pathname: string) =>
  laterScreens.find(({ name }) => name === pathname.split("/")[1])?.isReady();

export const everyScreenReady = () => Promise.all(laterScreens.map(({ isReady }) => isReady()));

export function App() {
  return (
    <TripProvider>
      <BookingDraftProvider>
        <Routes>
          <Route element={<Shell />}>
            <Route path="/app" element={<NowScreen />} />
            <Route path="/today" element={<Later screen={todayScreen} given={{}} />} />
            <Route path="/rides" element={<RidesScreen />} />
            <Route path="/trip" element={<Later screen={tripScreen} given={{}} />} />
            <Route path="/playground" element={<Later screen={playgroundScreen} given={{}} />} />
            {testVisitorsScreen && (
              <Route
                path="/test-visitors"
                element={<Later screen={testVisitorsScreen} given={{}} />}
              />
            )}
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
      </BookingDraftProvider>
    </TripProvider>
  );
}
