// components/French/FlashcardCard.tsx
//
// A large flashcard with a 3D flip. Front: the French word + pronunciation +
// listen. Back: meaning, example sentence with translation, and a prompt to
// use the word.
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/constants/Colors';
import type { Flashcard } from '@/hooks/useFrenchAI/types';

interface Props {
  card:          Flashcard;
  onPlay:        (word: string) => void;
  audioLoading?: boolean;
  flipped?:      boolean;
  onFlip?:       () => void;
}

export default function FlashcardCard({ card, onPlay, audioLoading, flipped: controlled, onFlip }: Props) {
  const C = useColors();
  const [internal, setInternal] = useState(false);
  const flipped = controlled ?? internal;
  const [rot] = useState(() => new Animated.Value(flipped ? 1 : 0));

  useEffect(() => {
    Animated.timing(rot, { toValue: flipped ? 1 : 0, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [flipped, rot]);

  const toggle = () => {
    Haptics.selectionAsync().catch(() => {});
    (onFlip ?? (() => setInternal(f => !f)))();
  };

  const front = rot.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const back  = rot.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  const frontOpacity = rot.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [1, 1, 0, 0] });
  const backOpacity  = rot.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [0, 0, 1, 1] });

  return (
    <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={flipped ? `Meaning: ${card.meaning}` : `Word: ${card.word}. Tap to flip`}>
      <View style={styles.stage}>
        <Animated.View style={[styles.face, { backgroundColor: C.surface, borderColor: C.border, opacity: frontOpacity, transform: [{ perspective: 1000 }, { rotateY: front }] }]}>
          <Text style={[styles.kicker, { color: C.textMuted }]}>FRENCH</Text>
          <Text style={[styles.word, { color: C.textPrimary }]} adjustsFontSizeToFit numberOfLines={2}>{card.word}</Text>
          {!!card.pronunciation && <Text style={[styles.pron, { color: C.textMuted }]}>/{card.pronunciation.replace(/^\/|\/$/g, '')}/</Text>}
          <TouchableOpacity
            onPress={() => onPlay(card.word)}
            disabled={audioLoading}
            style={[styles.listen, { backgroundColor: C.primarySubtle }]}
            accessibilityLabel="Listen"
          >
            <Ionicons name="volume-high" size={18} color={C.primary} />
            <Text style={[styles.listenText, { color: C.primary }]}>Listen</Text>
          </TouchableOpacity>
          <View style={styles.hint}>
            <Ionicons name="sync-outline" size={13} color={C.textMuted} />
            <Text style={[styles.hintText, { color: C.textMuted }]}>Tap to see the meaning</Text>
          </View>
        </Animated.View>

        <Animated.View style={[styles.face, styles.backFace, { backgroundColor: C.surface, borderColor: C.primary, opacity: backOpacity, transform: [{ perspective: 1000 }, { rotateY: back }] }]}>
          <Text style={[styles.kicker, { color: C.primary }]}>MEANING</Text>
          <Text style={[styles.meaning, { color: C.textPrimary }]}>{card.meaning}</Text>
          {!!card.exampleSentence && (
            <View style={[styles.example, { backgroundColor: C.background }]}>
              <Text style={[styles.exampleFr, { color: C.textPrimary }]}>{card.exampleSentence}</Text>
              <Text style={[styles.exampleEn, { color: C.textMuted }]}>{card.exampleSentenceTranslation}</Text>
            </View>
          )}
          {!!card.followUpQuestion && (
            <View style={styles.useRow}>
              <Ionicons name="chatbubble-ellipses-outline" size={15} color={C.primary} />
              <Text style={[styles.useText, { color: C.textSecondary }]}>{card.followUpQuestion}</Text>
            </View>
          )}
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stage:      { minHeight: 320 },
  face:       { ...StyleSheet.absoluteFill, borderRadius: 24, borderWidth: 1, padding: 22, alignItems: 'center', justifyContent: 'center', gap: 10, backfaceVisibility: 'hidden',
                shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  backFace:   { alignItems: 'stretch', justifyContent: 'center' },
  kicker:     { fontSize: 11, fontWeight: '800', letterSpacing: 1.4, textAlign: 'center' },
  word:       { fontSize: 38, fontWeight: '800', textAlign: 'center' },
  pron:       { fontSize: 15 },
  listen:     { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, marginTop: 6 },
  listenText: { fontWeight: '700', fontSize: 14 },
  hint:       { position: 'absolute', bottom: 16, flexDirection: 'row', alignItems: 'center', gap: 5 },
  hintText:   { fontSize: 12 },
  meaning:    { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  example:    { borderRadius: 14, padding: 14, gap: 4, marginTop: 4 },
  exampleFr:  { fontSize: 15, lineHeight: 21, fontStyle: 'italic' },
  exampleEn:  { fontSize: 13, lineHeight: 18 },
  useRow:     { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 4 },
  useText:    { flex: 1, fontSize: 13.5, lineHeight: 19 },
});
