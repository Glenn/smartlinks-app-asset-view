// =============================================================================
// The asset's page as an embedded component: Portal mounts it as an asset type's start screen when someone
// scans a tag, and hands it the collection, the type (productId) and the asset (proofId). The same page
// index.html shows, with no frame.
//
// Its styles are containers.css, scoped to the wrapper class below (vite.config.container.ts), so they touch
// nothing of the host's. Colours and fonts come from the host's theme tokens.
// =============================================================================
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, UNSAFE_LocationContext, UNSAFE_NavigationContext } from 'react-router-dom';
import { useHostLanguage } from '../i18n';
import { VisitorRoutes } from '../pages/VisitorRoutes';
import type { SmartLinksContainerProps } from './types';
import './styles.css';

// Its own QueryClient, so its reads never collide with the host's.
const containerQueryClient = new QueryClient();

/**
 * The page reads who it is for from its router's address, so it gets a MemoryRouter of its own, seeded with
 * what the host handed in. react-router-dom is shared with the host, so the parent's location and navigation
 * context are reset first: otherwise this would be a router inside a router, which throws.
 */
export const PublicContainer: React.FC<SmartLinksContainerProps> = (props) => {
  const { collectionId, appId, productId, proofId, lang, className } = props;
  const search = new URLSearchParams();
  if (collectionId) search.set('collectionId', collectionId);
  if (appId) search.set('appId', appId);
  if (productId) search.set('productId', productId);
  if (proofId) search.set('proofId', proofId);
  if (lang) search.set('lang', lang);
  const address = `/?${search.toString()}`;

  const ready = useHostLanguage(lang);
  if (!ready) return null;
  return (
    // 'asset-view' here is the stylesheet's wrapper class, not the app's id: it must stay the scope that
    // vite.config.container.ts gives containers.css, whatever the app is called.
    <div className={['asset-view', className].filter(Boolean).join(' ')}>
      <QueryClientProvider client={containerQueryClient}>
        <UNSAFE_LocationContext.Provider value={null as never}>
          <UNSAFE_NavigationContext.Provider value={null as never}>
            {/* Keyed by what it shows: a host that swaps the asset gets a fresh page, not a stale address. */}
            <MemoryRouter key={address} initialEntries={[address]}>
              <VisitorRoutes />
            </MemoryRouter>
          </UNSAFE_NavigationContext.Provider>
        </UNSAFE_LocationContext.Provider>
      </QueryClientProvider>
    </div>
  );
};
