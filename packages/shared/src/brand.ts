export const BRAND_COLORS = {
  background: '#131112',
  textPrimary: '#EEE3E1',
  surfaceAux: '#1B435C',
  accentDefault: '#78A6C2',
} as const;

export const PRESET_ACCENT_COLORS = [
  '#78A6C2',
  '#5FA8D3',
  '#6BBF9B',
  '#D4A373',
  '#B388EB',
  '#E07A5F',
] as const;

export const DEFAULT_SECTION_SEPARATOR =
  '_______________________________________________________________';

export interface SectionSeparatorPreset {
  id: string;
  label: string;
  value: string;
}

export const PRESET_SECTION_SEPARATORS: readonly SectionSeparatorPreset[] = [
  { id: 'underscore', label: '_____', value: DEFAULT_SECTION_SEPARATOR },
  {
    id: 'dash',
    label: '-----',
    value: '---------------------------------------------------------------',
  },
  {
    id: 'dot',
    label: '.....',
    value: '...............................................................',
  },
  { id: 'plus-eq', label: '+=+=+', value: '+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+' },
] as const;
