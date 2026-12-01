// Renders icons instead of emojis. Data files keep their emoji keys (they're
// just identifiers); every place they used to be shown goes through here.
import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import type { StyleProp, TextStyle } from 'react-native';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const MAP: Record<string, IconName> = {
  '🎆': 'sparkles-outline', '❤️': 'heart-outline', '❤': 'heart-outline', '🎶': 'musical-notes-outline',
  '🤝': 'people-outline', '🌍': 'earth-outline', '🎄': 'gift-outline', '📅': 'calendar-outline',
  '🏥': 'medkit-outline', '📋': 'clipboard-outline', '💬': 'chatbubbles-outline', '🔔': 'notifications-outline',
  '🛍️': 'bag-handle-outline', '👥': 'people-outline', '📂': 'folder-open-outline', '📍': 'location-outline',
  '📰': 'newspaper-outline', '🏠': 'home-outline', '🎉': 'sparkles-outline', '✉': 'mail-outline',
  '◎': 'logo-instagram', 'f': 'logo-facebook', '🪪': 'card-outline', '🎬': 'film-outline',
  '🎧': 'headset-outline', '📖': 'book-outline', '🎵': 'musical-notes-outline', '☕': 'cafe-outline',
  '🎙️': 'mic-outline', '🔢': 'calculator-outline', '📏': 'resize-outline', '🔌': 'flash-outline',
  '🏃': 'walk-outline', '🎨': 'color-palette-outline', '🍽️': 'restaurant-outline', '👪': 'people-outline',
  '✈️': 'airplane-outline', '🌈': 'color-filter-outline', '🗼': 'business-outline', '⛪': 'business-outline',
  '🎭': 'happy-outline', '🌿': 'leaf-outline', '⏱': 'time-outline', '💰': 'cash-outline',
  '🚇': 'train-outline', '🚌': 'bus-outline', '🚗': 'car-outline', '🎟️': 'ticket-outline',
  '🏖️': 'sunny-outline', '🏛️': 'library-outline', '🌊': 'water-outline', '🦁': 'paw-outline',
  '🏰': 'business-outline', '🍷': 'wine-outline', '🧀': 'restaurant-outline', '⭐': 'star', '★': 'star',
};

const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}\u{20E3}]/gu;

export function emojiToIcon(emoji?: string | null, fallback: IconName = 'ellipse-outline'): IconName {
  if (!emoji) return fallback;
  return MAP[emoji.trim()] ?? MAP[emoji.trim().replace(/️/g, '')] ?? fallback;
}

/** Removes emojis from display text ("🇬🇭 Ghana" → "Ghana"). */
export function stripEmoji(text: string): string {
  return text.replace(EMOJI_RE, '').replace(/\s{2,}/g, ' ').trim();
}

/** Leading emoji of a string, if any ("📍 Paris" → "📍"). */
export function leadingEmoji(text: string): string | null {
  const m = text.trim().match(/^([\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}][\u{FE0F}\u{200D}]?)/u);
  return m ? m[1] : null;
}

export default function EmojiIcon({
  emoji, size = 20, color, style, fallback,
}: { emoji?: string | null; size?: number; color: string; style?: StyleProp<TextStyle>; fallback?: IconName }) {
  return <Ionicons name={emojiToIcon(emoji, fallback)} size={size} color={color} style={style} />;
}
