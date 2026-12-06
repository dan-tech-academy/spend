import { useSyncExternalStore } from 'react';

/** Account and store tasks; only one runs at a time, so they never write over each other. */
export type Busy = 'apple' | 'google' | 'backup' | 'restore' | 'auto' | 'delete' | 'buy' | 'restorePurchase' | null;

export type BusyKind = Exclude<Busy, null>;

let busy: Busy = null;
const listeners = new Set<() => void>();

function setBusy(value: Busy) {
  busy = value;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getBusy() {
  return busy;
}

export function useBusy() {
  return useSyncExternalStore(subscribe, () => busy);
}

/** Whether the running task keeps sheets open and other account actions off. */
export function isBlocking(value: Busy) {
  return value !== null;
}

/**
 * Runs the task under the lock and releases it however the task ends.
 * A call made while another task runs is dropped and resolves to undefined.
 */
export async function runBusy<T>(kind: BusyKind, task: () => Promise<T>): Promise<T | undefined> {
  if (busy !== null) return undefined;
  setBusy(kind);
  try {
    return await task();
  } finally {
    setBusy(null);
  }
}
