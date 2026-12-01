// Free writing with instant correction. Prompts give members something to
// write about; results show corrections, better words, a natural rewrite and
// a level estimate.
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/constants/Colors';
import type { CefrLevel, WritingCorrectionResult } from '@/hooks/useFrenchAI/types';
import { useWritingCorrection } from '@/hooks/useFrenchAI/useWritingCorrection';

const PROMPTS: Record<'basic' | 'mid' | 'adv', string[]> = {
  basic: ['Présente-toi : nom, âge, ville, travail.', 'Décris ta journée typique.', 'Qu’est-ce que tu aimes manger ?', 'Décris ta famille.'],
  mid:   ['Raconte ton dernier week-end.', 'Écris un message à ton propriétaire pour signaler un problème.', 'Pourquoi as-tu choisi de vivre en France ?', 'Compare la vie au Ghana et en France.'],
  adv:   ['Faut-il apprendre plusieurs langues ? Donne ton avis.', 'Écris une lettre de motivation courte pour un emploi.', 'Quels sont les défis des étudiants étrangers en France ?', 'Le télétravail : avantages et inconvénients.'],
};

export default function WritingPractice({ level }: { level: CefrLevel }) {
  const C = useColors();
  const [text, setText] = useState('');
  const [prompt, setPrompt] = useState<string | null>(null);
  const [result, setResult] = useState<WritingCorrectionResult | null>(null);
  const { correct, loading, error } = useWritingCorrection();

  const prompts = PROMPTS[level === 'A1' || level === 'A2' ? 'basic' : level === 'B1' ? 'mid' : 'adv'];
  const words = useMemo(() => text.trim().split(/\s+/).filter(Boolean).length, [text]);

  const submit = async () => {
    if (!text.trim()) return;
    const res = await correct({ text: text.trim(), userLevel: level, ...(prompt ? { context: prompt } : {}) });
    if (res) setResult(res);
  };

  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 8 }}>
        <Text style={[styles.label, { color: C.textSecondary }]}>Need an idea? Pick a prompt</Text>
        <View style={styles.promptWrap}>
          {prompts.map(p => {
            const active = prompt === p;
            return (
              <TouchableOpacity key={p} onPress={() => setPrompt(active ? null : p)}
                style={[styles.prompt, { borderColor: active ? C.primary : C.border, backgroundColor: active ? C.primarySubtle : C.surface }]}>
                <Text style={{ color: active ? C.primary : C.textPrimary, fontSize: 13 }}>{p}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.editor, { borderColor: C.border, backgroundColor: C.surface }]}>
        {prompt && <Text style={[styles.editorPrompt, { color: C.primary }]}>{prompt}</Text>}
        <TextInput
          value={text}
          onChangeText={t => { setText(t); if (result) setResult(null); }}
          placeholder="Write in French — a few sentences is perfect…"
          placeholderTextColor={C.textMuted}
          multiline
          style={[styles.input, { color: C.textPrimary }]}
        />
        <Text style={[styles.counter, { color: C.textMuted }]}>{words} word{words === 1 ? '' : 's'}</Text>
      </View>

      <TouchableOpacity onPress={submit} disabled={loading || !text.trim()}
        style={[styles.primary, { backgroundColor: C.primary, opacity: loading || !text.trim() ? 0.6 : 1 }]}>
        {loading ? <ActivityIndicator color="#fff" /> : <><Ionicons name="sparkles-outline" size={16} color="#fff" /><Text style={styles.primaryText}>Correct my writing</Text></>}
      </TouchableOpacity>
      {error && <Text style={{ color: C.textDanger }}>{error}</Text>}

      {result && (
        <View style={{ gap: 12 }}>
          <View style={[styles.levelCard, { backgroundColor: C.primarySubtle }]}>
            <View style={[styles.levelBadge, { backgroundColor: C.primary }]}><Text style={styles.levelBadgeText}>{result.cefrAssessment.estimatedLevel}</Text></View>
            <Text style={[styles.levelText, { color: C.textPrimary }]}>{result.overallFeedback}</Text>
          </View>

          <Card title="Corrected" icon="checkmark-done-outline">
            <Text style={[styles.body, { color: C.textPrimary }]}>{result.correctedText}</Text>
          </Card>

          {result.mistakes.length > 0 && (
            <Card title={`Mistakes (${result.mistakes.length})`} icon="alert-circle-outline">
              {result.mistakes.map((m, i) => (
                <View key={i} style={[styles.mistake, i > 0 && { borderTopWidth: 1, borderTopColor: C.border }]}>
                  <Text style={[styles.wrong, { color: C.textDanger }]}>{m.original}</Text>
                  <View style={styles.row}><Ionicons name="arrow-forward" size={14} color={C.primary} /><Text style={[styles.right, { color: C.primary }]}>{m.correction}</Text></View>
                  <Text style={[styles.small, { color: C.textSecondary }]}>{m.explanation}</Text>
                </View>
              ))}
            </Card>
          )}

          {result.vocabularySuggestions.length > 0 && (
            <Card title="Better words" icon="bulb-outline">
              {result.vocabularySuggestions.map((v, i) => (
                <View key={i} style={{ marginBottom: 8 }}>
                  <Text style={{ color: C.textPrimary }}>{v.original}  <Ionicons name="arrow-forward" size={12} />  <Text style={{ fontWeight: '700' }}>{v.suggestion}</Text></Text>
                  <Text style={[styles.small, { color: C.textSecondary }]}>{v.reason}</Text>
                </View>
              ))}
            </Card>
          )}

          <Card title="How a native would say it" icon="chatbubble-ellipses-outline">
            <Text style={[styles.body, { color: C.textPrimary, fontStyle: 'italic' }]}>{result.naturalRewrite}</Text>
          </Card>

          <Card title="Strengths & next steps" icon="trending-up-outline">
            {result.cefrAssessment.strengths.map((s, i) => (
              <View key={`s${i}`} style={styles.row}><Ionicons name="checkmark-circle" size={15} color={C.primary} /><Text style={[styles.small, { color: C.textPrimary, flex: 1 }]}>{s}</Text></View>
            ))}
            {result.cefrAssessment.areasToImprove.map((s, i) => (
              <View key={`a${i}`} style={styles.row}><Ionicons name="arrow-up-circle-outline" size={15} color={C.textMuted} /><Text style={[styles.small, { color: C.textSecondary, flex: 1 }]}>{s}</Text></View>
            ))}
          </Card>
        </View>
      )}
    </View>
  );
}

function Card({ title, icon, children }: { title: string; icon: React.ComponentProps<typeof Ionicons>['name']; children: React.ReactNode }) {
  const C = useColors();
  return (
    <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
      <View style={[styles.row, { marginBottom: 8 }]}><Ionicons name={icon} size={16} color={C.primary} /><Text style={[styles.cardTitle, { color: C.textPrimary }]}>{title}</Text></View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  label:          { fontSize: 13, fontWeight: '600' },
  promptWrap:     { gap: 8 },
  prompt:         { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  editor:         { borderWidth: 1, borderRadius: 16, padding: 12 },
  editorPrompt:   { fontSize: 13, fontWeight: '700', marginBottom: 6 },
  input:          { minHeight: 140, fontSize: 15.5, lineHeight: 22, textAlignVertical: 'top' },
  counter:        { fontSize: 11, textAlign: 'right' },
  primary:        { flexDirection: 'row', gap: 8, borderRadius: 14, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  primaryText:    { color: '#fff', fontWeight: '700', fontSize: 15 },
  levelCard:      { flexDirection: 'row', gap: 12, alignItems: 'center', borderRadius: 16, padding: 14 },
  levelBadge:     { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  levelBadgeText: { color: '#fff', fontWeight: '900', fontSize: 16 },
  levelText:      { flex: 1, fontSize: 13.5, lineHeight: 19 },
  card:           { borderRadius: 16, borderWidth: 1, padding: 14 },
  cardTitle:      { fontSize: 14, fontWeight: '700' },
  body:           { fontSize: 15, lineHeight: 22 },
  mistake:        { paddingVertical: 8, gap: 3 },
  wrong:          { fontSize: 14, textDecorationLine: 'line-through' },
  right:          { fontSize: 14, fontWeight: '700' },
  small:          { fontSize: 13, lineHeight: 18 },
  row:            { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
});
