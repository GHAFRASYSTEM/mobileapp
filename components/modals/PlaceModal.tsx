// Place details: swipeable photo gallery, visitor info, map + website.
import React, { useState } from 'react';
import { Linking, Modal, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/constants/Colors';
import type { PlaceItem } from '@/assets/data/tourData/tourTypes';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
type Props = { place: PlaceItem | null; visible: boolean; onClose: () => void };

function openMaps(p: PlaceItem) {
  const q = p.coords ? `${p.coords.lat},${p.coords.lon}` : encodeURIComponent(`${p.name}, ${p.location}`);
  const label = encodeURIComponent(p.name);
  const url = Platform.OS === 'ios'
    ? `http://maps.apple.com/?q=${label}&ll=${q}`
    : `https://www.google.com/maps/search/?api=1&query=${q}`;
  Linking.openURL(url).catch(() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${q}`));
}

export default function PlaceModal({ place, visible, onClose }: Props) {
  const C = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  if (!place) return null;

  const photos = place.gallery.length ? place.gallery : [{ caption: place.name, imageUrl: place.imageUrl }];
  const accent = place.country === 'ghana' ? '#006B3F' : '#002395';

  const facts: { icon: IconName; label: string; value: string }[] = [
    { icon: 'time-outline',     label: 'Time needed',   value: place.duration },
    { icon: 'ticket-outline',   label: 'Entry',         value: place.entry },
    { icon: 'sunny-outline',    label: 'Best time',     value: place.bestTime },
    { icon: 'alarm-outline',    label: 'Opening hours', value: place.hours },
  ];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose} onShow={() => setPage(0)}>
      <View style={{ flex: 1, backgroundColor: C.background }}>
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
          {/* Gallery */}
          <View style={{ height: 340, backgroundColor: place.gradientColors[0] }}>
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={e => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}>
              {photos.map((ph, i) => (
                <View key={i} style={{ width, height: 340 }}>
                  <Image source={{ uri: ph.imageUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} cachePolicy="memory-disk" />
                  <LinearGradient colors={['rgba(0,0,0,0.35)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.6)']} style={StyleSheet.absoluteFill} />
                  {ph.caption !== place.name && <Text style={styles.caption} numberOfLines={2}>{ph.caption}</Text>}
                </View>
              ))}
            </ScrollView>
            <TouchableOpacity onPress={onClose} style={[styles.close, { top: Platform.OS === 'ios' ? 14 : insets.top + 10 }]} accessibilityLabel="Close">
              <Ionicons name="close" size={22} color="#fff" />
            </TouchableOpacity>
            {photos.length > 1 && (
              <View style={styles.dots}>
                {photos.map((_, i) => <View key={i} style={[styles.dot, i === page && styles.dotActive]} />)}
              </View>
            )}
          </View>

          <View style={{ padding: 18, gap: 16 }}>
            <View style={{ gap: 6 }}>
              <View style={styles.row}>
                <View style={[styles.pill, { backgroundColor: `${accent}18` }]}><Text style={[styles.pillText, { color: accent }]}>{place.country === 'ghana' ? 'Ghana' : 'France'}</Text></View>
                <View style={[styles.pill, { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border }]}><Text style={[styles.pillText, { color: C.textSecondary }]}>{place.type}</Text></View>
              </View>
              <Text style={[styles.title, { color: C.textPrimary }]}>{place.name}</Text>
              <View style={styles.row}>
                <Ionicons name="location-outline" size={15} color={C.textMuted} />
                <Text style={{ color: C.textMuted, fontSize: 14, flex: 1 }}>{place.location}</Text>
              </View>
            </View>

            <View style={styles.actions}>
              <Action icon="navigate-outline" label="Open in Maps" onPress={() => openMaps(place)} primary color={accent} />
              {place.website && <Action icon="globe-outline" label="Official site" onPress={() => Linking.openURL(place.website!)} color={accent} />}
            </View>

            <Text style={[styles.desc, { color: C.textSecondary }]}>{place.desc}</Text>

            <View style={styles.grid}>
              {facts.map(f => (
                <View key={f.label} style={[styles.fact, { backgroundColor: C.surface, borderColor: C.border }]}>
                  <Ionicons name={f.icon} size={18} color={accent} />
                  <Text style={[styles.factLabel, { color: C.textMuted }]}>{f.label}</Text>
                  <Text style={[styles.factValue, { color: C.textPrimary }]}>{f.value}</Text>
                </View>
              ))}
            </View>

            <Card title="Getting there" icon="bus-outline" accent={accent}>
              <Text style={[styles.body, { color: C.textSecondary }]}>{place.gettingThere}</Text>
            </Card>

            <Card title="Good to know" icon="bulb-outline" accent={accent}>
              {place.tips.map((t, i) => (
                <View key={i} style={styles.tip}>
                  <Ionicons name="checkmark-circle" size={16} color={accent} style={{ marginTop: 1 }} />
                  <Text style={[styles.body, { color: C.textSecondary, flex: 1 }]}>{t}</Text>
                </View>
              ))}
            </Card>

            <Text style={[styles.credit, { color: C.textMuted }]}>
              Photos: Wikimedia Commons contributors. Prices and hours are approximate — check the official site before you go.
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

function Action({ icon, label, onPress, primary, color }: { icon: IconName; label: string; onPress: () => void; primary?: boolean; color: string }) {
  const C = useColors();
  return (
    <TouchableOpacity onPress={onPress} style={[styles.action, primary ? { backgroundColor: color } : { borderWidth: 1.5, borderColor: color, backgroundColor: C.surface }]}>
      <Ionicons name={icon} size={17} color={primary ? '#fff' : color} />
      <Text style={[styles.actionText, { color: primary ? '#fff' : color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function Card({ title, icon, accent, children }: { title: string; icon: IconName; accent: string; children: React.ReactNode }) {
  const C = useColors();
  return (
    <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
      <View style={[styles.row, { marginBottom: 8 }]}>
        <Ionicons name={icon} size={17} color={accent} />
        <Text style={[styles.cardTitle, { color: C.textPrimary }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  caption:    { position: 'absolute', left: 16, right: 16, bottom: 28, color: '#fff', fontSize: 12.5 },
  close:      { position: 'absolute', right: 14, width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  dots:       { position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot:        { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive:  { width: 18, backgroundColor: '#fff' },
  row:        { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pill:       { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  pillText:   { fontSize: 12, fontWeight: '700' },
  title:      { fontSize: 26, fontWeight: '900', letterSpacing: -0.4 },
  actions:    { flexDirection: 'row', gap: 10 },
  action:     { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 14, paddingVertical: 13 },
  actionText: { fontSize: 14.5, fontWeight: '700' },
  desc:       { fontSize: 15, lineHeight: 23 },
  grid:       { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  fact:       { width: '48.5%', borderRadius: 16, borderWidth: 1, padding: 13, gap: 4 },
  factLabel:  { fontSize: 11.5, fontWeight: '600', marginTop: 2 },
  factValue:  { fontSize: 13.5, fontWeight: '700', lineHeight: 18 },
  card:       { borderRadius: 16, borderWidth: 1, padding: 14 },
  cardTitle:  { fontSize: 15, fontWeight: '800' },
  body:       { fontSize: 14, lineHeight: 21 },
  tip:        { flexDirection: 'row', gap: 8, marginBottom: 8 },
  credit:     { fontSize: 11.5, lineHeight: 16, textAlign: 'center' },
});
