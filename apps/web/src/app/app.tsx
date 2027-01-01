import { AppProviders } from "./providers.tsx";
import { AppRoutes } from "./routes.tsx";

export function App() {
  return (
    <AppProviders>
      <AppRoutes />
    </AppProviders>
  );
}
