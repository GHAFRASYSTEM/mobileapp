// Tour & explore: wonder places in Ghana and France.
import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/constants/Colors';
import ScreenHeader from '@/components/Headers/ScreenHeader';
import PlaceCard from '@/components/Cards/PlaceCard';
import PlaceModal from '@/components/modals/PlaceModal';
import { ALL_PLACES, FILTER_PILLS, type FilterTag, type PlaceItem } from '@/assets/data/tourData/tourData';
import { GHANA_PLACES } from '@/assets/data/tourData/ghanaPlaces';
import { FRANCE_PLACES } from '@/assets/data/tourData/francePlaces';

const FEATURED = ['cape-coast', 'eiffel-tower', 'kakum', 'mont-saint-michel', 'nzulezo', 'pont-du-gard', 'wli-falls', 'louvre'];

function matches(p: PlaceItem, filter: FilterTag, q: string) {
  if (filter === 'ghana' && p.country !== 'ghana') return false;
  if (filter === 'france' && p.country !== 'france') return false;
  if (filter === 'culture' && !['Culture', 'History', 'Landmark'].includes(p.type)) return false;
  if (filter === 'nature' && !['Nature', 'Wildlife'].includes(p.type)) return false;
  if (!q) return true;
  return [p.name, p.location, p.type, p.desc].some(s => s.toLowerCase().includes(q));
}

export default function Tour() {
  const C = useColors();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<FilterTag>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const q = query.toLowerCase().trim();
  const ghana = useMemo(() => GHANA_PLACES.filter(p => matches(p, filter, q)), [filter, q]);
  const france = useMemo(() => FRANCE_PLACES.filter(p => matches(p, filter, q)), [filter, q]);
  const featured = FEATURED.map(id => ALL_PLACES[id]).filter(Boolean);
  const showFeatured = filter === 'all' && !q;

  const sections = [
    { key: 'ghana', title: 'Ghana', sub: 'Castles, rainforests, waterfalls and wildlife', items: ghana, color: '#006B3F' },
    { key: 'france', title: 'France', sub: 'Monuments, villages, coastlines and the Alps', items: france, color: '#002395' },
  ].filter(s => s.items.length);

  return (
    <View style={[styles.root, { backgroundColor: C.background }]}>
      <ScreenHeader title="Explore Ghana & France" />

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 110 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={[styles.search, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Ionicons name="search" size={16} color={C.textMuted} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Search places, cities, regions…" placeholderTextColor={C.textMuted}
            style={[styles.input, { color: C.textPrimary }]} returnKeyType="search" />
          {query.length > 0 && <TouchableOpacity onPress={() => setQuery('')}><Ionicons name="close-circle" size={18} color={C.textMuted} /></TouchableOpacity>}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
          {FILTER_PILLS.map(p => {
            const active = p.id === filter;
            const bg = active ? (p.id === 'ghana' ? '#006B3F' : p.id === 'france' ? '#002395' : C.primary) : C.surface;
            return (
              <TouchableOpacity key={p.id} onPress={() => setFilter(p.id)} style={[styles.pill, { backgroundColor: bg, borderColor: active ? bg : C.border }]}>
                <Ionicons name={p.icon as any} size={14} color={active ? '#fff' : C.textSecondary} />
                <Text style={[styles.pillText, { color: active ? '#fff' : C.textPrimary }]}>{p.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {showFeatured && (
          <View style={{ gap: 10, marginBottom: 8 }}>
            <Text style={[styles.h2, { color: C.textPrimary }]}>Must-see</Text>
            <FlatList horizontal data={featured} keyExtractor={p => p.id} showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }} snapToInterval={262} decelerationRate="fast"
              renderItem={({ item }) => <PlaceCard item={item} onPress={setSelectedId} variant="featured" />} />
          </View>
        )}

        {sections.map(s => (
          <View key={s.key} style={{ marginTop: 18, gap: 12 }}>
            <View style={styles.sectionHead}>
              <View style={[styles.sectionBar, { backgroundColor: s.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.h2, { color: C.textPrimary, paddingHorizontal: 0 }]}>{s.title}</Text>
                <Text style={{ color: C.textMuted, fontSize: 12.5 }}>{s.sub}</Text>
              </View>
              <Text style={{ color: C.textMuted, fontSize: 12, fontWeight: '700' }}>{s.items.length} places</Text>
            </View>
            <View style={{ paddingHorizontal: 16, gap: 14 }}>
              {s.items.map(p => <PlaceCard key={p.id} item={p} onPress={setSelectedId} />)}
            </View>
          </View>
        ))}

        {!sections.length && (
          <View style={styles.empty}>
            <Ionicons name="map-outline" size={40} color={C.textMuted} />
            <Text style={{ color: C.textMuted, textAlign: 'center' }}>No places match your search.</Text>
          </View>
        )}
      </ScrollView>

      <PlaceModal place={selectedId ? ALL_PLACES[selectedId] ?? null : null} visible={!!selectedId} onClose={() => setSelectedId(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root:        { flex: 1 },
  search:      { flexDirection: 'row', alignItems: 'center', gap: 8, margin: 16, marginBottom: 10, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11 },
  input:       { flex: 1, fontSize: 14.5, paddingVertical: 0 },
  pills:       { paddingHorizontal: 16, gap: 8, paddingBottom: 14 },
  pill:        { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 18, paddingHorizontal: 13, paddingVertical: 8 },
  pillText:    { fontSize: 13, fontWeight: '600' },
  h2:          { fontSize: 18, fontWeight: '900', paddingHorizontal: 16, letterSpacing: -0.3 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  sectionBar:  { width: 4, height: 34, borderRadius: 2 },
  empty:       { alignItems: 'center', gap: 10, marginTop: 60, paddingHorizontal: 32 },
});
