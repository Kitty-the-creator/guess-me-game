import type { ThemeColorId } from '../shared/types.ts';

export interface AvatarOption {
  id: string;
  label: string;
  bg: string;
  accent: string;
  hair: string;
  skin: string;
  accessory: 'glasses' | 'headphones' | 'beret' | 'star' | 'bow' | 'cap' | 'cat-ears' | 'leaf' | 'none';
  expression: 'smile' | 'wink' | 'grin' | 'calm';
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  { id: 'av-lavender-bunny', label: 'Mochi', bg: '#EDE9FE', accent: '#6D4AFF', hair: '#3B2C59', skin: '#FDE4D2', accessory: 'cat-ears', expression: 'smile' },
  { id: 'av-blush-beret', label: 'Pippa', bg: '#FCE7F3', accent: '#EC4899', hair: '#5B342E', skin: '#F8D4BA', accessory: 'beret', expression: 'wink' },
  { id: 'av-mint-beats', label: 'Koji', bg: '#DCFCE7', accent: '#10B981', hair: '#1E293B', skin: '#EBC2A3', accessory: 'headphones', expression: 'grin' },
  { id: 'av-peach-glasses', label: 'Sunny', bg: '#FFEDD5', accent: '#F97316', hair: '#7C2D12', skin: '#C68B59', accessory: 'glasses', expression: 'smile' },
  { id: 'av-sky-cap', label: 'Nova', bg: '#E0F2FE', accent: '#0EA5E9', hair: '#334155', skin: '#FAD6C4', accessory: 'cap', expression: 'wink' },
  { id: 'av-lilac-star', label: 'Cleo', bg: '#F3E8FF', accent: '#9333EA', hair: '#2E1065', skin: '#8D5524', accessory: 'star', expression: 'grin' },
  { id: 'av-rose-bow', label: 'Bibi', bg: '#FFE4E6', accent: '#F43F5E', hair: '#6B3E2E', skin: '#FBE3D4', accessory: 'bow', expression: 'calm' },
  { id: 'av-sage-leaf', label: 'Fern', bg: '#ECFDF5', accent: '#059669', hair: '#4A3728', skin: '#DFAC89', accessory: 'leaf', expression: 'smile' },
  { id: 'av-butter-glasses', label: 'Otis', bg: '#FEF9C3', accent: '#CA8A04', hair: '#451A03', skin: '#F7D0B5', accessory: 'glasses', expression: 'grin' },
  { id: 'av-indigo-beats', label: 'Zuri', bg: '#E0E7FF', accent: '#4F46E5', hair: '#1E1B4B', skin: '#7A4928', accessory: 'headphones', expression: 'smile' },
  { id: 'av-coral-none', label: 'Milo', bg: '#FFEDD5', accent: '#E11D48', hair: '#9A3412', skin: '#F9D7C2', accessory: 'none', expression: 'wink' },
  { id: 'av-periwinkle-star', label: 'Lumi', bg: '#EDE9FE', accent: '#7C3AED', hair: '#4C1D95', skin: '#E6B89C', accessory: 'star', expression: 'calm' },
];

export interface ThemePalette {
  id: ThemeColorId;
  name: string;
  swatch: string;
  softBg: string;
  border: string;
  accent: string;
  accentHover: string;
  accentText: string;
}

export const THEME_PALETTES: Record<ThemeColorId, ThemePalette> = {
  lavender: {
    id: 'lavender',
    name: 'Lavender Dream',
    swatch: '#7C5CFF',
    softBg: '#F4F0FF',
    border: 'rgba(124, 92, 255, 0.22)',
    accent: '#6D4AFF',
    accentHover: '#5A38E6',
    accentText: '#5333D6',
  },
  pink: {
    id: 'pink',
    name: 'Pastel Rose',
    swatch: '#EC4899',
    softBg: '#FDF2F8',
    border: 'rgba(236, 72, 153, 0.22)',
    accent: '#DB2777',
    accentHover: '#BE185D',
    accentText: '#BE185D',
  },
  mint: {
    id: 'mint',
    name: 'Matcha Mint',
    swatch: '#10B981',
    softBg: '#ECFDF5',
    border: 'rgba(16, 185, 129, 0.22)',
    accent: '#059669',
    accentHover: '#047857',
    accentText: '#047857',
  },
  peach: {
    id: 'peach',
    name: 'Peach Sorbet',
    swatch: '#F97316',
    softBg: '#FFF7ED',
    border: 'rgba(249, 115, 22, 0.22)',
    accent: '#EA580C',
    accentHover: '#C2410C',
    accentText: '#C2410C',
  },
  sky: {
    id: 'sky',
    name: 'Sky Cloud',
    swatch: '#0EA5E9',
    softBg: '#F0F9FF',
    border: 'rgba(14, 165, 233, 0.22)',
    accent: '#0284C7',
    accentHover: '#0369A1',
    accentText: '#0369A1',
  },
};

export function getThemePalette(id?: string): ThemePalette {
  if (id && id in THEME_PALETTES) {
    return THEME_PALETTES[id as ThemeColorId];
  }
  return THEME_PALETTES.lavender;
}
