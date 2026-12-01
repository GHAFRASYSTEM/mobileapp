// app/(standalone)/frenchAI/flashcards.tsx
//
// Vocabulary flashcards:
//   1. Build a deck from a topic (one tap) or from text you paste
//   2. Study one card at a time — flip, listen, then "Again" or "Got it"
//   3. Cards marked "Again" come back until you know them all
// The deck, progress and total words learned are saved on the device so
// members can pick up where they left off.
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet,
  Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { playUri } from '@/utils/audio';
import { useColors } from '@/constants/Colors';
import FrenchAIHeader from '@/components/Headers/FrenchAIHeader';
import FlashcardCard from '@/components/French/FlashcardCard';
import { useFrenchAIContext } from '@/context/FrenchAIContext';
import type { Flashcard } from '@/hooks/useFrenchAI/types';
import { useFlashcards } from '@/hooks/useFrenchAI/useFlashcards';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const TOPICS: { label: string; icon: IconName; text: string }[] = [
  { label: 'Daily life',   icon: 'sunny-outline',        text: 'Le matin je me réveille, je prends une douche, je prépare le petit-déjeuner et je prends le métro pour aller au travail. Le soir je fais les courses et je cuisine.' },
  { label: 'Food & market', icon: 'basket-outline',      text: 'Au marché j’achète des pommes, du pain frais, du fromage, des légumes et du poisson. Je demande le prix, je paie en espèces et je dis merci au vendeur.' },
  { label: 'Work',          icon: 'briefcase-outline',   text: 'Au bureau, j’ai une réunion avec mon équipe, j’envoie des courriels, je prépare un rapport et je parle avec mon responsable de mon salaire et de mes congés.' },
  { label: 'Housing',       icon: 'home-outline',        text: 'Je cherche un appartement à louer. Le loyer comprend les charges, il faut un dépôt de garantie, un garant et signer le bail avant l’état des lieux.' },
  { label: 'Admin & préfecture', icon: 'document-text-outline', text: 'Je prends rendez-vous à la préfecture pour renouveler mon titre de séjour. Je dois apporter mon passeport, un justificatif de domicile et des photos d’identité.' },
  { label: 'Health',        icon: 'medkit-outline',      text: 'J’ai mal à la gorge et de la fièvre. Je prends rendez-vous chez le médecin, il me fait une ordonnance et je vais à la pharmacie avec ma carte Vitale.' },
  { label: 'Travel',        icon: 'airplane-outline',    text: 'Je réserve un billet de train, je fais ma valise, je vais à la gare, je composte mon billet et je cherche ma place dans le wagon.' },
  { label: 'Feelings',      icon: 'happy-outline',       text: 'Aujourd’hui je suis content mais un peu fatigué. Hier j’étais stressé et inquiet, mais mon ami m’a rassuré et maintenant je me sens fier et soulagé.' },
];

const STORE = 'ghafra.flashcards.v1';
type Saved = { deck: Flashcard[]; queue: number[]; known: number[]; topic: string; learnedTotal: number };

export default function FlashcardsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const C = useColors();
  const { level } = useFrenchAIContext();
  const { generate, generateLoading, synthesizeAudio, audioLoading } = useFlashcards();

  const [deck, setDeck]       = useState<Flashcard[]>([]);
  const [queue, setQueue]     = useState<number[]>([]);   // card indexes still to study
  const [known, setKnown]     = useState<number[]>([]);
  const [topic, setTopic]     = useState('');
  const [learnedTotal, setLearnedTotal] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [custom, setCustom]   = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [loaded, setLoaded]   = useState(false);

  // Restore saved deck
  useEffect(() => {
    AsyncStorage.getItem(STORE).then(raw => {
      if (raw) {
        const s: Saved = JSON.parse(raw);
        setDeck(s.deck); setQueue(s.queue); setKnown(s.known); setTopic(s.topic); setLearnedTotal(s.learnedTotal ?? 0);
      }
    }).catch(() => {}).finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const s: Saved = { deck, queue, known, topic, learnedTotal };
    AsyncStorage.setItem(STORE, JSON.stringify(s)).catch(() => {});
  }, [deck, queue, known, topic, learnedTotal, loaded]);

  const build = async (label: string, text: string) => {
    setError(null);
    const cards = await generate({ items: [{ sourceType: 'reading', text }], userLevel: level, count: 10 });
    if (!cards?.length) { setError('Could not build a deck. Try again.'); return; }
    setDeck(cards); setQueue(cards.map((_, i) => i)); setKnown([]); setTopic(label); setFlipped(false); setShowCustom(false);
  };

  const play = async (word: string) => {
    const uri = await synthesizeAudio(word);
    if (uri) playUri(uri);
  };

  const answer = (gotIt: boolean) => {
    const [current, ...rest] = queue;
    if (current === undefined) return;
    Haptics.impactAsync(gotIt ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (gotIt) {
      setKnown(k => [...k, current]);
      setLearnedTotal(n => n + 1);
      setQueue(rest);
    } else {
      // Put it back a few cards later
      const at = Math.min(rest.length, 3);
      setQueue([...rest.slice(0, at), current, ...rest.slice(at)]);
    }
    setFlipped(false);
  };

  const finished = deck.length > 0 && queue.length === 0;
  const progress = deck.length ? known.length / deck.length : 0;
  const current  = queue.length ? deck[queue[0]] : null;
  const studying = deck.length > 0 && !finished;

  const header = useMemo(() => (
    <View style={[styles.stats, { backgroundColor: C.surface, borderColor: C.border }]}>
      <Stat icon="layers-outline" value={String(deck.length || 0)} label="in deck" />
      <View style={[styles.divider, { backgroundColor: C.border }]} />
      <Stat icon="checkmark-done-outline" value={String(known.length)} label="known" />
      <View style={[styles.divider, { backgroundColor: C.border }]} />
      <Stat icon="trophy-outline" value={String(learnedTotal)} label="learned total" />
    </View>
  ), [C, deck.length, known.length, learnedTotal]);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" />
      <FrenchAIHeader paddingTop={insets.top} title="Flashcards" subtitle={topic ? topic : 'Build a deck to start'} onBack={() => router.back()} />

      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
        {header}

        {studying && current && (
          <>
            <View style={{ gap: 6 }}>
              <View style={styles.progressRow}>
                <Text style={[styles.progressText, { color: C.textSecondary }]}>{known.length} of {deck.length} known</Text>
                <Text style={[styles.progressText, { color: C.textMuted }]}>{queue.length} left</Text>
              </View>
              <View style={[styles.bar, { backgroundColor: C.border }]}>
                <View style={[styles.barFill, { backgroundColor: C.primary, width: `${progress * 100}%` }]} />
              </View>
            </View>

            <FlashcardCard key={queue[0]} card={current} onPlay={play} audioLoading={audioLoading} flipped={flipped} onFlip={() => setFlipped(f => !f)} />

            <View style={styles.answerRow}>
              <TouchableOpacity onPress={() => answer(false)} style={[styles.answer, { borderColor: C.border, backgroundColor: C.surface }]} accessibilityLabel="Study again">
                <Ionicons name="refresh" size={18} color={C.textSecondary} />
                <Text style={[styles.answerText, { color: C.textPrimary }]}>Again</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => answer(true)} style={[styles.answer, { borderColor: C.primary, backgroundColor: C.primary }]} accessibilityLabel="I know this">
                <Ionicons name="checkmark" size={18} color="#fff" />
                <Text style={[styles.answerText, { color: '#fff' }]}>Got it</Text>
              </TouchableOpacity>
            </View>
            {!flipped && <Text style={[styles.tip, { color: C.textMuted }]}>Try to recall the meaning first, then flip the card.</Text>}
          </>
        )}

        {finished && (
          <View style={[styles.done, { backgroundColor: C.surface, borderColor: C.border }]}>
            <View style={[styles.doneIcon, { backgroundColor: C.primarySubtle }]}>
              <Ionicons name="ribbon-outline" size={30} color={C.primary} />
            </View>
            <Text style={[styles.doneTitle, { color: C.textPrimary }]}>Deck complete</Text>
            <Text style={[styles.doneSub, { color: C.textMuted }]}>You learned {deck.length} words in “{topic}”. Review them again or build a new deck.</Text>
            <View style={styles.answerRow}>
              <TouchableOpacity onPress={() => { setQueue(deck.map((_, i) => i)); setKnown([]); }} style={[styles.answer, { borderColor: C.border, backgroundColor: C.background }]}>
                <Ionicons name="repeat" size={18} color={C.textSecondary} />
                <Text style={[styles.answerText, { color: C.textPrimary }]}>Review again</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setDeck([]); setQueue([]); setKnown([]); setTopic(''); }} style={[styles.answer, { borderColor: C.primary, backgroundColor: C.primary }]}>
                <Ionicons name="add" size={18} color="#fff" />
                <Text style={[styles.answerText, { color: '#fff' }]}>New deck</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Deck builder */}
        {(!studying || finished) && (
          <View style={{ gap: 12 }}>
            <Text style={[styles.sectionTitle, { color: C.textPrimary }]}>{deck.length ? 'Start another deck' : 'Choose a topic'}</Text>
            <View style={styles.topicGrid}>
              {TOPICS.map(t => (
                <TouchableOpacity
                  key={t.label}
                  disabled={generateLoading}
                  onPress={() => build(t.label, t.text)}
                  style={[styles.topic, { backgroundColor: C.surface, borderColor: C.border, opacity: generateLoading ? 0.6 : 1 }]}
                >
                  <Ionicons name={t.icon} size={20} color={C.primary} />
                  <Text style={[styles.topicText, { color: C.textPrimary }]} numberOfLines={2}>{t.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity onPress={() => setShowCustom(s => !s)} style={styles.customToggle}>
              <Ionicons name={showCustom ? 'chevron-up' : 'create-outline'} size={16} color={C.primary} />
              <Text style={[styles.customToggleText, { color: C.primary }]}>Use your own text instead</Text>
            </TouchableOpacity>

            {showCustom && (
              <View style={{ gap: 10 }}>
                <TextInput
                  value={custom}
                  onChangeText={setCustom}
                  placeholder="Paste a French text, message or song lyrics…"
                  placeholderTextColor={C.textMuted}
                  multiline
                  style={[styles.input, { borderColor: C.border, color: C.textPrimary, backgroundColor: C.surface }]}
                />
                <TouchableOpacity
                  disabled={generateLoading || !custom.trim()}
                  onPress={() => build('My text', custom.trim())}
                  style={[styles.primary, { backgroundColor: C.primary, opacity: generateLoading || !custom.trim() ? 0.6 : 1 }]}
                >
                  <Text style={styles.primaryText}>Build my deck</Text>
                </TouchableOpacity>
              </View>
            )}

            {generateLoading && (
              <View style={styles.loading}><ActivityIndicator color={C.primary} /><Text style={{ color: C.textMuted }}>Building your {level} deck…</Text></View>
            )}
            {error && <Text style={{ color: C.textDanger }}>{error}</Text>}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Stat({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  const C = useColors();
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={16} color={C.primary} />
      <Text style={[styles.statValue, { color: C.textPrimary }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: C.textMuted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stats:        { flexDirection: 'row', borderRadius: 16, borderWidth: 1, paddingVertical: 12 },
  stat:         { flex: 1, alignItems: 'center', gap: 2 },
  statValue:    { fontSize: 18, fontWeight: '800' },
  statLabel:    { fontSize: 11 },
  divider:      { width: 1, marginVertical: 4 },
  progressRow:  { flexDirection: 'row', justifyContent: 'space-between' },
  progressText: { fontSize: 12, fontWeight: '600' },
  bar:          { height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill:      { height: 6, borderRadius: 3 },
  answerRow:    { flexDirection: 'row', gap: 12 },
  answer:       { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderRadius: 14, paddingVertical: 14 },
  answerText:   { fontSize: 15, fontWeight: '700' },
  tip:          { fontSize: 12, textAlign: 'center' },
  done:         { borderRadius: 20, borderWidth: 1, padding: 20, alignItems: 'center', gap: 10 },
  doneIcon:     { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  doneTitle:    { fontSize: 19, fontWeight: '800' },
  doneSub:      { fontSize: 13, textAlign: 'center', lineHeight: 19, marginBottom: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  topicGrid:    { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  topic:        { width: '48.5%', flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, padding: 14 },
  topicText:    { flex: 1, fontSize: 14, fontWeight: '600' },
  customToggle: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  customToggleText: { fontSize: 13, fontWeight: '700' },
  input:        { minHeight: 110, borderWidth: 1, borderRadius: 14, padding: 12, textAlignVertical: 'top', fontSize: 15 },
  primary:      { borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  primaryText:  { color: '#fff', fontWeight: '700', fontSize: 15 },
  loading:      { flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'center', paddingVertical: 8 },
});
