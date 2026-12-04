import Constants from 'expo-constants';
import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, PURCHASES_ERROR_CODE } from 'react-native-purchases';

/** Entitlement id in RevenueCat; firestore.rules checks the same name. */
export const PRO = 'pro';

const keys = Constants.expoConfig?.extra?.revenuecat as { ios?: string; android?: string } | undefined;
const apiKey = Platform.OS === 'ios' ? keys?.ios : keys?.android;

let pro = Storage.getItemSync('pro') === '1';
const listeners = new Set<() => void>();

function setPro(value: boolean) {
  if (value === pro) return;
  pro = value;
  if (value) Storage.setItemSync('pro', '1');
  else Storage.removeItemSync('pro');
  listeners.forEach((l) => l());
}

const read = (info: CustomerInfo) => setPro(PRO in info.entitlements.active);

export function usePro() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => pro,
  );
}

let customer: string | null = null;

/** Pro belongs to the Firebase account, so the store customer is its uid. */
export async function identify(uid: string | null) {
  if (!apiKey || uid === customer) return;
  const first = customer === null;
  customer = uid;
  if (!uid) {
    setPro(false);
    return;
  }
  if (first && !(await Purchases.isConfigured())) {
    Purchases.configure({ apiKey, appUserID: uid });
    Purchases.addCustomerInfoUpdateListener(read);
    read(await Purchases.getCustomerInfo());
  } else {
    read((await Purchases.logIn(uid)).customerInfo);
  }
}

async function offer() {
  if (!customer) throw new Error('Store unavailable');
  const current = (await Purchases.getOfferings()).current;
  return current?.lifetime ?? current?.availablePackages[0] ?? null;
}

/** Localized price, or null when nothing is on offer. */
export async function proPrice() {
  return (await offer())?.product.priceString ?? null;
}

/** Resolves false when the user cancels or the payment is still pending. */
export async function buyPro() {
  const pkg = await offer();
  if (!pkg) throw new Error('Store unavailable');
  try {
    read((await Purchases.purchasePackage(pkg)).customerInfo);
  } catch (e) {
    const error = e as { userCancelled?: boolean; code?: string };
    if (error.userCancelled || error.code === PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) return false;
    throw e;
  }
  return pro;
}

export async function restorePro() {
  if (!customer) throw new Error('Store unavailable');
  read(await Purchases.restorePurchases());
  return pro;
}
