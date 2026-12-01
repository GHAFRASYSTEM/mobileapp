// Shows the "turn on notifications" sheet when a screen gains focus and the
// member hasn't enabled notifications yet.
import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useNotifications, type NudgeReason } from '@/context/NotificationContext';

export function useNotificationNudge(reason: NudgeReason) {
  const { nudge } = useNotifications();
  useFocusEffect(useCallback(() => { nudge(reason); }, [nudge, reason]));
}
