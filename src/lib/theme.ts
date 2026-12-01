import { useColorScheme } from 'react-native';

const light = {
  bg: '#F5F5F7',
  card: '#FFFFFF',
  fill: '#EBEBF0',
  pill: '#FFFFFF',
  text: '#0B0B0C',
  dim: '#8A8A8E',
  faint: '#D4D4DA',
  danger: '#FF3B30',
};

const dark: typeof light = {
  bg: '#000000',
  card: '#1C1C1E',
  fill: '#2C2C2E',
  pill: '#5A5A5F',
  text: '#FFFFFF',
  dim: '#8E8E93',
  faint: '#3A3A3C',
  danger: '#FF453A',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

export const spring = { damping: 18, stiffness: 220, mass: 0.9 } as const;
