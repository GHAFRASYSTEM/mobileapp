// tourData.ts
import { GHANA_PLACES } from './ghanaPlaces';
import { FRANCE_PLACES } from './francePlaces';
import type { PlaceItem, FilterTag } from './tourTypes';

export const ALL_PLACES: Record<string, PlaceItem> = [
  ...GHANA_PLACES,
  ...FRANCE_PLACES,
].reduce((acc, p) => ({ ...acc, [p.id]: p }), {} as Record<string, PlaceItem>);

export const FILTER_PILLS: { id: FilterTag; label: string; icon: string }[] = [
  { id: 'all',     label: 'All',     icon: 'earth-outline' },
  { id: 'ghana',   label: 'Ghana',   icon: 'flag-outline' },
  { id: 'france',  label: 'France',  icon: 'flag-outline' },
  { id: 'culture', label: 'History & culture', icon: 'business-outline' },
  { id: 'nature',  label: 'Nature',  icon: 'leaf-outline' },
];

export type { PlaceItem, GalleryItem, Country, CategoryTag, FilterTag } from './tourTypes';
