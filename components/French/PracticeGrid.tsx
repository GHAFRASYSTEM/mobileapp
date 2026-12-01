// Two-column grid of practice tools: calm neutral tiles, each with a soft
// tinted icon so tools are easy to tell apart without being loud.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '@/constants/Colors';

export type PracticeItem = { route: string; label: string; description: string; icon: string; iconSet?: 'ion' | 'mci'; color?: string };

export default function PracticeGrid({ items, onPress }: { items: PracticeItem[]; onPress: (route: string) => void }) {
  const C = useColors();
  return (
    <View style={styles.grid}>
      {items.map(p => {
        const color = p.color ?? C.primary;
        return (
          <Pressable
            key={p.route}
            onPress={() => onPress(p.route)}
            style={({ pressed }) => [styles.tile, { backgroundColor: C.surface, borderColor: C.border, opacity: pressed ? 0.85 : 1 }]}
            accessibilityRole="button"
            accessibilityLabel={`${p.label}: ${p.description}`}
          >
            <View style={styles.topRow}>
              <View style={[styles.icon, { backgroundColor: `${color}14` }]}>
                {p.iconSet === 'mci'
                  ? <MaterialCommunityIcons name={p.icon as any} size={20} color={color} />
                  : <Ionicons name={p.icon as any} size={20} color={color} />}
              </View>
              <Ionicons name="arrow-forward" size={15} color={C.textMuted} />
            </View>
            <Text style={[styles.label, { color: C.textPrimary }]} numberOfLines={1}>{p.label}</Text>
            <Text style={[styles.desc, { color: C.textMuted }]} numberOfLines={2}>{p.description}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid:   { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  tile:   { width: '48.3%', borderRadius: 16, borderWidth: 1, padding: 14, gap: 4 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  icon:   { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  label:  { fontSize: 14.5, fontWeight: '700' },
  desc:   { fontSize: 12, lineHeight: 16 },
});
