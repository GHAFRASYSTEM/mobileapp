// app/(standalone)/frenchAI/chat.tsx
//
// Conversation: free chat by default, or pick a real-life scenario to
// roleplay. Switching scenario starts a fresh session (keyed remount).
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/constants/Colors';
import FrenchAIHeader from '@/components/Headers/FrenchAIHeader';
import ConversationPanel from '@/components/French/ConversationPanel';
import { useFrenchAIContext } from '@/context/FrenchAIContext';
import type { RoleplayScene } from '@/hooks/useFrenchAI';
import { useConversationEngine } from './useConversationEngine';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

function sceneIcon(label: string): IconName {
  const l = label.toLowerCase();
  if (/caf|coffee/.test(l)) return 'cafe-outline';
  if (/restaurant|food|order/.test(l)) return 'restaurant-outline';
  if (/doctor|pharm|hospital|médecin/.test(l)) return 'medkit-outline';
  if (/train|station|gare|transport|metro/.test(l)) return 'train-outline';
  if (/hotel|apartment|room|logement|housing/.test(l)) return 'bed-outline';
  if (/shop|market|store|bakery|boulang/.test(l)) return 'bag-handle-outline';
  if (/job|interview|work|entretien/.test(l)) return 'briefcase-outline';
  if (/pr[ée]fecture|admin|bank|office/.test(l)) return 'document-text-outline';
  if (/direction|lost|street/.test(l)) return 'map-outline';
  if (/friend|party|meet/.test(l)) return 'people-outline';
  return 'chatbubbles-outline';
}

export default function ConversationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const C = useColors();
  const { config } = useFrenchAIContext();
  const scenes = config?.roleplayScenes ?? [];
  const [sceneIdx, setSceneIdx] = useState(-1);   // -1 = free conversation
  const scene = sceneIdx >= 0 ? scenes[sceneIdx] : undefined;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" />
      <FrenchAIHeader paddingTop={insets.top} title="Conversation" subtitle={scene ? scene.label : 'Free conversation'} onBack={() => router.back()} />

      <View style={[styles.pickerWrap, { backgroundColor: C.surface, borderBottomColor: C.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.picker}>
          <ScenarioChip label="Free conversation" icon="chatbubble-ellipses-outline" active={sceneIdx === -1} onPress={() => setSceneIdx(-1)} />
          {scenes.map((s, i) => (
            <ScenarioChip key={s.label} label={s.label} icon={sceneIcon(s.label)} active={sceneIdx === i} onPress={() => setSceneIdx(i)} />
          ))}
        </ScrollView>
        {scene && (
          <View style={[styles.context, { backgroundColor: C.primarySubtle }]}>
            <Ionicons name="film-outline" size={14} color={C.primary} />
            <Text style={[styles.contextText, { color: C.textSecondary }]} numberOfLines={2}>{scene.scene}</Text>
          </View>
        )}
      </View>

      <Session key={scene?.scene ?? 'free'} scene={scene} />
    </KeyboardAvoidingView>
  );
}

function Session({ scene }: { scene?: RoleplayScene }) {
  const mode = scene ? 'roleplay' : 'conversation';
  const e = useConversationEngine(mode, scene);
  return (
    <ConversationPanel
      mode={mode}
      messages={e.messages}
      textInput={e.textInput}
      onTextChange={e.setTextInput}
      onSendText={e.sendText}
      onStartRecord={e.startRecording}
      onStopRecord={e.stopRecordingAndTranscribe}
      recording={e.recording}
      chatLoading={e.chatLoading}
      transcLoading={e.transcLoading}
      ttsLoading={e.ttsLoading}
      onPlay={e.speak}
      suggestions={e.suggestions}
    />
  );
}

function ScenarioChip({ label, icon, active, onPress }: { label: string; icon: IconName; active: boolean; onPress: () => void }) {
  const C = useColors();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.chip, { borderColor: active ? C.primary : C.border, backgroundColor: active ? C.primary : C.background }]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Ionicons name={icon} size={15} color={active ? '#fff' : C.textSecondary} />
      <Text style={[styles.chipText, { color: active ? '#fff' : C.textPrimary }]} numberOfLines={1}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pickerWrap:  { borderBottomWidth: 1, paddingBottom: 10 },
  picker:      { paddingHorizontal: 12, paddingTop: 10, gap: 8 },
  chip:        { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, maxWidth: 220 },
  chipText:    { fontSize: 13, fontWeight: '600' },
  context:     { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginTop: 10, padding: 10, borderRadius: 12 },
  contextText: { flex: 1, fontSize: 12.5, lineHeight: 17 },
});
