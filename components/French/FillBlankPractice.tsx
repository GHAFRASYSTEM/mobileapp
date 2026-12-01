// Fill in the blank drills, one exercise at a time with a running score.
import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/constants/Colors';
import type { CefrLevel, FillBlankCheckResult, FillBlankExercise, FillBlankFocus } from '@/hooks/useFrenchAI/types';
import { useFillBlank } from '@/hooks/useFrenchAI/useFillBlank';

const FOCI: { key: FillBlankFocus; label: string }[] = [
  { key: 'mixed', label: 'Mixed' },
  { key: 'verb_tense', label: 'Verb tenses' },
  { key: 'vocabulary', label: 'Vocabulary' },
  { key: 'idiom', label: 'Expressions' },
  { key: 'scrambled_sentence', label: 'Word order' },
];

export default function FillBlankPractice({ level }: { level: CefrLevel }) {
  const C = useColors();
  const [focus, setFocus] = useState<FillBlankFocus>('mixed');
  const [items, setItems] = useState<FillBlankExercise[]>([]);
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<FillBlankCheckResult | null>(null);
  const [score, setScore] = useState(0);
  const { generate, generateLoading, checkAnswer, checkLoading } = useFillBlank();

  const start = async () => {
    const ex = await generate({ userLevel: level, focus, count: 8 });
    if (ex?.length) { setItems(ex); setIdx(0); setScore(0); setAnswer(''); setResult(null); }
  };

  const check = async () => {
    const ex = items[idx];
    if (!ex || !answer.trim()) return;
    const res = await checkAnswer(ex, answer.trim());
    if (!res) return;
    setResult(res);
    if (res.correct) setScore(s => s + 1);
    Haptics.notificationAsync(res.correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
  };

  const next = () => { setIdx(i => i + 1); setAnswer(''); setResult(null); };

  const ex = items[idx];
  const done = items.length > 0 && idx >= items.length;

  return (
    <View style={{ gap: 16 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {FOCI.map(f => {
          const active = f.key === focus;
          return (
            <TouchableOpacity key={f.key} onPress={() => setFocus(f.key)}
              style={[styles.chip, { borderColor: active ? C.primary : C.border, backgroundColor: active ? C.primary : C.surface }]}>
              <Text style={{ color: active ? '#fff' : C.textPrimary, fontSize: 13, fontWeight: '600' }}>{f.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {(!items.length || done) && (
        <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border, alignItems: 'center' }]}>
          <Ionicons name={done ? 'ribbon-outline' : 'extension-puzzle-outline'} size={32} color={C.primary} />
          <Text style={[styles.title, { color: C.textPrimary }]}>{done ? `You scored ${score} / ${items.length}` : 'Fill in the blanks'}</Text>
          <Text style={[styles.sub, { color: C.textMuted }]}>
            {done ? 'Try another set to keep improving.' : 'Complete each sentence with the right word. 8 quick questions at your level.'}
          </Text>
          <TouchableOpacity onPress={start} disabled={generateLoading} style={[styles.primary, { backgroundColor: C.primary, alignSelf: 'stretch', opacity: generateLoading ? 0.6 : 1 }]}>
            {generateLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>{done ? 'New set' : 'Start'}</Text>}
          </TouchableOpacity>
        </View>
      )}

      {ex && !done && (
        <View style={{ gap: 12 }}>
          <View style={styles.progressRow}>
            <Text style={[styles.sub, { color: C.textSecondary }]}>Question {idx + 1} of {items.length}</Text>
            <Text style={[styles.sub, { color: C.primary, fontWeight: '700' }]}>Score {score}</Text>
          </View>
          <View style={[styles.bar, { backgroundColor: C.border }]}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: C.primary, width: `${(idx / items.length) * 100}%` }} />
          </View>

          <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
            <Text style={[styles.prompt, { color: C.textPrimary }]}>{ex.prompt}</Text>

            {ex.options?.length ? (
              <View style={{ gap: 8 }}>
                {ex.options.map(opt => {
                  const picked = answer === opt;
                  const isRight = result && opt === result.correctAnswer;
                  const isWrong = result && picked && !result.correct;
                  return (
                    <TouchableOpacity key={opt} disabled={!!result} onPress={() => setAnswer(opt)}
                      style={[styles.option, {
                        borderColor: isRight ? C.primary : isWrong ? C.textDanger : picked ? C.primary : C.border,
                        backgroundColor: isRight ? C.primarySubtle : isWrong ? C.dangerSubtle : C.background,
                      }]}>
                      <Text style={{ color: C.textPrimary, fontSize: 15, flex: 1 }}>{opt}</Text>
                      {isRight && <Ionicons name="checkmark-circle" size={18} color={C.primary} />}
                      {isWrong && <Ionicons name="close-circle" size={18} color={C.textDanger} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <TextInput value={answer} onChangeText={setAnswer} editable={!result} placeholder="Type your answer…" placeholderTextColor={C.textMuted}
                autoCapitalize="none" style={[styles.input, { borderColor: C.border, color: C.textPrimary, backgroundColor: C.background }]} />
            )}

            {result && (
              <View style={[styles.feedback, { backgroundColor: result.correct ? C.primarySubtle : C.dangerSubtle }]}>
                <Ionicons name={result.correct ? 'checkmark-circle' : 'information-circle'} size={18} color={result.correct ? C.primary : C.textDanger} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: C.textPrimary, fontWeight: '700' }}>{result.correct ? 'Correct' : `Answer: ${result.correctAnswer}`}</Text>
                  <Text style={{ color: C.textSecondary, fontSize: 13, lineHeight: 18 }}>{result.explanation}</Text>
                </View>
              </View>
            )}
          </View>

          {result ? (
            <TouchableOpacity onPress={next} style={[styles.primary, { backgroundColor: C.primary }]}>
              <Text style={styles.primaryText}>{idx + 1 < items.length ? 'Next' : 'See score'}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={check} disabled={checkLoading || !answer.trim()} style={[styles.primary, { backgroundColor: C.primary, opacity: checkLoading || !answer.trim() ? 0.6 : 1 }]}>
              {checkLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Check</Text>}
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chip:        { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
  card:        { borderRadius: 18, borderWidth: 1, padding: 16, gap: 12 },
  title:       { fontSize: 17, fontWeight: '800', textAlign: 'center' },
  sub:         { fontSize: 13, textAlign: 'center' },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between' },
  bar:         { height: 6, borderRadius: 3, overflow: 'hidden' },
  prompt:      { fontSize: 17, lineHeight: 25, fontWeight: '600' },
  option:      { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 12, padding: 13 },
  input:       { borderWidth: 1, borderRadius: 12, padding: 13, fontSize: 16 },
  feedback:    { flexDirection: 'row', gap: 10, borderRadius: 12, padding: 12 },
  primary:     { borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
