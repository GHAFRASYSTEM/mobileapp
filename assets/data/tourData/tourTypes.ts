// tourTypes.ts
export type Country = 'ghana' | 'france';
export type CategoryTag = 'Nature' | 'History' | 'Wildlife' | 'Lifestyle' | 'Landmark' | 'Culture' | 'Food';

export interface GalleryItem {
  caption: string;
  imageUrl: string;
}

export interface PlaceItem {
  id: string;
  name: string;
  location: string;
  type: CategoryTag;
  country: Country;
  /** Shown behind the photo while it loads */
  gradientColors: [string, string];
  /** Hero photo */
  imageUrl: string;
  desc: string;
  gallery: GalleryItem[];
  /** Visitor information */
  duration: string;
  entry: string;
  bestTime: string;
  hours: string;
  gettingThere: string;
  tips: string[];
  coords?: { lat: number; lon: number };
  website?: string;
}

export type FilterTag = 'all' | 'ghana' | 'france' | 'culture' | 'nature';
