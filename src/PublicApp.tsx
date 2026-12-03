// The public side, loaded by index.html. No admin code is imported here, so none of it ships to the public.
import { HashRouter } from "react-router-dom";
import { AppProviders, AppInitialization } from "./App";
import { VisitorRoutes } from "./pages/VisitorRoutes";

const PublicRoutes = () => {
  // Theme and the SmartLinks API
  AppInitialization();
  return <VisitorRoutes />;
};

export const PublicApp = () => (
  <AppProviders>
    <HashRouter>
      <main className="min-h-screen bg-background">
        <PublicRoutes />
      </main>
    </HashRouter>
  </AppProviders>
);
