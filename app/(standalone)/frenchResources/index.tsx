// Lessons & resources: videos, podcasts and apps, filtered by level.
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/constants/Colors';
import ScreenHeader from '@/components/Headers/ScreenHeader';
import LevelFilterBar from '@/components/French/LevelFilterBar';
import ResourceCard from '@/components/French/ResourceCard';
import { FRENCH_RESOURCES } from '@/assets/data/resources.data';
import type { Level } from '@/types/french.types';

type FilterValue = 'All' | Level;

export default function FrenchResourcesScreen() {
  const C = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [level, setLevel] = useState<FilterValue>('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return FRENCH_RESOURCES.filter(r =>
      (level === 'All' || r.levels.includes(level as Level)) &&
      (!q || r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)));
  }, [level, search]);

  const open = (id: string) => {
    const r = FRENCH_RESOURCES.find(x => x.id === id);
    if (!r) return;
    router.push(r.format === 'video' && r.lessons?.length
      ? { pathname: '/(standalone)/frenchLesson/[id]', params: { id } }
      : { pathname: '/(standalone)/frenchResource/[id]', params: { id } });
  };

  return (
    <View style={[styles.root, { backgroundColor: C.background }]}>
      <ScreenHeader title="Lessons & resources" />

      <View style={[styles.search, { backgroundColor: C.surface, borderColor: C.border }]}>
        <Ionicons name="search" size={15} color={C.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search videos, podcasts, apps…"
          placeholderTextColor={C.textMuted}
          style={[styles.input, { color: C.textPrimary }]}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={16} color={C.textMuted} /></TouchableOpacity>
        )}
      </View>

      <LevelFilterBar value={level} onChange={setLevel} />
      <Text style={[styles.count, { color: C.textMuted }]}>
        {filtered.length} resource{filtered.length !== 1 ? 's' : ''}{level !== 'All' ? ` for ${level}` : ''}
      </Text>

      <FlatList
        data={filtered}
        keyExtractor={r => r.id}
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 40 }}
        renderItem={({ item }) => <ResourceCard item={item} onPress={() => open(item.id)} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="library-outline" size={40} color={C.textMuted} />
            <Text style={[styles.emptyText, { color: C.textMuted }]}>No resources found. Try another level.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root:      { flex: 1 },
  search:    { flexDirection: 'row', alignItems: 'center', gap: 8, margin: 16, marginBottom: 4, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  input:     { flex: 1, fontSize: 14, paddingVertical: 0 },
  count:     { fontSize: 12, paddingHorizontal: 16 },
  empty:     { alignItems: 'center', marginTop: 60, gap: 10 },
  emptyText: { fontSize: 14, textAlign: 'center' },
});
