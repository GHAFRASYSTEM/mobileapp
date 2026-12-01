// Practise with AI: every tutor mode as a grid. The level pill in the header
// sets the level for all modes (shared via FrenchAIContext).
import React from 'react';
import { ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useColors } from '@/constants/Colors';
import FrenchAIHeader from '@/components/Headers/FrenchAIHeader';
import PracticeGrid from '@/components/French/PracticeGrid';
import { PRACTICE_MODES } from './constants';

export default function FrenchAIHub() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const C = useColors();

  return (
    <View style={{ flex: 1, backgroundColor: C.background }}>
      <StatusBar barStyle="light-content" />
      <FrenchAIHeader paddingTop={insets.top} title="Practise with AI" subtitle="Pick a skill" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}>
        <PracticeGrid items={PRACTICE_MODES} onPress={route => router.push(route as any)} />
      </ScrollView>
    </View>
  );
}
