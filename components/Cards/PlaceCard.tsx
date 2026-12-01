// Place card: full-bleed photo, soft gradient, name + quick facts.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/constants/Colors';
import type { PlaceItem } from '@/assets/data/tourData/tourTypes';

type Props = { item: PlaceItem; onPress: (id: string) => void; variant?: 'featured' | 'list' };

export default function PlaceCard({ item, onPress, variant = 'list' }: Props) {
  const C = useColors();
  const featured = variant === 'featured';

  return (
    <Pressable
      onPress={() => onPress(item.id)}
      style={({ pressed }) => [featured ? styles.featured : styles.list, { opacity: pressed ? 0.92 : 1 }]}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.location}`}
    >
      <View style={[styles.imageWrap, featured ? { height: 300 } : { height: 190 }, { backgroundColor: item.gradientColors[0] }]}>
        <Image source={{ uri: item.imageUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} cachePolicy="memory-disk" />
        <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.75)']} style={styles.shade} />
        <View style={styles.topRow}>
          <View style={styles.tag}><Text style={styles.tagText}>{item.type}</Text></View>
          <View style={[styles.country, { backgroundColor: item.country === 'ghana' ? '#006B3F' : '#002395' }]}>
            <Text style={styles.countryText}>{item.country === 'ghana' ? 'GHANA' : 'FRANCE'}</Text>
          </View>
        </View>
        <View style={styles.titleBox}>
          <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
          <View style={styles.locRow}>
            <Ionicons name="location-outline" size={13} color="rgba(255,255,255,0.9)" />
            <Text style={styles.loc} numberOfLines={1}>{item.location}</Text>
          </View>
        </View>
      </View>

      {!featured && (
        <View style={[styles.meta, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Meta icon="time-outline" text={item.duration} />
          <Meta icon="calendar-outline" text={item.bestTime} />
        </View>
      )}
    </Pressable>
  );
}

function Meta({ icon, text }: { icon: React.ComponentProps<typeof Ionicons>['name']; text: string }) {
  const C = useColors();
  return (
    <View style={styles.metaItem}>
      <Ionicons name={icon} size={14} color={C.primary} />
      <Text style={[styles.metaText, { color: C.textSecondary }]} numberOfLines={1}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  featured:    { width: 250, borderRadius: 22, overflow: 'hidden' },
  list:        { borderRadius: 20, overflow: 'hidden' },
  imageWrap:   { width: '100%', justifyContent: 'flex-end' },
  shade:       { ...StyleSheet.absoluteFill, top: '35%' },
  topRow:      { position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between' },
  tag:         { backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 },
  tagText:     { color: '#1A1A18', fontSize: 11, fontWeight: '700' },
  country:     { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  countryText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  titleBox:    { padding: 14, gap: 4 },
  name:        { color: '#fff', fontSize: 19, fontWeight: '800' },
  locRow:      { flexDirection: 'row', alignItems: 'center', gap: 4 },
  loc:         { color: 'rgba(255,255,255,0.9)', fontSize: 12.5, flex: 1 },
  meta:        { flexDirection: 'row', gap: 14, paddingHorizontal: 14, paddingVertical: 11, borderWidth: 1, borderTopWidth: 0, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  metaItem:    { flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 },
  metaText:    { fontSize: 12.5 },
});
