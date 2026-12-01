// context/FrenchAIContext.tsx
//
// Single shared state for the whole French AI feature: current CEFR level
// and the tutor config (levels + roleplay scenes), fetched once. Every
// screen under app/(standalone)/frenchAI/ reads/writes level from here —
// no more passing it via route params or props.

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { type CefrLevel, type TutorConfig } from '@/hooks/useFrenchAI/types';
import {useConfig} from '@/hooks/useFrenchAI/useConfig';

export const LEVEL_ORDER: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
export const LEVEL_STORAGE_KEY = 'ghafra.frenchLevel';

/** Saved level, shared by the Learn tab and every tutor screen. */
export async function loadSavedLevel(): Promise<CefrLevel> {
  try {
    const v = await AsyncStorage.getItem(LEVEL_STORAGE_KEY);
    return LEVEL_ORDER.includes(v as CefrLevel) ? (v as CefrLevel) : 'A1';
  } catch { return 'A1'; }
}

export function saveLevel(level: CefrLevel) {
  AsyncStorage.setItem(LEVEL_STORAGE_KEY, level).catch(() => {});
}

interface FrenchAIContextValue {
  level: CefrLevel;
  setLevel: (l: CefrLevel) => void;
  cycleLevel: () => void;
  config: TutorConfig | null;
  configLoading: boolean;
  configError: string | null;
  reloadConfig: () => void;
}

const FrenchAIContext = createContext<FrenchAIContextValue | null>(null);

export function FrenchAIProvider({ children }: { children: React.ReactNode }) {
  const [level, setLevelState] = useState<CefrLevel>('A1');

  useEffect(() => { loadSavedLevel().then(setLevelState); }, []);

  const setLevel = useCallback((l: CefrLevel) => { setLevelState(l); saveLevel(l); }, []);
  const { config, loading: configLoading, error: configError, reload: reloadConfig } = useConfig();

  const cycleLevel = useCallback(() => {
    setLevelState(prev => {
      const next = LEVEL_ORDER[(LEVEL_ORDER.indexOf(prev) + 1) % LEVEL_ORDER.length];
      saveLevel(next);
      return next;
    });
  }, []);

  return (
    <FrenchAIContext.Provider
      value={{ level, setLevel, cycleLevel, config, configLoading, configError, reloadConfig }}
    >
      {children}
    </FrenchAIContext.Provider>
  );
}

export function useFrenchAIContext() {
  const ctx = useContext(FrenchAIContext);
  if (!ctx) throw new Error('useFrenchAIContext must be used within FrenchAIProvider');
  return ctx;
}