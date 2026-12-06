import { getLocales } from 'expo-localization';
import type { AndroidSymbol } from 'expo-symbols';
import type { SFSymbol } from 'sf-symbols-typescript';

const vi = getLocales()[0]?.languageCode === 'vi';

/** The ten fixed categories; saved expenses store these ids. */
export type CategoryId = 'food' | 'coffee' | 'transport' | 'shopping' | 'home' | 'bills' | 'health' | 'fun' | 'learn' | 'other';

export type Category = {
  id: CategoryId;
  name: string;
  color: string;
  ios: SFSymbol;
  android: AndroidSymbol;
};

const c = (id: CategoryId, viName: string, enName: string, color: string, ios: SFSymbol, android: AndroidSymbol): Category => ({
  id,
  name: vi ? viName : enName,
  color,
  ios,
  android,
});

export const categories: Category[] = [
  c('food', 'Ăn uống', 'Food', '#FF9F0A', 'fork.knife', 'restaurant'),
  c('coffee', 'Cà phê', 'Coffee', '#AC8E68', 'cup.and.saucer.fill', 'local_cafe'),
  c('transport', 'Di chuyển', 'Transport', '#0A84FF', 'car.fill', 'directions_car'),
  c('shopping', 'Mua sắm', 'Shopping', '#FF375F', 'bag.fill', 'shopping_bag'),
  c('home', 'Nhà cửa', 'Home', '#30D158', 'house.fill', 'home'),
  c('bills', 'Hóa đơn', 'Bills', '#5E5CE6', 'doc.text.fill', 'receipt_long'),
  c('health', 'Sức khỏe', 'Health', '#FF453A', 'heart.fill', 'favorite'),
  c('fun', 'Giải trí', 'Fun', '#BF5AF2', 'film.fill', 'movie'),
  c('learn', 'Học tập', 'Learning', '#64D2FF', 'graduationcap.fill', 'school'),
  c('other', 'Khác', 'Other', '#8E8E93', 'ellipsis', 'more_horiz'),
];

// Keyed by plain strings, since saved expenses may hold an id this version does not know.
const byId = new Map<string, Category>(categories.map((x) => [x.id, x]));

export function category(id: string) {
  return byId.get(id) ?? categories[categories.length - 1];
}
