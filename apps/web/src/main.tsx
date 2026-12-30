// Must stay first: it has to run before any schema is created.
import "./zod-config.ts";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, ScrollRestoration } from "react-router";
import { RouterProvider } from "react-router/dom";
import { countVisits } from "./analytics.ts";
import { App, everyScreenReady, screenReady } from "./app.tsx";
import { welcomeBack } from "./screens/welcome-back.ts";
import { homeScreen } from "./state/home-screen.ts";
import { saveAppOnDevice } from "./state/saved-app.ts";
import { theme } from "./state/theme.ts";
import { firstFont } from "./ui/first-font.ts";
import { letTapsThroughTransitions } from "./ui/tap-through.ts";
import "./styles.css";

const LOAD_OTHER_SCREENS_AFTER = 1_500;

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root");
theme.restore();
homeScreen.listen();
letTapsThroughTransitions();
void welcomeBack();
const router = createBrowserRouter([
  {
    path: "*",
    element: (
      <>
        <App />
        <ScrollRestoration />
      </>
    ),
  },
]);
await Promise.all([firstFont(), screenReady(window.location.pathname)]);
createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
setTimeout(() => void everyScreenReady(), LOAD_OTHER_SCREENS_AFTER);
countVisits(import.meta.env.VERCEL_ENV);
if (import.meta.env.PROD) void saveAppOnDevice();
