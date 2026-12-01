// Streak + "practised today" from the backend. Every tutor action is logged
// server-side, so this just reads it. Refreshes when the screen regains focus.
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from '@/services/api';

export type FrenchProgress = {
  today:           string;
  practicedToday:  boolean;
  activitiesToday: number;
  streak:          number;
  bestStreak:      number;
  totalDays:       number;
  last7:           { date: string; practiced: boolean; activities: number }[];
};

export function useFrenchProgress() {
  const [progress, setProgress] = useState<FrenchProgress | null>(null);
  const [loading,  setLoading]  = useState(true);

  const refresh = useCallback(async () => {
    try { setProgress(await api.get<FrenchProgress>('/french-ai/progress')); }
    catch { /* offline / not migrated — cards fall back to a neutral state */ }
    finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  return { progress, loading, refresh };
}
