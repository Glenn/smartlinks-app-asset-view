// The public screens, the same whether this is the app's own page or a piece of a host's page. There is only
// one: the asset's page. Any address shows what it names, so an old or mistyped link is never a dead end.
import { Routes, Route } from 'react-router-dom';
import { AssetPage } from '@/pages/AssetPage';

export const VisitorRoutes = () => (
  <Routes>
    <Route path="*" element={<AssetPage />} />
  </Routes>
);
