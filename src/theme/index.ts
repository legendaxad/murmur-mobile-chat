import { useColorScheme } from 'react-native';

import { darkColors, lightColors, type ColorTokens } from './colors';
import { radius, spacing } from './spacing';
import { typography } from './typography';

export interface Theme {
  dark: boolean;
  colors: ColorTokens;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
}

const light: Theme = { dark: false, colors: lightColors, spacing, radius, typography };
const dark: Theme = { dark: true, colors: darkColors, spacing, radius, typography };

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

export { darkColors, lightColors, radius, spacing, typography };
export { HIT_SIZE } from './spacing';
export type { ColorTokens };
