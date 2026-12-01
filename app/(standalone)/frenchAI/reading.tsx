// app/(standalone)/frenchAI/reading.tsx
//
// Reading & comprehension: pick a topic, read a passage at your level (tap
// highlighted words for their meaning, or listen to it), answer questions,
// then get a score with feedback and model answers.
import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet,
  Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/constants/Colors';
import FrenchAIHeader from '@/components/Headers/FrenchAIHeader';
import { useFrenchAIContext } from '@/context/FrenchAIContext';
import type { ReadingAnswerResult, ReadingExercise, ReadingQuestion } from '@/hooks/useFrenchAI/types';
import { useReadingComprehension } from '@/hooks/useFrenchAI/useReadingComprehension';
import { useTTS } from '@/hooks/useFrenchAI/useTTS';
import { playUri, stopPlayback } from '@/utils/audio';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const TOPICS: { label: string; topic?: string; icon: IconName }[] = [
  { label: 'Surprise me', icon: 'shuffle-outline' },
  { label: 'Daily life',  topic: 'a normal day in a French city', icon: 'sunny-outline' },
  { label: 'Work',        topic: 'a first day at a new job in France', icon: 'briefcase-outline' },
  { label: 'Studies',     topic: 'a Ghanaian student starting university in France', icon: 'school-outline' },
  { label: 'Culture',     topic: 'a cultural festival in France', icon: 'musical-notes-outline' },
  { label: 'Food',        topic: 'cooking a family recipe for friends', icon: 'restaurant-outline' },
  { label: 'Travel',      topic: 'a weekend trip by train', icon: 'train-outline' },
  { label: 'News',        topic: 'a short local news story', icon: 'newspaper-outline' },
];

const TYPE_LABEL: Record<ReadingQuestion['type'], string> = {
  multiple_choice: 'Multiple choice', short_answer: 'Short answer', vocab_in_context: 'Vocabulary', summary: 'Summary',
};

export default function ReadingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const C = useColors();
  const { level } = useFrenchAIContext();
  const { generate, generateLoading, grade, gradeLoading } = useReadingComprehension();
  const { speak } = useTTS();

  const [topicIdx, setTopicIdx] = useState(0);
  const [exercise, setExercise] = useState<ReadingExercise | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ReadingAnswerResult | null>(null);
  const [activeWord, setActiveWord] = useState<{ word: string; meaning: string } | null>(null);
  const [listening, setListening] = useState(false);
  const stopRef = useRef(false);
  const scrollRef = useRef<any>(null);

  const load = async () => {
    stopPlayback(); setListening(false);
    setResult(null); setAnswers({}); setActiveWord(null);
    const ex = await generate({ userLevel: level, ...(TOPICS[topicIdx].topic ? { topic: TOPICS[topicIdx].topic } : {}) });
    if (ex) setExercise(ex);
  };

  const words = exercise ? exercise.passage.trim().split(/\s+/).length : 0;
  const minutes = Math.max(1, Math.round(words / 120));

  // Passage split into plain text and tappable vocabulary words
  const segments = useMemo(() => {
    if (!exercise?.vocabHighlights.length) return [{ text: exercise?.passage ?? '' }];
    const vocab = exercise.vocabHighlights.filter(v => v.word.trim());
    const esc = vocab.map(v => v.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length);
    const re = new RegExp(`(${esc.join('|')})`, 'gi');
    return exercise.passage.split(re).map(part => {
      const v = vocab.find(x => x.word.toLowerCase() === part.toLowerCase());
      return v ? { text: part, vocab: v } : { text: part };
    });
  }, [exercise]);

  const listen = async () => {
    if (!exercise) return;
    if (listening) { stopRef.current = true; stopPlayback(); setListening(false); return; }
    stopRef.current = false; setListening(true);
    // TTS takes up to 500 characters per request — read sentence groups in order
    const chunks: string[] = [];
    let cur = '';
    for (const s of exercise.passage.split(/(?<=[.!?…])\s+/)) {
      if ((cur + ' ' + s).length > 450 && cur) { chunks.push(cur); cur = s; } else cur = `${cur} ${s}`.trim();
    }
    if (cur) chunks.push(cur);
    for (const c of chunks) {
      if (stopRef.current) break;
      const uri = await speak(c);
      if (!uri || stopRef.current) break;
      await playUri(uri).finished;
    }
    setListening(false);
  };

  const submit = async () => {
    if (!exercise) return;
    const res = await grade({ exercise, userLevel: level, userAnswers: answers });
    if (res) { setResult(res); setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: true }), 100); }
  };

  const answeredCount = exercise ? exercise.questions.filter(q => answers[q.id]?.trim()).length : 0;
  const fb = (id: string) => result?.results.find(r => r.questionId === id);
  const pct = result ? Math.round(result.overallScore <= 1 ? result.overallScore * 100 : result.overallScore) : 0;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" />
      <FrenchAIHeader paddingTop={insets.top} title="Reading" subtitle="Comprehension & vocabulary" onBack={() => { stopPlayback(); router.back(); }} />

      <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
        {/* Topic picker */}
        <View style={{ gap: 8 }}>
          <Text style={[styles.label, { color: C.textSecondary }]}>Choose a topic</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {TOPICS.map((t, i) => {
              const active = i === topicIdx;
              return (
                <TouchableOpacity key={t.label} onPress={() => setTopicIdx(i)}
                  style={[styles.chip, { borderColor: active ? C.primary : C.border, backgroundColor: active ? C.primary : C.surface }]}>
                  <Ionicons name={t.icon} size={14} color={active ? '#fff' : C.textSecondary} />
                  <Text style={{ color: active ? '#fff' : C.textPrimary, fontSize: 13, fontWeight: '600' }}>{t.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <TouchableOpacity onPress={load} disabled={generateLoading} style={[styles.primary, { backgroundColor: C.primary, opacity: generateLoading ? 0.6 : 1 }]}>
          {generateLoading ? <ActivityIndicator color="#fff" /> : <><Ionicons name={exercise ? 'refresh' : 'book-outline'} size={16} color="#fff" /><Text style={styles.primaryText}>{exercise ? 'New passage' : `Get a ${level} passage`}</Text></>}
        </TouchableOpacity>

        {!exercise && !generateLoading && (
          <View style={[styles.empty, { borderColor: C.border }]}>
            <Ionicons name="reader-outline" size={36} color={C.textMuted} />
            <Text style={[styles.emptyText, { color: C.textMuted }]}>
              You’ll get a short text at your level, key vocabulary, and questions to check your understanding.
            </Text>
          </View>
        )}

        {exercise && (
          <>
            {result && (
              <View style={[styles.scoreCard, { backgroundColor: pct >= 70 ? C.primarySubtle : C.goldSubtle }]}>
                <View style={[styles.scoreRing, { borderColor: pct >= 70 ? C.primary : '#C98A00' }]}>
                  <Text style={[styles.scoreNum, { color: C.textPrimary }]}>{pct}%</Text>
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.scoreTitle, { color: C.textPrimary }]}>
                    {pct >= 85 ? 'Excellent reading' : pct >= 60 ? 'Good understanding' : 'Keep practising'}
                  </Text>
                  <Text style={[styles.small, { color: C.textSecondary }]}>{result.overallFeedback}</Text>
                </View>
              </View>
            )}

            {/* Passage */}
            <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
              <View style={styles.passageHead}>
                <View style={styles.meta}>
                  <Ionicons name="time-outline" size={13} color={C.textMuted} />
                  <Text style={[styles.metaText, { color: C.textMuted }]}>{minutes} min · {words} words · {level}</Text>
                </View>
                <TouchableOpacity onPress={listen} style={[styles.listen, { backgroundColor: C.primarySubtle }]}>
                  <Ionicons name={listening ? 'stop' : 'volume-high'} size={15} color={C.primary} />
                  <Text style={{ color: C.primary, fontWeight: '700', fontSize: 13 }}>{listening ? 'Stop' : 'Listen'}</Text>
                </TouchableOpacity>
              </View>
              <Text style={[styles.passage, { color: C.textPrimary }]}>
                {segments.map((s, i) => 'vocab' in s && s.vocab ? (
                  <Text key={i} onPress={() => setActiveWord(s.vocab!)} style={[styles.vocabWord, { color: C.primary, backgroundColor: C.primarySubtle }]}>{s.text}</Text>
                ) : <Text key={i}>{s.text}</Text>)}
              </Text>
              {activeWord && (
                <View style={[styles.wordPop, { backgroundColor: C.background, borderColor: C.border }]}>
                  <Text style={{ color: C.textPrimary, fontWeight: '800' }}>{activeWord.word}</Text>
                  <Text style={{ color: C.textSecondary, flex: 1 }}>{activeWord.meaning}</Text>
                  <TouchableOpacity onPress={() => setActiveWord(null)}><Ionicons name="close" size={16} color={C.textMuted} /></TouchableOpacity>
                </View>
              )}
              {exercise.vocabHighlights.length > 0 && !activeWord && (
                <Text style={[styles.hint, { color: C.textMuted }]}>Tap a highlighted word to see its meaning.</Text>
              )}
            </View>

            {/* Vocabulary */}
            {exercise.vocabHighlights.length > 0 && (
              <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
                <View style={styles.cardHead}><Ionicons name="bookmark-outline" size={16} color={C.primary} /><Text style={[styles.cardTitle, { color: C.textPrimary }]}>Key vocabulary</Text></View>
                {exercise.vocabHighlights.map((v, i) => (
                  <View key={i} style={[styles.vocabRow, i > 0 && { borderTopWidth: 1, borderTopColor: C.border }]}>
                    <Text style={[styles.vocabFr, { color: C.textPrimary }]}>{v.word}</Text>
                    <Text style={[styles.vocabEn, { color: C.textSecondary }]}>{v.meaning}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Questions */}
            <View style={styles.cardHead}><Ionicons name="help-circle-outline" size={18} color={C.primary} /><Text style={[styles.sectionTitle, { color: C.textPrimary }]}>Questions</Text></View>
            {exercise.questions.map((q, n) => {
              const f = fb(q.id);
              return (
                <View key={q.id} style={[styles.card, { backgroundColor: C.surface, borderColor: f ? (f.correct ? C.primary : C.textDanger) : C.border }]}>
                  <View style={styles.qHead}>
                    <View style={[styles.qNum, { backgroundColor: C.primarySubtle }]}><Text style={{ color: C.primary, fontWeight: '800' }}>{n + 1}</Text></View>
                    <Text style={[styles.qType, { color: C.textMuted }]}>{TYPE_LABEL[q.type]}</Text>
                    {f && <Ionicons name={f.correct ? 'checkmark-circle' : 'close-circle'} size={18} color={f.correct ? C.primary : C.textDanger} style={{ marginLeft: 'auto' }} />}
                  </View>
                  <Text style={[styles.question, { color: C.textPrimary }]}>{q.question}</Text>

                  {(q.type === 'multiple_choice' || q.type === 'vocab_in_context') && q.options?.length ? (
                    <View style={{ gap: 8 }}>
                      {q.options.map(opt => {
                        const picked = answers[q.id] === opt;
                        return (
                          <TouchableOpacity key={opt} disabled={!!result} onPress={() => setAnswers(a => ({ ...a, [q.id]: opt }))}
                            style={[styles.option, { borderColor: picked ? C.primary : C.border, backgroundColor: picked ? C.primarySubtle : C.background }]}>
                            <Ionicons name={picked ? 'radio-button-on' : 'radio-button-off'} size={18} color={picked ? C.primary : C.textMuted} />
                            <Text style={{ color: C.textPrimary, flex: 1, fontSize: 14.5 }}>{opt}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : (
                    <TextInput value={answers[q.id] ?? ''} editable={!result} onChangeText={v => setAnswers(a => ({ ...a, [q.id]: v }))}
                      placeholder={q.type === 'summary' ? 'Summarise in a sentence or two…' : 'Your answer…'} placeholderTextColor={C.textMuted} multiline
                      style={[styles.input, { borderColor: C.border, color: C.textPrimary, backgroundColor: C.background, minHeight: q.type === 'summary' ? 90 : 48 }]} />
                  )}

                  {f && (
                    <View style={[styles.feedback, { backgroundColor: f.correct ? C.primarySubtle : C.dangerSubtle }]}>
                      <Text style={{ color: C.textPrimary, fontSize: 13, lineHeight: 18 }}>{f.feedback}</Text>
                      {!!f.modelAnswer && !f.correct && <Text style={{ color: C.textSecondary, fontSize: 13, marginTop: 4 }}><Text style={{ fontWeight: '700' }}>Model answer: </Text>{f.modelAnswer}</Text>}
                    </View>
                  )}
                </View>
              );
            })}

            {!result ? (
              <TouchableOpacity onPress={submit} disabled={gradeLoading || answeredCount === 0}
                style={[styles.primary, { backgroundColor: C.primary, opacity: gradeLoading || answeredCount === 0 ? 0.6 : 1 }]}>
                {gradeLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Check answers ({answeredCount}/{exercise.questions.length})</Text>}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={load} style={[styles.primary, { backgroundColor: C.primary }]}>
                <Ionicons name="arrow-forward" size={16} color="#fff" /><Text style={styles.primaryText}>Next passage</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  label:        { fontSize: 13, fontWeight: '600' },
  chip:         { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 },
  primary:      { flexDirection: 'row', gap: 8, borderRadius: 14, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  primaryText:  { color: '#fff', fontWeight: '700', fontSize: 15 },
  empty:        { borderWidth: 1, borderStyle: 'dashed', borderRadius: 16, padding: 24, alignItems: 'center', gap: 10 },
  emptyText:    { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  scoreCard:    { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 18, padding: 16 },
  scoreRing:    { width: 64, height: 64, borderRadius: 32, borderWidth: 5, alignItems: 'center', justifyContent: 'center' },
  scoreNum:     { fontSize: 17, fontWeight: '900' },
  scoreTitle:   { fontSize: 16, fontWeight: '800' },
  card:         { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  cardHead:     { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardTitle:    { fontSize: 14, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  passageHead:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  meta:         { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText:     { fontSize: 12 },
  listen:       { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  passage:      { fontSize: 16.5, lineHeight: 27 },
  vocabWord:    { fontWeight: '700', borderRadius: 4 },
  wordPop:      { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 12, padding: 10 },
  hint:         { fontSize: 12 },
  vocabRow:     { paddingVertical: 8, gap: 2 },
  vocabFr:      { fontSize: 15, fontWeight: '700' },
  vocabEn:      { fontSize: 13 },
  qHead:        { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qNum:         { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  qType:        { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  question:     { fontSize: 15.5, lineHeight: 22, fontWeight: '600' },
  option:       { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderRadius: 12, padding: 12 },
  input:        { borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 15, textAlignVertical: 'top' },
  feedback:     { borderRadius: 12, padding: 12 },
  small:        { fontSize: 13, lineHeight: 18 },
});
