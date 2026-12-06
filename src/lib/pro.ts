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
/** The uid the store customer belongs to; null while signed out. */
let customer: string | null = null;
/** The uid the store has confirmed; it trails customer while the store call runs, or after it failed. */
let linked: string | null = null;

function setPro(value: boolean) {
  if (value === pro) return;
  pro = value;
  if (value) Storage.setItemSync('pro', '1');
  else Storage.removeItemSync('pro');
  listeners.forEach((l) => l());
}

// Pro belongs to an account, so nothing the store reports while signed out turns it on.
const read = (info: CustomerInfo) => setPro(customer !== null && PRO in info.entitlements.active);

/** The flag as stored on this phone, for code outside React. */
export function isPro() {
  return pro;
}

/** Calls the listener whenever the flag flips, for code outside React; usePro shares the same listeners. */
export function subscribePro(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePro() {
  return useSyncExternalStore(subscribePro, () => pro);
}

/** Store calls of identify run one after another, so a quick sign-out and sign-in cannot interleave. */
let pending: Promise<unknown> = Promise.resolve();

function enqueue(task: () => Promise<void>) {
  const next = pending.then(task);
  pending = next.catch(() => {});
  return next;
}

/** Pro belongs to the Firebase account, so the store customer is its uid. */
export async function identify(uid: string | null) {
  // Handled before anything else: a lost session turns Pro off even at launch or without a store.
  if (!uid) {
    customer = null;
    linked = null;
    setPro(false);
    if (!apiKey) return;
    return enqueue(async () => {
      // A sign-in queued meanwhile has already moved the store to its account.
      if (customer !== null || !(await Purchases.isConfigured())) return;
      await Purchases.logOut().catch(() => {});
    });
  }
  if (!apiKey || uid === customer) return;
  customer = uid;
  return link(uid, apiKey);
}

/** Moves the store to the account; it may run again for the same uid after a failure. */
function link(uid: string, key: string) {
  return enqueue(async () => {
    if (customer !== uid) return;
    let info: CustomerInfo;
    if (!(await Purchases.isConfigured())) {
      Purchases.configure({ apiKey: key, appUserID: uid });
      Purchases.addCustomerInfoUpdateListener(read);
      info = await Purchases.getCustomerInfo();
    } else {
      info = (await Purchases.logIn(uid)).customerInfo;
    }
    // A sign-out while the store answered wins.
    if (customer !== uid) return;
    linked = uid;
    read(info);
  });
}

/**
 * Waits for the store to reach the signed-in account, and asks it again if that failed, so a price,
 * purchase or restore never goes to another store customer.
 */
async function ready() {
  // A sign-in from the Spend Pro sheet asks for the price while the store is still being set up.
  await pending;
  if (customer && apiKey && linked !== customer) await link(customer, apiKey);
  if (!customer || linked !== customer) throw new Error('Store unavailable');
}

async function offer() {
  await ready();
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
  await ready();
  read(await Purchases.restorePurchases());
  return pro;
}
