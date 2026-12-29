// Must stay first: it has to run before any schema is created.
import "./zod-config.ts";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { countVisits } from "./analytics.ts";
import { App } from "./app.tsx";
import { theme } from "./state/theme.ts";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root");
theme.restore();
createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
countVisits(import.meta.env.VERCEL_ENV);
