// Daily practice card: streak + last 7 days. Calm surface style, icons only.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/constants/Colors';
import type { FrenchProgress } from '@/hooks/french/useFrenchProgress';

const DAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function StreakCard({ progress, onPress }: { progress: FrenchProgress | null; onPress: () => void }) {
  const C = useColors();
  const done   = progress?.practicedToday ?? false;
  const streak = progress?.streak ?? 0;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: C.surface, borderColor: C.border, opacity: pressed ? 0.9 : 1 }]}
      accessibilityRole="button"
    >
      <View style={styles.row}>
        <View style={[styles.badge, { backgroundColor: done ? C.primarySubtle : C.goldSubtle }]}>
          <Ionicons name={done ? 'checkmark-circle' : 'flame'} size={22} color={done ? C.primary : '#C98A00'} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: C.textPrimary }]}>
            {done
              ? streak > 1 ? `${streak}-day streak` : 'Practice done today'
              : streak > 0 ? `Keep your ${streak}-day streak` : 'Practise French today'}
          </Text>
          <Text style={[styles.sub, { color: C.textMuted }]}>
            {done ? 'Nice work. Come back tomorrow.' : 'One short exercise before midnight counts.'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={C.textMuted} />
      </View>

      {progress && (
        <View style={styles.dots}>
          {progress.last7.map(d => {
            const isToday = d.date === progress.today;
            return (
              <View key={d.date} style={styles.dotCol}>
                <View style={[
                  styles.dot,
                  { backgroundColor: d.practiced ? C.primary : C.background, borderColor: isToday ? C.primary : C.border },
                ]}>
                  {d.practiced && <Ionicons name="checkmark" size={11} color="#fff" />}
                </View>
                <Text style={[styles.dotLabel, { color: isToday ? C.primary : C.textMuted }]}>
                  {DAY[new Date(`${d.date}T12:00:00Z`).getUTCDay()]}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card:     { borderRadius: 16, borderWidth: 1, padding: 14, gap: 12 },
  row:      { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge:    { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title:    { fontSize: 15, fontWeight: '700' },
  sub:      { fontSize: 12, marginTop: 2 },
  dots:     { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6 },
  dotCol:   { alignItems: 'center', gap: 4 },
  dot:      { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  dotLabel: { fontSize: 10, fontWeight: '600' },
});
