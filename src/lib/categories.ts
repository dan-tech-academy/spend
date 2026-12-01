import { getLocales } from 'expo-localization';
import type { AndroidSymbol } from 'expo-symbols';
import type { SFSymbol } from 'sf-symbols-typescript';

const vi = getLocales()[0]?.languageCode === 'vi';

export type Category = {
  id: string;
  name: string;
  color: string;
  ios: SFSymbol;
  android: AndroidSymbol;
};

const c = (id: string, viName: string, enName: string, color: string, ios: SFSymbol, android: AndroidSymbol): Category => ({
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

const byId = new Map(categories.map((x) => [x.id, x]));

export function category(id: string) {
  return byId.get(id) ?? categories[categories.length - 1];
}
