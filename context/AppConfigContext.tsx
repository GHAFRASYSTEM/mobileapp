// context/AppConfigContext.tsx
//
// App-wide feature switches controlled from the admin dashboard
// (Dashboard → App Settings). Cached on the device so the right tabs show
// instantly on launch, then refreshed from the backend on launch and every
// time the app comes back to the foreground.

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '@/services/api';

export type AppConfig = {
  card_section_enabled: boolean;
};

const DEFAULTS: AppConfig = {
  card_section_enabled: true,
};

const CACHE_KEY = 'ghafra.appConfig.v1';

type Ctx = AppConfig & { loaded: boolean; refresh: () => Promise<void> };

const AppConfigContext = createContext<Ctx>({ ...DEFAULTS, loaded: false, refresh: async () => {} });

export function AppConfigProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<AppConfig>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const remote = await api.get<Partial<AppConfig>>('/settings');
      const next = { ...DEFAULTS, ...remote };
      setConfig(next);
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify(next)).catch(() => {});
    } catch {
      // Offline or backend down — keep cached/default values
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(CACHE_KEY)
      .then(raw => { if (raw) setConfig({ ...DEFAULTS, ...JSON.parse(raw) }); })
      .catch(() => {})
      .finally(refresh);

    const sub = AppState.addEventListener('change', s => { if (s === 'active') refresh(); });
    return () => sub.remove();
  }, [refresh]);

  return (
    <AppConfigContext.Provider value={{ ...config, loaded, refresh }}>
      {children}
    </AppConfigContext.Provider>
  );
}

export function useAppConfig() {
  return useContext(AppConfigContext);
}
