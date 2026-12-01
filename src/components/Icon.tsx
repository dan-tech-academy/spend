import { type AndroidSymbol, SymbolView } from 'expo-symbols';
import type { SFSymbol } from 'sf-symbols-typescript';

type Props = { ios: SFSymbol; android: AndroidSymbol; size?: number; color: string };

export function Icon({ ios, android, size = 20, color }: Props) {
  return <SymbolView name={{ ios, android }} size={size} tintColor={color} weight="semibold" />;
}
