import { useNotificationNudge } from '@/hooks/useNotificationNudge';
// Learn tab: today's streak, then the two learning sections. Each section
// opens its own screen (AI practice, lessons & resources).
import React from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/constants/Colors';
import ScreenHeader from '@/components/Headers/ScreenHeader';
import StreakCard from '@/components/French/StreakCard';
import { useFrenchProgress } from '@/hooks/french/useFrenchProgress';
import { FRENCH_RESOURCES } from '@/assets/data/resources.data';
import { PRACTICE_MODES } from '../../(standalone)/frenchAI/constants';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export default function LearnFrenchScreen() {
  useNotificationNudge('learn');
  const C = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { progress } = useFrenchProgress();

  const sections: { title: string; sub: string; meta: string; icon: IconName; route: string }[] = [
    {
      title: 'Practise with AI',
      sub:   'Chat, roleplay, pronunciation, writing, quizzes and more',
      meta:  `${PRACTICE_MODES.length} activities · A1–C2`,
      icon:  'sparkles-outline',
      route: '/(standalone)/frenchAI',
    },
    {
      title: 'Lessons & resources',
      sub:   'Free video lessons, podcasts and apps with English support',
      meta:  `${FRENCH_RESOURCES.length} resources · filter by level`,
      icon:  'play-circle-outline',
      route: '/(standalone)/frenchResources',
    },
  ];

  return (
    <View style={[styles.root, { backgroundColor: C.background }]}>
      <StatusBar barStyle="light-content" />
      <ScreenHeader title="Learn French" showBack={false} />

      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: insets.bottom + 110 }}>
        <StreakCard progress={progress} onPress={() => router.push('/(standalone)/frenchAI' as any)} />

        <Text style={[styles.heading, { color: C.textPrimary }]}>Sections</Text>

        {sections.map(s => (
          <Pressable
            key={s.route}
            onPress={() => router.push(s.route as any)}
            style={({ pressed }) => [styles.section, { backgroundColor: C.surface, borderColor: C.border, opacity: pressed ? 0.88 : 1 }]}
            accessibilityRole="button"
            accessibilityLabel={s.title}
          >
            <View style={[styles.sectionIcon, { backgroundColor: C.primarySubtle }]}>
              <Ionicons name={s.icon} size={24} color={C.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionTitle, { color: C.textPrimary }]}>{s.title}</Text>
              <Text style={[styles.sectionSub, { color: C.textSecondary }]}>{s.sub}</Text>
              <Text style={[styles.sectionMeta, { color: C.textMuted }]}>{s.meta}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={C.textMuted} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root:         { flex: 1 },
  heading:      { fontSize: 16, fontWeight: '800', marginTop: 4 },
  section:      { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 16, borderWidth: 1 },
  sectionIcon:  { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  sectionSub:   { fontSize: 12.5, lineHeight: 17, marginTop: 2 },
  sectionMeta:  { fontSize: 11.5, marginTop: 6, fontWeight: '600' },
});
