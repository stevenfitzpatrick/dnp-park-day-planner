import { Navigate, Route, Routes } from "react-router";
import { AboutScreen } from "./screens/about.tsx";
import { NowScreen } from "./screens/now.tsx";
import { PlaygroundScreen } from "./screens/playground.tsx";
import { RidesScreen } from "./screens/rides.tsx";
import { Shell } from "./screens/shell.tsx";
import { SignInScreen } from "./screens/sign-in.tsx";
import { TodayScreen } from "./screens/today.tsx";
import { BookingDraftProvider } from "./screens/trip/booking-draft.tsx";
import { TripScreen } from "./screens/trip.tsx";
import { WelcomeScreen } from "./screens/welcome.tsx";
import { WhatsNextPreview } from "./screens/whats-next-preview.tsx";
import { TripProvider } from "./state/trip-context.tsx";

export function App() {
  return (
    <TripProvider>
      <BookingDraftProvider>
        <Routes>
          <Route element={<Shell />}>
            <Route path="/app" element={<NowScreen />} />
            <Route path="/looks" element={<WhatsNextPreview />} />
            <Route path="/today" element={<TodayScreen />} />
            <Route path="/rides" element={<RidesScreen />} />
            <Route path="/trip" element={<TripScreen />} />
            <Route path="/playground" element={<PlaygroundScreen />} />
            <Route path="/welcome" element={<WelcomeScreen step="visit" />} />
            <Route path="/welcome/people" element={<WelcomeScreen step="people" />} />
            <Route path="/welcome/stay" element={<WelcomeScreen step="stay" />} />
            <Route path="/welcome/bookings" element={<WelcomeScreen step="bookings" />} />
            <Route path="/sign-in" element={<SignInScreen />} />
            <Route path="/about" element={<AboutScreen />} />
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Route>
        </Routes>
      </BookingDraftProvider>
    </TripProvider>
  );
}
