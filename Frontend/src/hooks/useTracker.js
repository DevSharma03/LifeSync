import { useCallback, useEffect, useRef, useState } from "react";
import api from "../api/client";

const cacheKey = (key) => `tracker_cache_${key}`;
const readCache = (key) => {
  try {
    const v = localStorage.getItem(cacheKey(key));
    return v === null ? undefined : JSON.parse(v);
  } catch {
    return undefined;
  }
};
const writeCache = (key, data) => {
  try {
    localStorage.setItem(cacheKey(key), JSON.stringify(data));
  } catch {}
};

/** Server-backed tracker state. Returns [data, setData, { loading, error, saving }]. */
export default function useTracker(key, defaultValue, { debounceMs = 800 } = {}) {
  const [data, setDataState] = useState(defaultValue);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const timer = useRef(null);
  const latest = useRef(defaultValue);
  const dirty = useRef(false);
  const defRef = useRef(defaultValue);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    setSaving(true);
    try {
      await api.put(`/api/tracker/${key}`, { data: latest.current });
      setError(null);
    } catch (e) {
      setError(e.response?.data?.message || "Could not save. Changes are kept on this device.");
    } finally {
      setSaving(false);
    }
  }, [key]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get(`/api/tracker/${key}`)
      .then((res) => {
        if (cancelled || dirty.current) return;
        const d = res.data?.data ?? defRef.current;
        latest.current = d;
        setDataState(d);
        writeCache(key, d);
        setError(null);
      })
      .catch((e) => {
        if (cancelled) return;
        const cached = readCache(key);
        if (cached !== undefined && !dirty.current) {
          latest.current = cached;
          setDataState(cached);
        }
        setError(e.response?.data?.message || "Could not reach the server. Showing saved copy.");
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
      flush(); // save pending edits on unmount
    };
  }, [key, flush]);

  const setData = useCallback(
    (next) => {
      const value = typeof next === "function" ? next(latest.current) : next;
      latest.current = value;
      dirty.current = true;
      setDataState(value);
      writeCache(key, value);
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, debounceMs);
    },
    [key, flush, debounceMs]
  );

  return [data, setData, { loading, error, saving }];
}
