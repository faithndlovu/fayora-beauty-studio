import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

const SiteContext = createContext(null);

const FALLBACK = {
  settings: { salon_name: 'FAYORA Beauty Studio', tagline: 'Hair, beauty & wellness, crafted with love.' },
  opening_hours: [],
  reviews: { average: 0, count: 0 },
};

/** Business details + opening hours, loaded once for the whole site. */
export function SiteProvider({ children }) {
  const [site, setSite] = useState(FALLBACK);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(null);

  const reload = () =>
    api('/site')
      .then((data) => { setSite(data); setError(null); })
      .catch((e) => setError(e.message))
      .finally(() => setLoaded(true));

  useEffect(() => { reload(); }, []);

  return <SiteContext.Provider value={{ ...site, loaded, error, reload }}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
