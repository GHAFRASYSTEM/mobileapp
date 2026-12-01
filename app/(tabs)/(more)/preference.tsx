import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Switch, Linking, Platform,
} from 'react-native';
import { useColors } from '@/constants/Colors';
import AppHeader from '@/components/Headers/AppHeader';
import { useNotifications } from '@/context/NotificationContext';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/services/api';

type PrefKey = 'meetings' | 'attendance' | 'dues' | 'announcements' | 'french_practice' | 'opportunities' | 'general' | 'email_enabled';

const CATEGORY_ROWS: { key: PrefKey; label: string; sub: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { key: 'meetings',        label: 'Meeting countdown',      sub: 'Daily reminders the week before, and on the day', icon: 'calendar-outline' },
  { key: 'attendance',      label: 'Attendance',             sub: 'When check-in opens, and if you forget to sign',  icon: 'location-outline' },
  { key: 'dues',            label: 'Dues reminders',         sub: 'The last 3 days of the month, if unpaid',         icon: 'card-outline' },
  { key: 'announcements',   label: 'News & updates',         sub: 'New GHAFRA announcements',                        icon: 'megaphone-outline' },
  { key: 'french_practice', label: 'Daily French practice',  sub: 'An evening nudge if you haven’t practised',       icon: 'chatbubbles-outline' },
  { key: 'opportunities',   label: 'Jobs & internships',     sub: 'New opportunities posted',                        icon: 'briefcase-outline' },
  { key: 'general',         label: 'Messages from GHAFRA',   sub: 'Other messages from the executives',              icon: 'notifications-outline' },
  { key: 'email_enabled',   label: 'Also send by email',     sub: 'Important notices to your inbox too',             icon: 'mail-outline' },
];

export default function PreferenceScreen() {
  const C = useColors();
  const {
    status,
    isEnabled,
    requestPermission,
    disableNotifications,
  } = useNotifications();

  const [prefs, setPrefs] = React.useState<Record<PrefKey, boolean> | null>(null);

  React.useEffect(() => {
    api.get<Record<PrefKey, boolean>>('/notifications/preferences').then(setPrefs).catch(() => {});
  }, []);

  const updatePref = async (key: PrefKey, value: boolean) => {
    const prev = prefs;
    setPrefs(p => (p ? { ...p, [key]: value } : p));
    try {
      setPrefs(await api.patch<Record<PrefKey, boolean>>('/notifications/preferences', { [key]: value }));
    } catch {
      setPrefs(prev);
    }
  };

  const handleToggle = async (value: boolean) => {
    if (value) {
      const granted = await requestPermission();
      if (!granted && status === 'denied') {
        // Permission denied — send user to system settings
        Linking.openSettings();
      }
    } else {
      await disableNotifications();
    }
  };

  const statusLabel = () => {
    switch (status) {
      case 'granted':       return 'Active';
      case 'denied':        return 'Blocked — tap to open settings';
      case 'undetermined':  return 'Not enabled';
      case 'unavailable':   return 'Could not register this device — try again later';
      case 'loading':       return 'Checking…';
    }
  };

  const statusColor = () => {
    switch (status) {
      case 'granted':     return C.statusValid;
      case 'denied':      return C.danger;
      default:            return C.textMuted;
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: C.background }]}>
      <AppHeader title="Preferences" showBack />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Notifications section */}
        <Text style={[styles.sectionLabel, { color: C.textMuted }]}>
          NOTIFICATIONS
        </Text>

        <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
          {/* Main toggle */}
          <View style={styles.row}>
            <View style={[styles.iconWrap, { backgroundColor: C.primarySubtle }]}>
              <Ionicons name="notifications" size={18} color={C.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: C.textPrimary }]}>
                Push Notifications
              </Text>
              <Text style={[styles.rowSub, { color: statusColor() }]}>
                {statusLabel()}
              </Text>
            </View>
            <Switch
              value={isEnabled}
              onValueChange={handleToggle}
              disabled={status === 'loading' || status === 'unavailable'}
              trackColor={{ false: C.border, true: C.primary }}
              thumbColor={isEnabled ? '#fff' : '#fff'}
              ios_backgroundColor={C.border}
            />
          </View>

          {/* If denied, show a hint */}
          {status === 'denied' && (
            <>
              <View style={[styles.divider, { backgroundColor: C.border }]} />
              <TouchableOpacity style={styles.row} onPress={() => Linking.openSettings()}>
                <View style={[styles.iconWrap, { backgroundColor: C.dangerSubtle }]}>
                  <Ionicons name="settings-outline" size={18} color={C.danger} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowLabel, { color: C.textPrimary }]}>
                    Open System Settings
                  </Text>
                  <Text style={[styles.rowSub, { color: C.textMuted }]}>
                    Enable notifications for GHAFRA
                  </Text>
                </View>
                <Ionicons size={15} name="open-outline" color={C.textMuted} />
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Per-category switches (saved on the server, apply to push + email) */}
        <Text style={[styles.sectionLabel, { color: C.textMuted }]}>
          WHAT TO NOTIFY ME ABOUT
        </Text>
        <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border, opacity: isEnabled ? 1 : 0.6 }]}>
          {CATEGORY_ROWS.map((item, i, arr) => (
            <React.Fragment key={item.key}>
              <View style={styles.row}>
                <View style={[styles.iconWrap, { backgroundColor: C.primarySubtle }]}>
                  <Ionicons size={17} name={item.icon} color={C.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowLabel, { color: C.textPrimary }]}>{item.label}</Text>
                  <Text style={[styles.rowSub, { color: C.textMuted }]}>{item.sub}</Text>
                </View>
                <Switch
                  value={prefs ? prefs[item.key] !== false : true}
                  onValueChange={v => updatePref(item.key, v)}
                  disabled={!prefs}
                  trackColor={{ false: C.border, true: C.primary }}
                  thumbColor="#fff"
                  ios_backgroundColor={C.border}
                />
              </View>
              {i < arr.length - 1 && <View style={[styles.divider, { backgroundColor: C.border }]} />}
            </React.Fragment>
          ))}
        </View>
        <Text style={[styles.footnote, { color: C.textMuted }]}>
          Everything still appears in your in-app notification inbox, even when switched off here.
        </Text>

        <View style={{ height: 60 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root:         { flex: 1 },
  scroll:       { padding: 16, gap: 8 },
  sectionLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1, marginBottom: 8, marginLeft: 4, marginTop: 8 },
  card:         { borderRadius: 14, borderWidth: 1, overflow: 'hidden', marginBottom: 8 },
  row:          { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  iconWrap:     { width: 36, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  rowLabel:     { fontSize: 14, fontWeight: '600', marginBottom: 1 },
  rowSub:       { fontSize: 12 },
  divider:      { height: 1, marginLeft: 62 },
  footnote:     { fontSize: 12, marginHorizontal: 6, lineHeight: 17 },
});