// Notification inbox — every push (and dashboard message) also lands here,
// so nothing is lost if a member had notifications switched off.
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, DeviceEventEmitter, FlatList, Pressable, RefreshControl, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/constants/Colors';
import AppHeader from '@/components/Headers/AppHeader';
import { api } from '@/services/api';
import { NOTIFICATION_EVENT, useNotifications } from '@/context/NotificationContext';
import { useAppConfig } from '@/context/AppConfigContext';

type Item = {
  id: string;
  category: string;
  title: string;
  body: string;
  data: Record<string, string>;
  read_at: string | null;
  created_at: string;
};

const ICONS: Record<string, { icon: React.ComponentProps<typeof Ionicons>['name']; color: string }> = {
  meetings:        { icon: 'calendar',        color: '#006B3F' },
  attendance:      { icon: 'location',        color: '#006B3F' },
  dues:            { icon: 'card',            color: '#B7791F' },
  announcements:   { icon: 'megaphone',       color: '#002395' },
  french_practice: { icon: 'chatbubbles',     color: '#3B5BDB' },
  opportunities:   { icon: 'briefcase',       color: '#6B46C1' },
  general:         { icon: 'notifications',   color: '#CE1126' },
};

function timeAgo(iso: string): string {
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

const PAGE = 20;

export default function NotificationsScreen() {
  const C = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setUnread, unread } = useNotifications();
  const { card_section_enabled } = useAppConfig();

  const [items, setItems] = useState<Item[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (p: number, mode: 'initial' | 'refresh' | 'more') => {
    if (mode === 'refresh') setRefreshing(true);
    try {
      const res = await api.getWithMeta<Item[]>(`/notifications?page=${p}&limit=${PAGE}`);
      setItems(prev => (p === 1 ? res.data : [...prev, ...res.data]));
      setHasMore(res.data.length === PAGE);
      setPage(p);
      const meta = res.meta as (typeof res.meta & { unread?: number }) | undefined;
      if (typeof meta?.unread === 'number') setUnread(meta.unread);
      setError(null);
    } catch (e: any) {
      setError(e?.message ?? 'Could not load notifications');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setUnread]);

  useEffect(() => { load(1, 'initial'); }, [load]);

  // New push while the inbox is open → show it
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(NOTIFICATION_EVENT, () => load(1, 'refresh'));
    return () => sub.remove();
  }, [load]);

  const markRead = async (ids: string[] | 'all') => {
    const now = new Date().toISOString();
    setItems(prev => prev.map(i => (ids === 'all' || ids.includes(i.id) ? { ...i, read_at: i.read_at ?? now } : i)));
    try {
      const r = await api.post<{ unread: number }>('/notifications/read', { ids });
      setUnread(r.unread);
    } catch { /* will resync on next load */ }
  };

  const open = (item: Item) => {
    if (!item.read_at) markRead([item.id]);
    let route: string | undefined = item.data?.route;
    if (route?.startsWith('/(account)') && !route.startsWith('/(account)/profile') && !card_section_enabled) route = undefined;
    if (route) router.push(route as any);
  };

  const renderItem = ({ item }: { item: Item }) => {
    const meta = ICONS[item.category] ?? ICONS.general;
    const unreadItem = !item.read_at;
    return (
      <Pressable
        onPress={() => open(item)}
        style={({ pressed }) => [
          styles.row,
          { backgroundColor: unreadItem ? C.primarySubtle : C.surface, borderColor: C.border, opacity: pressed ? 0.85 : 1 },
        ]}
      >
        <View style={[styles.icon, { backgroundColor: `${meta.color}1A` }]}>
          <Ionicons name={meta.icon} size={20} color={meta.color} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: C.textPrimary, fontWeight: unreadItem ? '800' : '600' }]} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={[styles.time, { color: C.textMuted }]}>{timeAgo(item.created_at)}</Text>
          </View>
          <Text style={[styles.body, { color: C.textSecondary }]} numberOfLines={3}>{item.body}</Text>
        </View>
        {unreadItem && <View style={[styles.dot, { backgroundColor: C.primary }]} />}
      </Pressable>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: C.background }]}>
      <AppHeader title="Notifications" showBack />

      {unread > 0 && (
        <TouchableOpacity onPress={() => markRead('all')} style={styles.markAll}>
          <Ionicons name="checkmark-done" size={16} color={C.primary} />
          <Text style={[styles.markAllText, { color: C.primary }]}>Mark all as read</Text>
        </TouchableOpacity>
      )}

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={C.primary} /></View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={i => i.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 40 }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(1, 'refresh')} tintColor={C.primary} />}
          onEndReached={() => { if (hasMore && !refreshing) load(page + 1, 'more'); }}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={[styles.emptyIcon, { backgroundColor: C.primarySubtle }]}>
                <Ionicons name={error ? 'cloud-offline-outline' : 'notifications-outline'} size={32} color={C.primary} />
              </View>
              <Text style={[styles.emptyTitle, { color: C.textPrimary }]}>{error ? 'Could not load' : "You're all caught up"}</Text>
              <Text style={[styles.emptySub, { color: C.textMuted }]}>
                {error ? 'Pull down to try again.' : 'Meeting reminders, news and messages from GHAFRA will appear here.'}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root:        { flex: 1 },
  center:      { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list:        { padding: 16, gap: 10 },
  markAll:     { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end', paddingHorizontal: 16, paddingTop: 12 },
  markAllText: { fontSize: 13, fontWeight: '700' },
  row:         { flexDirection: 'row', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, alignItems: 'flex-start' },
  icon:        { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  titleRow:    { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  title:       { flex: 1, fontSize: 14 },
  time:        { fontSize: 11, marginTop: 2 },
  body:        { fontSize: 13, lineHeight: 18, marginTop: 3 },
  dot:         { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
  empty:       { alignItems: 'center', paddingTop: 80, paddingHorizontal: 32, gap: 10 },
  emptyIcon:   { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  emptyTitle:  { fontSize: 17, fontWeight: '800' },
  emptySub:    { fontSize: 13, textAlign: 'center', lineHeight: 19 },
});
