// The admin side, loaded by admin.html. Its screens are named in app.manifest.json (adminViews).
//
//   opened for the collection                    →  how every asset's page looks, and the types
//   opened for one asset type (productId)        →  how that type's page differs
//   /types/:productId                            →  one type, from the list
//   /settings                                    →  the general settings, even while a type is open
import { useEffect } from "react";
import { HashRouter, Routes, Route } from "react-router-dom";
import * as SL from "@proveanything/smartlinks";
import manifest from "../public/app.manifest.json";
import { AppProviders, AppInitialization } from "./App";
import { useAdminContext } from "./hooks/useAdminContext";
import { SettingsPage } from "./pages/admin/SettingsPage";
import { TypePage } from "./pages/admin/TypePage";

const Home = () => {
  const { productId } = useAdminContext();
  return productId ? <TypePage /> : <SettingsPage />;
};

const AdminRoutes = () => {
  // Theme and the SmartLinks API
  AppInitialization();
  const { go } = useAdminContext();

  // Let the host (Studio, the assistant) open a screen by name without reloading the page.
  useEffect(() => {
    try {
      return SL.adminViews.onNavigate(manifest.adminViews as never, (to: { path: string }) => go(to.path));
    } catch {
      return undefined; // an SDK without admin views: the host reloads the frame instead
    }
  }, [go]);

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/types/:productId" element={<TypePage />} />
      {/* An address this app doesn't know: its first screen, not a dead end. */}
      <Route path="*" element={<Home />} />
    </Routes>
  );
};

export const AdminApp = () => (
  <AppProviders>
    <HashRouter>
      <AdminRoutes />
    </HashRouter>
  </AppProviders>
);
