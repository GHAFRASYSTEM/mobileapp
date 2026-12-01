// context/NotificationContext.tsx
//
// Everything push-related on the device:
//  • permission + Expo push token registration with the backend (re-registered
//    whenever the OS rotates the token, and on every foreground)
//  • Android notification channels (meetings / reminders / default)
//  • tap handling → opens the screen in data.route, including when the tap
//    launched the app from cold
//  • unread inbox count (header bell + app icon badge)
//  • a 'ghafra:notification' DeviceEventEmitter event so open screens (e.g.
//    attendance) can refresh the moment a relevant push arrives

import React, {
  createContext, useCallback, useContext, useEffect, useRef, useState,
} from 'react';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { AppState, DeviceEventEmitter, Linking, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/constants/Colors';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useAppConfig } from '@/context/AppConfigContext';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList:   true,
    shouldPlaySound:  true,
    shouldSetBadge:   true,
  }),
});

export const NOTIFICATION_EVENT = 'ghafra:notification';

type NotificationStatus = 'loading' | 'granted' | 'denied' | 'undetermined' | 'unavailable';

type NotificationContextType = {
  status:               NotificationStatus;
  fcmToken:             string | null;
  isEnabled:            boolean;
  unread:               number;
  requestPermission:    () => Promise<boolean>;
  disableNotifications: () => Promise<void>;
  refreshStatus:        () => Promise<void>;
  refreshUnread:        () => Promise<void>;
  setUnread:            (n: number) => void;
  /** Ask members with notifications off to turn them on (throttled). */
  nudge:                (reason: NudgeReason) => void;
};

export type NudgeReason = 'attendance' | 'explore' | 'learn' | 'news';

const NUDGE_COPY: Record<NudgeReason, { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; body: string }> = {
  attendance: { icon: 'location-outline',  title: 'Never miss check-in',      body: 'Get an alert the moment attendance opens at a meeting, plus a reminder if you forget to sign.' },
  explore:    { icon: 'compass-outline',   title: 'Stay in the loop',          body: 'Hear about events, housing, jobs and community news as soon as they’re posted.' },
  learn:      { icon: 'school-outline',    title: 'Keep your French streak',   body: 'A gentle daily reminder helps you practise a little every day.' },
  news:       { icon: 'newspaper-outline', title: 'Get GHAFRA news first',     body: 'Be notified when new announcements and updates are published.' },
};

const NUDGE_GAP_MS = 60_000;

const NotificationContext = createContext<NotificationContextType | null>(null);

async function ensureAndroidChannels() {
  if (Platform.OS !== 'android') return;
  await Promise.all([
    Notifications.setNotificationChannelAsync('default', {
      name: 'General', importance: Notifications.AndroidImportance.DEFAULT, sound: 'default',
    }),
    Notifications.setNotificationChannelAsync('meetings', {
      name: 'Meetings & attendance', importance: Notifications.AndroidImportance.HIGH,
      sound: 'default', vibrationPattern: [0, 250, 150, 250], lightColor: '#006B3F',
    }),
    Notifications.setNotificationChannelAsync('reminders', {
      name: 'Reminders (dues, French practice)', importance: Notifications.AndroidImportance.DEFAULT, sound: 'default',
    }),
  ]);
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { state } = useAuth();
  const { card_section_enabled } = useAppConfig();
  const router = useRouter();

  const [status,   setStatus]   = useState<NotificationStatus>('loading');
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [unread,   setUnreadState] = useState(0);
  const registering = useRef(false);
  const handledResponses = useRef(new Set<string>());
  const pendingRoute = useRef<string | null>(null);
  const [nudgeReason, setNudgeReason] = useState<NudgeReason | null>(null);
  const lastNudge = useRef(0);

  const authed = state.status === 'authenticated';

  // ── Unread badge ─────────────────────────────────────────────────────────
  const setUnread = useCallback((n: number) => {
    setUnreadState(n);
    Notifications.setBadgeCountAsync(n).catch(() => {});
  }, []);

  const refreshUnread = useCallback(async () => {
    try {
      const { unread: n } = await api.get<{ unread: number }>('/notifications/unread-count');
      setUnread(n);
    } catch { /* backend not migrated yet / offline */ }
  }, [setUnread]);

  // ── Register token with backend ──────────────────────────────────────────
  const sendToken = useCallback(async (token: string) => {
    setFcmToken(token);
    await api.post('/auth/fcm-token', { token, platform: Platform.OS as 'ios' | 'android' });
  }, []);

  const registerToken = useCallback(async () => {
    if (registering.current) return;
    registering.current = true;
    try {
      const { status: existing } = await Notifications.getPermissionsAsync();
      if (existing === 'denied')       { setStatus('denied');       return; }
      if (existing === 'undetermined') { setStatus('undetermined'); return; }

      await ensureAndroidChannels();
      if (!Device.isDevice) { setStatus('granted'); return; }

      const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
      const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
      if (!token) { setStatus('undetermined'); return; }

      setStatus('granted');
      await sendToken(token);
    } catch (err: any) {
      // Most common cause on Android: google-services.json missing from the build
      console.error('[Push] registration failed:', err?.message);
      setStatus(prev => (prev === 'loading' ? 'unavailable' : prev));
    } finally {
      registering.current = false;
    }
  }, [sendToken]);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    await ensureAndroidChannels();   // Android 13+ shows the prompt once a channel exists
    const { status: granted } = await Notifications.requestPermissionsAsync();
    if (granted !== 'granted') { setStatus('denied'); return false; }
    await registerToken();
    return true;
  }, [registerToken]);

  const disableNotifications = useCallback(async () => {
    if (fcmToken) {
      try { await api.delete(`/auth/fcm-token/${encodeURIComponent(fcmToken)}`); }
      catch (err: any) { console.warn('[Push] failed to remove token:', err?.message); }
    }
    setFcmToken(null);
    setStatus('undetermined');
  }, [fcmToken]);

  const refreshStatus = useCallback(async () => {
    const { status: current } = await Notifications.getPermissionsAsync();
    if (current === 'granted')     await registerToken();
    else if (current === 'denied') setStatus('denied');
    else                           setStatus('undetermined');
  }, [registerToken]);

  // ── Navigation from a tapped notification ────────────────────────────────
  const openRoute = useCallback((route: string) => {
    // Respect the dashboard switch: no deep links into a hidden account section
    if (route.startsWith('/(account)') && !route.startsWith('/(account)/profile') && !card_section_enabled) route = '/(standalone)/notifications';
    try { router.push(route as any); }
    catch { router.push('/(standalone)/notifications' as any); }
  }, [router, card_section_enabled]);

  const handleResponse = useCallback((response: Notifications.NotificationResponse | null | undefined) => {
    if (!response) return;
    const id = response.notification.request.identifier;
    if (handledResponses.current.has(id)) return;
    handledResponses.current.add(id);

    const data = (response.notification.request.content.data ?? {}) as Record<string, string>;
    DeviceEventEmitter.emit(NOTIFICATION_EVENT, data);
    const route = typeof data.route === 'string' && data.route ? data.route : '/(standalone)/notifications';

    if (authed) setTimeout(() => openRoute(route), 350);   // let NavigationGuard settle first
    else pendingRoute.current = route;
  }, [authed, openRoute]);

  // Cold start: the tap that launched the app
  const lastResponse = Notifications.useLastNotificationResponse();
  useEffect(() => { handleResponse(lastResponse); }, [lastResponse, handleResponse]);

  // Deep link held until sign-in finishes
  useEffect(() => {
    if (authed && pendingRoute.current) {
      const route = pendingRoute.current;
      pendingRoute.current = null;
      setTimeout(() => openRoute(route), 500);
    }
  }, [authed, openRoute]);

  // ── Bootstrap + foreground refresh ───────────────────────────────────────
  useEffect(() => {
    if (!authed) return;
    refreshStatus();
    refreshUnread();
  }, [authed]);  // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const sub = AppState.addEventListener('change', next => {
      if (next === 'active' && authed) { refreshStatus(); refreshUnread(); }
    });
    return () => sub.remove();
  }, [authed, refreshStatus, refreshUnread]);

  // ── Listeners ────────────────────────────────────────────────────────────
  useEffect(() => {
    const received = Notifications.addNotificationReceivedListener(n => {
      DeviceEventEmitter.emit(NOTIFICATION_EVENT, n.request.content.data ?? {});
      refreshUnread();
    });
    const tapped = Notifications.addNotificationResponseReceivedListener(handleResponse);
    const rotated = Notifications.addPushTokenListener(() => {
      // OS issued a new device token → fetch the matching Expo token and re-register
      if (authed) registerToken();
    });
    return () => { received.remove(); tapped.remove(); rotated.remove(); };
  }, [handleResponse, refreshUnread, registerToken, authed]);

  const nudge = useCallback((reason: NudgeReason) => {
    if (!authed || (status !== 'undetermined' && status !== 'denied')) return;
    if (Date.now() - lastNudge.current < NUDGE_GAP_MS) return;
    lastNudge.current = Date.now();
    setTimeout(() => setNudgeReason(reason), 450);
  }, [authed, status]);

  const acceptNudge = useCallback(async () => {
    setNudgeReason(null);
    if (status === 'denied') { Linking.openSettings(); return; }   // OS won't prompt again
    await requestPermission();
  }, [status, requestPermission]);

  return (
    <NotificationContext.Provider value={{
      status, fcmToken, unread,
      isEnabled: status === 'granted',
      requestPermission, disableNotifications, refreshStatus, refreshUnread, setUnread, nudge,
    }}>
      {children}
      <NotificationNudge
        reason={nudgeReason}
        denied={status === 'denied'}
        onAccept={acceptNudge}
        onDismiss={() => setNudgeReason(null)}
      />
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be inside NotificationProvider');
  return ctx;
}

function NotificationNudge({ reason, denied, onAccept, onDismiss }: {
  reason: NudgeReason | null; denied: boolean; onAccept: () => void; onDismiss: () => void;
}) {
  const C = useColors();
  const copy = reason ? NUDGE_COPY[reason] : null;
  return (
    <Modal visible={!!copy} transparent animationType="fade" onRequestClose={onDismiss} statusBarTranslucent>
      <Pressable style={nudgeStyles.backdrop} onPress={onDismiss}>
        <Pressable style={[nudgeStyles.sheet, { backgroundColor: C.surface }]} onPress={() => {}}>
          {copy && (
            <>
              <View style={[nudgeStyles.iconWrap, { backgroundColor: C.primarySubtle }]}>
                <Ionicons name="notifications" size={26} color={C.primary} />
                <View style={[nudgeStyles.subIcon, { backgroundColor: C.surface }]}>
                  <Ionicons name={copy.icon} size={14} color={C.primary} />
                </View>
              </View>
              <Text style={[nudgeStyles.title, { color: C.textPrimary }]}>{copy.title}</Text>
              <Text style={[nudgeStyles.body, { color: C.textSecondary }]}>{copy.body}</Text>
              <Pressable onPress={onAccept} style={({ pressed }) => [nudgeStyles.primary, { backgroundColor: C.primary, opacity: pressed ? 0.85 : 1 }]}>
                <Text style={nudgeStyles.primaryText}>{denied ? 'Open settings' : 'Turn on notifications'}</Text>
              </Pressable>
              <Pressable onPress={onDismiss} style={nudgeStyles.secondary} hitSlop={8}>
                <Text style={[nudgeStyles.secondaryText, { color: C.textMuted }]}>Not now</Text>
              </Pressable>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const nudgeStyles = StyleSheet.create({
  backdrop:      { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet:         { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 36, alignItems: 'center', gap: 10 },
  iconWrap:      { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  subIcon:       { position: 'absolute', right: -2, bottom: -2, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  title:         { fontSize: 19, fontWeight: '800', textAlign: 'center' },
  body:          { fontSize: 14, lineHeight: 20, textAlign: 'center', marginBottom: 8 },
  primary:       { alignSelf: 'stretch', borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  primaryText:   { color: '#fff', fontSize: 15, fontWeight: '700' },
  secondary:     { paddingVertical: 8 },
  secondaryText: { fontSize: 14, fontWeight: '600' },
});
