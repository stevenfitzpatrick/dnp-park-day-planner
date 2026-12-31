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
import { clickEffects } from "./ui/click-effects.ts";
import { firstFont } from "./ui/first-font.ts";
import { letTapsThroughTransitions } from "./ui/tap-through.ts";
import "./styles.css";

const whenIdle = window.requestIdleCallback ?? setTimeout;

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root");
theme.restore();
homeScreen.listen();
letTapsThroughTransitions();
clickEffects.listen();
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
whenIdle(() => void everyScreenReady());
countVisits(import.meta.env.VERCEL_ENV);
if (import.meta.env.PROD) void saveAppOnDevice();
