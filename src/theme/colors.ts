export interface ColorTokens {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  textInverse: string;
  primary: string;
  primaryPressed: string;
  primarySoft: string;
  danger: string;
  dangerSoft: string;
  success: string;
  badge: string;
}

export const lightColors: ColorTokens = {
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#F4F4F7',
  border: '#E4E4EA',
  text: '#16161D',
  textMuted: '#6E6E7A',
  textInverse: '#FFFFFF',
  primary: '#5B5BD6',
  primaryPressed: '#4848C2',
  primarySoft: '#EDEDFC',
  danger: '#D93D42',
  dangerSoft: '#FDECEC',
  success: '#1F9D55',
  badge: '#E5484D',
};

export const darkColors: ColorTokens = {
  background: '#0B0B0F',
  surface: '#16161D',
  surfaceAlt: '#1E1E27',
  border: '#2A2A35',
  text: '#EDEDF2',
  textMuted: '#9A9AA8',
  textInverse: '#FFFFFF',
  primary: '#7C7CF0',
  primaryPressed: '#6A6AE0',
  primarySoft: '#23233D',
  danger: '#FF6369',
  dangerSoft: '#3B1A1C',
  success: '#3DD68C',
  badge: '#E5484D',
};
