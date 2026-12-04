import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin, isSuccessResponse } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import { type FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import {
  type Auth,
  getAuth,
  // @ts-expect-error exported by the React Native build only
  getReactNativePersistence,
  GoogleAuthProvider,
  initializeAuth,
  OAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { useEffect, useState } from 'react';

type Config = {
  apiKey: string;
  projectId: string;
  appId: string;
  iosClientId: string;
  webClientId: string | null;
};

const config = Constants.expoConfig?.extra?.firebase as Config | null | undefined;

export const configured = Boolean(config?.apiKey);

let auth: Auth | null = null;

export function firebaseApp(): FirebaseApp {
  if (!config?.apiKey) throw new Error('Firebase is not configured');
  return getApps().length ? getApp() : initializeApp(config);
}

function firebaseAuth() {
  if (auth) return auth;
  const app = firebaseApp();
  try {
    auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch {
    auth = getAuth(app);
  }
  return auth;
}

export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => (configured ? onAuthStateChanged(firebaseAuth(), setUser) : undefined), []);
  return user;
}

/** Runs on every sign-in and sign-out, starting with the restored session. */
export function onUser(listener: (uid: string | null) => void) {
  return configured ? onAuthStateChanged(firebaseAuth(), (user) => listener(user?.uid ?? null)) : () => {};
}

/**
 * The backup rules read Pro from a claim RevenueCat's function sets after a purchase,
 * so the token is reloaded until the claim shows up.
 */
export async function hasClaim(entitlement: string) {
  const user = firebaseAuth().currentUser;
  if (!user) return false;
  for (let attempt = 0; attempt < 5; attempt++) {
    const { claims } = await user.getIdTokenResult(attempt > 0);
    if ((claims.revenueCatEntitlements as string[] | undefined)?.includes(entitlement)) return true;
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  return false;
}

export function currentUser() {
  return firebaseAuth().currentUser;
}

/** Resolves to false when the person dismisses the provider's dialog. */
export async function signInWithGoogle() {
  firebaseApp();
  GoogleSignin.configure({ webClientId: config?.webClientId ?? undefined, iosClientId: config?.iosClientId });
  await GoogleSignin.hasPlayServices();
  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response) || !response.data.idToken) return false;
  await signInWithCredential(firebaseAuth(), GoogleAuthProvider.credential(response.data.idToken));
  return true;
}

export async function signInWithApple() {
  firebaseApp();
  const rawNonce = Crypto.randomUUID();
  const nonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  let idToken: string | null;
  try {
    const result = await AppleAuthentication.signInAsync({ nonce });
    idToken = result.identityToken;
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return false;
    throw e;
  }
  if (!idToken) return false;
  await signInWithCredential(firebaseAuth(), new OAuthProvider('apple.com').credential({ idToken, rawNonce }));
  return true;
}

export async function signOut() {
  await firebaseSignOut(firebaseAuth());
  await GoogleSignin.signOut().catch(() => {});
}
