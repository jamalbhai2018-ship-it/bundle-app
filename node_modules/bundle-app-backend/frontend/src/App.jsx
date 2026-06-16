import { Routes, Route, Navigate } from "react-router-dom";
import BundlesPage from "./pages/BundlesPage";
import BundleEditPage from "./pages/BundleEditPage";
import AnalyticsPage from "./pages/AnalyticsPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/bundles" replace />} />
      <Route path="/bundles" element={<BundlesPage />} />
      <Route path="/bundles/new" element={<BundleEditPage />} />
      <Route path="/bundles/:id/edit" element={<BundleEditPage />} />
      <Route path="/analytics" element={<AnalyticsPage />} />
    </Routes>
  );
}
