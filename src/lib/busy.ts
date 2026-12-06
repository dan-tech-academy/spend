import { useSyncExternalStore } from 'react';

/** Account and store tasks; only one runs at a time, so they never write over each other. */
export type Busy = 'apple' | 'google' | 'backup' | 'restore' | 'auto' | 'delete' | 'buy' | 'restorePurchase' | null;

export type BusyKind = Exclude<Busy, null>;

/** An automatic backup gives the lock back after this long, even while its request still hangs. */
const AUTO_LIMIT = 20_000;

/** The task holding the lock. The object is also its ownership token, so a late finish can tell it lost the lock. */
type Hold = { kind: BusyKind; released: Promise<void>; release: () => void };

let held: Hold | null = null;
/** A manual task waiting for an automatic backup to let go; it shows as busy from the moment it is asked for. */
let queued: BusyKind | null = null;
let busy: Busy = null;
const listeners = new Set<() => void>();

function publish() {
  const next = queued ?? held?.kind ?? null;
  if (next === busy) return;
  busy = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function take(kind: BusyKind): Hold {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  const hold = { kind, released, release };
  held = hold;
  publish();
  return hold;
}

/** A task that timed out may finish after another one took over; only the owner gives the lock back. */
function letGo(hold: Hold) {
  if (held !== hold) return;
  held = null;
  hold.release();
  publish();
}

export function getBusy() {
  return busy;
}

export function useBusy() {
  return useSyncExternalStore(subscribe, () => busy);
}

/**
 * Whether the running task keeps sheets open and the sign-in and Spend Pro buttons off.
 * An automatic backup does neither: a tap on those buttons waits for it instead.
 */
export function isBlocking(value: Busy) {
  return value !== null && value !== 'auto';
}

/**
 * Runs the task under the lock and releases it however the task ends.
 * A manual task asked for during an automatic backup shows as busy at once and starts when that
 * backup ends or times out. Any other call made while busy is dropped and resolves to undefined.
 * The task gets isCurrent, which turns false once it no longer holds the lock.
 */
export async function runBusy<T>(
  kind: BusyKind,
  task: (isCurrent: () => boolean) => Promise<T>,
): Promise<T | undefined> {
  if (queued !== null) return undefined;
  if (held !== null) {
    if (held.kind !== 'auto' || kind === 'auto') return undefined;
    queued = kind;
    publish();
    // Nothing else can take the lock meanwhile: every call sees the queued task and is dropped.
    while (held !== null) await held.released;
    queued = null;
  }
  const hold = take(kind);
  let isCurrent = () => held === hold;
  let timer: ReturnType<typeof setTimeout> | undefined;
  if (kind === 'auto') {
    // The clock is checked too, since a timer can fire late after the app was suspended.
    const deadline = Date.now() + AUTO_LIMIT;
    timer = setTimeout(() => letGo(hold), AUTO_LIMIT);
    isCurrent = () => held === hold && Date.now() < deadline;
  }
  try {
    return await task(isCurrent);
  } finally {
    clearTimeout(timer);
    letGo(hold);
  }
}
