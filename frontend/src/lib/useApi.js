import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';

/** Fetches a GET endpoint and re-fetches when path/params change. */
export function useApi(path, params, { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const key = JSON.stringify(params || {});
  const ctrl = useRef(null);

  const load = useCallback(async () => {
    if (!enabled || !path) return;
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    setLoading(true);
    try {
      setData(await api(path, { params: JSON.parse(key), signal: ctrl.current.signal }));
      setError(null);
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [path, key, enabled]);

  useEffect(() => { load(); return () => ctrl.current?.abort(); }, [load]);

  return { data, error, loading, reload: load, setData };
}
