// app/(standalone)/frenchAI/writing.tsx — Write freely, or fill in the blanks.
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/constants/Colors';
import FrenchAIHeader from '@/components/Headers/FrenchAIHeader';
import { useFrenchAIContext } from '@/context/FrenchAIContext';
import WritingPractice from '@/components/French/WritingPractice';
import FillBlankPractice from '@/components/French/FillBlankPractice';

type Tab = 'write' | 'fill';

export default function WritingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const C = useColors();
  const { level } = useFrenchAIContext();
  const [tab, setTab] = useState<Tab>('write');

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" />
      <FrenchAIHeader paddingTop={insets.top} title="Writing" subtitle={tab === 'write' ? 'Write & get corrected' : 'Fill in the blanks'} onBack={() => router.back()} />

      <View style={[styles.tabs, { backgroundColor: C.surface, borderColor: C.border }]}>
        {([['write', 'Write', 'create-outline'], ['fill', 'Fill in', 'extension-puzzle-outline']] as const).map(([key, label, icon]) => {
          const active = tab === key;
          return (
            <TouchableOpacity key={key} onPress={() => setTab(key)} style={[styles.tab, active && { backgroundColor: C.primary }]} accessibilityRole="tab" accessibilityState={{ selected: active }}>
              <Ionicons name={icon} size={16} color={active ? '#fff' : C.textMuted} />
              <Text style={[styles.tabText, { color: active ? '#fff' : C.textMuted }]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
        {tab === 'write' ? <WritingPractice level={level} /> : <FillBlankPractice level={level} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  tabs:    { flexDirection: 'row', margin: 16, marginBottom: 0, borderRadius: 14, borderWidth: 1, padding: 4, gap: 4 },
  tab:     { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10 },
  tabText: { fontSize: 14, fontWeight: '700' },
});
