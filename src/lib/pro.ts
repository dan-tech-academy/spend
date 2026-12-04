import {
  ErrorCode,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  type Purchase,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  restorePurchases,
} from 'expo-iap';
import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

/** One-time, non-consumable product; create it with this id in App Store Connect and Play Console. */
export const PRO = 'com.dantech.spend.pro';

let pro = Storage.getItemSync('pro') === '1';
const listeners = new Set<() => void>();

function setPro(value: boolean) {
  if (value === pro) return;
  pro = value;
  if (value) Storage.setItemSync('pro', '1');
  else Storage.removeItemSync('pro');
  listeners.forEach((l) => l());
}

export function usePro() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => pro,
  );
}

const owned = (p: Purchase) => p.productId === PRO && p.purchaseState === 'purchased';

let connection: Promise<void> | null = null;
let pending: ((ok: boolean, error?: unknown) => void) | null = null;

function connect() {
  connection ??= (async () => {
    if (!(await initConnection())) throw new Error('Store unavailable');
    purchaseUpdatedListener((purchase) => {
      if (purchase.productId !== PRO) return;
      if (purchase.purchaseState !== 'purchased') {
        // A deferred payment lands later through this listener; stop waiting on it.
        pending?.(false);
        pending = null;
        return;
      }
      setPro(true);
      finishTransaction({ purchase, isConsumable: false }).catch(() => {});
      pending?.(true);
      pending = null;
    });
    purchaseErrorListener((error) => {
      if (error.code === ErrorCode.UserCancelled) pending?.(false);
      else pending?.(false, error);
      pending = null;
    });
  })().catch((e) => {
    connection = null;
    throw e;
  });
  return connection;
}

/** Localized price, or null when the store has no such product. */
export async function proPrice() {
  await connect();
  const products = await fetchProducts({ skus: [PRO], type: 'in-app' });
  return products?.[0]?.displayPrice ?? null;
}

/** Resolves false when the user cancels. */
export async function buyPro() {
  await connect();
  const done = new Promise<boolean>((resolve, reject) => {
    pending = (ok, error) => (error ? reject(error) : resolve(ok));
  });
  try {
    await requestPurchase({
      request: { apple: { sku: PRO }, google: { skus: [PRO] } },
      type: 'in-app',
    });
  } catch (e) {
    if (!pending) return done;
    pending = null;
    if ((e as { code?: string }).code === ErrorCode.UserCancelled) return false;
    throw e;
  }
  return done;
}

/** Asks the store again, so a refund on this account also removes Pro. */
export async function restorePro() {
  await connect();
  await restorePurchases();
  const purchases = await getAvailablePurchases();
  setPro(purchases.some(owned));
  return pro;
}
