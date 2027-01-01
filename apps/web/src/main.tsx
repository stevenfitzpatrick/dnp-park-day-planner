// Must stay first: it has to run before any schema is created.
import "@/app/zod-config.ts";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, ScrollRestoration } from "react-router";
import { RouterProvider } from "react-router/dom";
import { countVisits } from "@/app/analytics.ts";
import { App } from "@/app/app.tsx";
import { everyScreenReady, screenReady } from "@/app/routes.tsx";
import { homeScreen } from "@/app/state/home-screen.ts";
import { saveAppOnDevice } from "@/app/state/saved-app.ts";
import { theme } from "@/app/state/theme.ts";
import { welcomeBack } from "@/app/welcome-back.ts";
import { firstFont } from "@/shared/utils/first-font.ts";
import { letTapsThroughTransitions } from "@/shared/utils/tap-through.ts";
import "@/shared/styles/index.css";

const whenIdle = window.requestIdleCallback ?? setTimeout;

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
whenIdle(() => void everyScreenReady());
countVisits(import.meta.env.VERCEL_ENV);
if (import.meta.env.PROD) void saveAppOnDevice();
